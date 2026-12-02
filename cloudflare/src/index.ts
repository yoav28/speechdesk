import { timingSafeEqual } from "node:crypto";
import { DurableObject } from "cloudflare:workers";
import { renderAdminPage } from "./admin-html";
import {
  emptyMonthUsage,
  emptyStat,
  getCurrentMonthUsage,
  getUtcMonthKey,
  isOverMonthlyUsageLimit,
  normalizeKeyStat,
  normalizeStats,
  rankKeyNamesByUsage,
} from "./key-stats";
import type { ManagedKeys, ManagedKeyView, SpeechmaticsTokenResponse, Stats } from "./types";

export interface Env {
  ALLOW_LOCAL_ADMIN_BYPASS?: string;
  KEY_ROUTER: DurableObjectNamespace<KeyRouter>;
  DEPLOY_WEBHOOK_TOKEN?: string;
  DEPLOY_WEBHOOK_URL?: string;
  GITHUB_DEPLOY_OWNER?: string;
  GITHUB_DEPLOY_REF?: string;
  GITHUB_DEPLOY_REPO?: string;
  GITHUB_DEPLOY_TOKEN?: string;
  GITHUB_DEPLOY_WORKFLOW?: string;
  SPEECHDESK_APP_SECRET?: string;
}

type StoredKeysResponse = {
  keys: ManagedKeyView[];
};

const TOKEN_PATH = "/v1/speechmatics/realtime-token";
const SESSION_USAGE_PATH = "/v1/speechmatics/session-usage";
const ADMIN_PATH = "/admin";
const ADMIN_LOGIN_PATH = "/admin/login";
const ADMIN_LOGOUT_PATH = "/admin/logout";
const ADMIN_DEPLOY_PATH = "/admin/api/deploy";
const ADMIN_KEYS_PATH = "/admin/api/keys";
const SPEECHMATICS_TEMP_KEY_URL = "https://mp.speechmatics.com/v1/api_keys?type=rt";
const COOLDOWN_MS = 5 * 60_000;
const NETWORK_FAILURE_STATUS = 599;
const SPEECHMATICS_KEY_PREFIX = "SPEECHMATICS_KEY_";
const MANAGED_KEYS_STORAGE_KEY = "managed_keys";
const STATS_STORAGE_KEY = "stats";
const ADMIN_COOKIE = "whispr_admin";
const textEncoder = new TextEncoder();

export class KeyRouter extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === TOKEN_PATH && request.method === "POST") {
      return this.issueRealtimeToken();
    }

    if (url.pathname === SESSION_USAGE_PATH && request.method === "POST") {
      return this.recordSessionUsage(request);
    }

    if (url.pathname === ADMIN_KEYS_PATH && request.method === "GET") {
      return json(await this.buildKeyResponse(), 200);
    }

    if (url.pathname === ADMIN_KEYS_PATH && request.method === "POST") {
      return this.saveManagedKey(request);
    }

    if (url.pathname.startsWith(`${ADMIN_KEYS_PATH}/`) && request.method === "POST") {
      return this.handleKeyAction(url.pathname);
    }

    return json({ error: "not_found" }, 404);
  }

  private async issueRealtimeToken(): Promise<Response> {
    const keys = await this.getAllKeys();
    const keyMap = new Map(keys.map((key) => [key.name, key.value]));
    const keyNames = keys.map((key) => key.name);
    if (keyNames.length === 0) {
      return json({ error: "no_keys_configured" }, 500);
    }

    const orderedKeys = await this.rankKeys(keyNames);
    for (const keyName of orderedKeys) {
      const apiKey = keyMap.get(keyName);
      if (!apiKey) {
        continue;
      }

      try {
        const upstream = await fetch(SPEECHMATICS_TEMP_KEY_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`,
          },
          body: JSON.stringify({ ttl: 60 }),
        });

        if (upstream.ok) {
          const payload = await upstream.json<SpeechmaticsTokenResponse>();
          if (typeof payload.key_value !== "string" || payload.key_value.trim().length === 0) {
            await this.record(keyName, 502, false);
            return json({ error: "upstream_failed" }, 502);
          }

          await this.record(keyName, upstream.status, false, Date.now());
          return json({ token: payload.key_value, keyName }, 200);
        }

        const retryable = isRetryableStatus(upstream.status);
        await this.record(keyName, upstream.status, retryable);
        if (!retryable) {
          return json({ error: "upstream_failed" }, 502);
        }
      } catch {
        await this.record(keyName, NETWORK_FAILURE_STATUS, true);
      }
    }

    return json({ error: "all_keys_unavailable" }, 503);
  }

  private async recordSessionUsage(request: Request): Promise<Response> {
    const payload = await request.json<{ keyName?: string; durationMs?: number }>().catch(() => null);
    const keyName = normalizeKeyName(payload?.keyName);
    const durationMs = normalizeDurationMs(payload?.durationMs);
    if (!keyName || durationMs === null) {
      return json({ error: "invalid_payload" }, 400);
    }

    const keys = await this.getAllKeys();
    if (!keys.some((key) => key.name === keyName)) {
      return json({ error: "unknown_key" }, 404);
    }

    const stats = await this.getStats();
    const current = normalizeKeyStat(stats[keyName] ?? emptyStat());
    const currentMonthKey = getUtcMonthKey(Date.now());
    const currentMonthUsage = current.monthlyUsage[currentMonthKey] ?? emptyMonthUsage();
    current.sessionCount += 1;
    current.sessionDurationMs += durationMs;
    current.monthlyUsage[currentMonthKey] = {
      sessionCount: currentMonthUsage.sessionCount + 1,
      sessionDurationMs: currentMonthUsage.sessionDurationMs + durationMs,
    };
    stats[keyName] = current;
    await this.ctx.storage.put(STATS_STORAGE_KEY, stats);

    return json({ ok: true }, 200);
  }

  private async saveManagedKey(request: Request): Promise<Response> {
    const payload = await request.json<{ name?: string; value?: string }>();
    const name = normalizeKeyName(payload.name);
    const value = payload.value?.trim();
    if (!name || !value) {
      return json({ error: "invalid_payload" }, 400);
    }

    const managedKeys = await this.getManagedKeys();
    managedKeys[name] = value;
    await this.ctx.storage.put(MANAGED_KEYS_STORAGE_KEY, managedKeys);

    return json(await this.buildKeyResponse(), 200);
  }

  private async handleKeyAction(pathname: string): Promise<Response> {
    const remainder = pathname.slice(`${ADMIN_KEYS_PATH}/`.length);
    const parts = remainder.split("/").map((part) => decodeURIComponent(part));
    if (parts.length !== 2) {
      return json({ error: "not_found" }, 404);
    }

    const [name, action] = parts;
    if (action === "reset") {
      await this.resetKeyStats(name);
      return json(await this.buildKeyResponse(), 200);
    }

    if (action === "delete") {
      const managedKeys = await this.getManagedKeys();
      if (!(name in managedKeys)) {
        return json({ error: "not_found" }, 404);
      }

      delete managedKeys[name];
      await this.ctx.storage.put(MANAGED_KEYS_STORAGE_KEY, managedKeys);
      await this.deleteStats(name);
      return json(await this.buildKeyResponse(), 200);
    }

    return json({ error: "not_found" }, 404);
  }

  private async buildKeyResponse(): Promise<StoredKeysResponse> {
    const keys = await this.getAllKeys();
    const stats = await this.getStats();
    const now = Date.now();

    return {
      keys: keys.map(({ name, source }) => {
        const stat = normalizeKeyStat(stats[name] ?? emptyStat());
        const currentMonthUsage = getCurrentMonthUsage(stat, now);

        return {
          ...stat,
          name,
          source,
          ...currentMonthUsage,
          isOverMonthlyLimit: isOverMonthlyUsageLimit(stat, now),
        };
      }),
    };
  }

  private async getAllKeys(): Promise<Array<{ name: string; source: "env" | "managed"; value: string }>> {
    const envKeys = getConfiguredEnvKeys(this.env);
    const managedKeys = await this.getManagedKeys();
    const managedEntries = Object.entries(managedKeys)
      .filter(([, value]) => value.trim().length > 0)
      .map(([name, value]) => ({ name, source: "managed" as const, value }));

    return [...envKeys, ...managedEntries].sort((left, right) => left.name.localeCompare(right.name));
  }

  private async getStats(): Promise<Stats> {
    return normalizeStats(await this.ctx.storage.get(STATS_STORAGE_KEY));
  }

  private async getManagedKeys(): Promise<ManagedKeys> {
    return (await this.ctx.storage.get<ManagedKeys>(MANAGED_KEYS_STORAGE_KEY)) ?? {};
  }

  private async rankKeys(keyNames: string[]): Promise<string[]> {
    const stats = await this.getStats();
    return rankKeyNamesByUsage(keyNames, stats, Date.now());
  }

  private async record(keyName: string, status: number, cooldown: boolean, lastUsedAt?: number): Promise<void> {
    const stats = await this.getStats();
    const current = normalizeKeyStat(stats[keyName] ?? emptyStat());

    current.used += 1;
    if (status >= 200 && status < 300) {
      current.success += 1;
      current.cooldownUntil = 0;
      if (typeof lastUsedAt === "number" && Number.isFinite(lastUsedAt)) {
        current.lastUsedAt = Math.round(lastUsedAt);
      }
    } else {
      current.failures += 1;
      if (cooldown) {
        current.cooldownUntil = Date.now() + COOLDOWN_MS;
      }
    }

    current.lastStatus = status;
    stats[keyName] = current;
    await this.ctx.storage.put(STATS_STORAGE_KEY, stats);
  }

  private async resetKeyStats(keyName: string): Promise<void> {
    const stats = await this.getStats();
    stats[keyName] = emptyStat();
    await this.ctx.storage.put(STATS_STORAGE_KEY, stats);
  }

  private async deleteStats(keyName: string): Promise<void> {
    const stats = await this.getStats();
    delete stats[keyName];
    await this.ctx.storage.put(STATS_STORAGE_KEY, stats);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const id = env.KEY_ROUTER.idFromName("global");
    const stub = env.KEY_ROUTER.get(id);

    if (request.method === "POST" && (url.pathname === TOKEN_PATH || url.pathname === SESSION_USAGE_PATH)) {
      if (!isAuthorized(request, env.SPEECHDESK_APP_SECRET)) {
        return json({ error: "unauthorized" }, 401);
      }

      return stub.fetch(request);
    }

    if (url.pathname === ADMIN_LOGIN_PATH && request.method === "POST") {
      return login(request, env.SPEECHDESK_APP_SECRET);
    }

    if (url.pathname === ADMIN_LOGOUT_PATH && request.method === "POST") {
      return logout(request);
    }

    if (url.pathname === ADMIN_PATH && request.method === "GET") {
      const deployMode = getDeployMode(env);
      const error = readLoginError(url.searchParams) ?? (env.SPEECHDESK_APP_SECRET ? undefined : "missing-secret");
      const localAdminAccess = isLocalAdminAccessEnabled(request, env);
      const authorized = await isAdminAuthorized(request, env.SPEECHDESK_APP_SECRET, localAdminAccess);
      if (!authorized) {
        return html(renderAdminPage({
          isLoggedIn: false,
          keys: [],
          canDeploy: deployMode !== "none",
          deployMode,
          error,
          localAdminAccess,
        }));
      }

      const response = await stub.fetch(new Request(new URL(ADMIN_KEYS_PATH, url.origin), { method: "GET" }));
      const payload = await response.json<StoredKeysResponse>();
      return html(renderAdminPage({
        isLoggedIn: true,
        keys: payload.keys,
        canDeploy: deployMode !== "none",
        deployMode,
        localAdminAccess,
      }));
    }

    if (url.pathname === ADMIN_DEPLOY_PATH && request.method === "POST") {
      if (!(await isAdminAuthorized(request, env.SPEECHDESK_APP_SECRET, isLocalAdminAccessEnabled(request, env)))) {
        return json({ error: "unauthorized" }, 401);
      }

      return triggerDeploy(request, env);
    }

    if (url.pathname.startsWith(ADMIN_KEYS_PATH)) {
      if (!(await isAdminAuthorized(request, env.SPEECHDESK_APP_SECRET, isLocalAdminAccessEnabled(request, env)))) {
        return json({ error: "unauthorized" }, 401);
      }

      return stub.fetch(request);
    }

    return json({ error: "not_found" }, 404);
  },
} satisfies ExportedHandler<Env>;

const login = async (request: Request, secret?: string): Promise<Response> => {
  const url = new URL(request.url);
  if (!secret) {
    return redirect(`${ADMIN_PATH}?error=missing-secret`);
  }

  const formData = await request.formData();
  const provided = formData.get("secret");
  if (typeof provided !== "string" || provided !== secret) {
    return redirect(`${ADMIN_PATH}?error=invalid-secret`);
  }

  const cookieAttributes = buildAdminCookieAttributes(url);
  return redirect(ADMIN_PATH, {
    "Set-Cookie": `${ADMIN_COOKIE}=${await hashSecret(secret)}; ${cookieAttributes}`,
  });
};

const logout = (request: Request): Response => {
  const url = new URL(request.url);
  const cookieAttributes = buildAdminCookieAttributes(url);
  return redirect(ADMIN_PATH, {
    "Set-Cookie": `${ADMIN_COOKIE}=; Max-Age=0; ${cookieAttributes}`,
  });
};

const isAuthorized = (request: Request, secret?: string): boolean => {
  if (!secret) {
    return false;
  }

  const provided = request.headers.get("x-whispr-app-secret");
  return timingSafeEquals(provided, secret);
};

const isAdminAuthorized = async (request: Request, secret?: string, localAdminAccess = false): Promise<boolean> => {
  if (localAdminAccess) {
    return true;
  }

  if (!secret) {
    return false;
  }

  const headerAuthorized = isAuthorized(request, secret);
  if (headerAuthorized) {
    return true;
  }

  const cookieSecret = getCookie(request, ADMIN_COOKIE);
  if (!cookieSecret) {
    return false;
  }

  return timingSafeEquals(cookieSecret, await hashSecret(secret));
};

const isLocalAdminAccessEnabled = (request: Request, env: Env): boolean => {
  return isLocalAdminBypassEnabled(env) && isLoopbackRequest(request);
};

const isLocalAdminBypassEnabled = (env: Env): boolean => {
  return env.ALLOW_LOCAL_ADMIN_BYPASS === "true";
};

const isLoopbackRequest = (request: Request): boolean => {
  const url = new URL(request.url);
  const hostname = url.hostname.toLowerCase();

  return hostname === "localhost"
    || hostname === "127.0.0.1"
    || hostname === "0.0.0.0"
    || hostname === "::1"
    || hostname === "[::1]"
    || hostname.endsWith(".localhost");
};

const timingSafeEquals = (left: string | null | undefined, right: string | null | undefined): boolean => {
  if (typeof left !== "string" || typeof right !== "string") {
    return false;
  }

  const leftBytes = textEncoder.encode(left);
  const rightBytes = textEncoder.encode(right);
  if (leftBytes.byteLength !== rightBytes.byteLength) {
    return false;
  }

  return timingSafeEqual(leftBytes, rightBytes);
};

const isRetryableStatus = (status: number): boolean => {
  return status === 401 || status === 403 || status === 408 || status === 429 || status >= 500;
};

const getConfiguredEnvKeys = (env: Env): Array<{ name: string; source: "env"; value: string }> => {
  return Object.entries(env as unknown as Record<string, unknown>)
    .filter(([key, value]) => key.startsWith(SPEECHMATICS_KEY_PREFIX) && typeof value === "string" && value.trim().length > 0)
    .map(([name, value]) => ({ name, source: "env" as const, value: value as string }))
    .sort((left, right) => left.name.localeCompare(right.name));
};

const normalizeKeyName = (value?: string): string | undefined => {
  const trimmed = value?.trim();
  if (!trimmed || !/^[A-Za-z0-9_-]+$/.test(trimmed)) {
    return undefined;
  }

  return trimmed;
};

const normalizeDurationMs = (value?: number): number | null => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }

  const normalized = Math.round(value);
  return normalized > 0 ? normalized : null;
};

const getCookie = (request: Request, name: string): string | undefined => {
  const cookies = request.headers.get("Cookie");
  if (!cookies) {
    return undefined;
  }

  for (const cookie of cookies.split(";")) {
    const [key, ...value] = cookie.trim().split("=");
    if (key === name) {
      return value.join("=");
    }
  }

  return undefined;
};

const buildAdminCookieAttributes = (url: URL): string => {
  const secure = url.protocol === "https:" ? "; Secure" : "";
  return `HttpOnly; Path=/; SameSite=Strict${secure}`;
};

const readLoginError = (searchParams: URLSearchParams): "invalid-secret" | "missing-secret" | undefined => {
  const value = searchParams.get("error");
  if (value === "invalid-secret" || value === "missing-secret") {
    return value;
  }

  return undefined;
};

const hashSecret = async (value: string): Promise<string> => {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
};

const triggerDeployWebhook = async (request: Request, env: Env): Promise<Response> => {
  if (!env.DEPLOY_WEBHOOK_URL) {
    return json({ error: "DEPLOY_WEBHOOK_URL is not configured." }, 501);
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (env.DEPLOY_WEBHOOK_TOKEN) {
    headers.Authorization = `Bearer ${env.DEPLOY_WEBHOOK_TOKEN}`;
  }

  try {
    const upstream = await fetch(env.DEPLOY_WEBHOOK_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({
        source: "speechdesk-broker-admin",
        requestedAt: new Date().toISOString(),
        origin: new URL(request.url).origin,
      }),
    });

    if (!upstream.ok) {
      return json({ error: `Deploy webhook failed with ${upstream.status}.` }, 502);
    }
  } catch {
    return json({ error: "Deploy webhook request failed." }, 502);
  }

  return json({ message: "Deploy webhook triggered." }, 200);
};

const triggerDeploy = async (request: Request, env: Env): Promise<Response> => {
  if (hasGitHubDeployConfig(env)) {
    return triggerGitHubWorkflow(request, env);
  }

  return triggerDeployWebhook(request, env);
};

const triggerGitHubWorkflow = async (request: Request, env: Env): Promise<Response> => {
  if (!hasGitHubDeployConfig(env)) {
    return json({ error: "GitHub deploy configuration is incomplete." }, 501);
  }

  const workflowUrl = new URL(
    `/repos/${env.GITHUB_DEPLOY_OWNER}/${env.GITHUB_DEPLOY_REPO}/actions/workflows/${env.GITHUB_DEPLOY_WORKFLOW}/dispatches`,
    "https://api.github.com",
  );

  try {
    const upstream = await fetch(workflowUrl, {
      method: "POST",
      headers: {
        "Accept": "application/vnd.github+json",
        "Authorization": `Bearer ${env.GITHUB_DEPLOY_TOKEN}`,
        "Content-Type": "application/json",
        "User-Agent": "speechdesk-broker-admin",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: JSON.stringify({
        ref: env.GITHUB_DEPLOY_REF,
        inputs: {
          origin: new URL(request.url).origin,
          requested_at: new Date().toISOString(),
          requested_by: "speechdesk-broker-admin",
        },
      }),
    });

    if (!upstream.ok) {
      const message = await upstream.text();
      return json({ error: `GitHub deploy trigger failed with ${upstream.status}: ${message.slice(0, 240)}` }, 502);
    }
  } catch {
    return json({ error: "GitHub deploy request failed." }, 502);
  }

  return json({ message: "GitHub deploy triggered." }, 200);
};

const hasGitHubDeployConfig = (env: Env): env is Env & Required<Pick<Env, "GITHUB_DEPLOY_OWNER" | "GITHUB_DEPLOY_REF" | "GITHUB_DEPLOY_REPO" | "GITHUB_DEPLOY_TOKEN" | "GITHUB_DEPLOY_WORKFLOW">> => {
  return [
    env.GITHUB_DEPLOY_OWNER,
    env.GITHUB_DEPLOY_REF,
    env.GITHUB_DEPLOY_REPO,
    env.GITHUB_DEPLOY_TOKEN,
    env.GITHUB_DEPLOY_WORKFLOW,
  ].every((value) => typeof value === "string" && value.trim().length > 0);
};

const getDeployMode = (env: Env): "github" | "webhook" | "none" => {
  if (hasGitHubDeployConfig(env)) {
    return "github";
  }

  if (typeof env.DEPLOY_WEBHOOK_URL === "string" && env.DEPLOY_WEBHOOK_URL.trim().length > 0) {
    return "webhook";
  }

  return "none";
};

const isDeployConfigured = (env: Env): boolean => {
  return getDeployMode(env) !== "none";
};

const redirect = (location: string, headers?: HeadersInit): Response => {
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      ...headers,
    },
  });
};

const html = (body: string): Response => {
  return new Response(body, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
};

const json = (body: Record<string, unknown>, status: number): Response => {
  return Response.json(body, { status });
};
