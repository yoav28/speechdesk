import { renderConsoleScript } from "./admin/console-script";
import { baseStyles, consoleStyles, loginStyles, renderFontLinks } from "./admin/styles";
import type { ManagedKeyView } from "./types";

type AdminPageOptions = {
  isLoggedIn: boolean;
  keys: ManagedKeyView[];
  canDeploy: boolean;
  deployMode: "github" | "webhook" | "none";
  localAdminAccess: boolean;
  error?: "invalid-secret" | "missing-secret";
};

type KeyFilter = "all" | "managed" | "env" | "cooling";

export const renderAdminPage = ({ isLoggedIn, keys, canDeploy, deployMode, localAdminAccess, error }: AdminPageOptions): string => {
  return isLoggedIn ? renderConsolePage(keys, canDeploy, deployMode, localAdminAccess) : renderLoginPage(error);
};

const renderDocument = (title: string, styles: string, body: string, script?: string): string => {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    ${renderFontLinks()}
    <style>${baseStyles()}${styles}</style>
  </head>
  <body>
    ${body}
    ${script ? `<script>${script}</script>` : ""}
  </body>
</html>`;
};

const renderLoginPage = (error?: "invalid-secret" | "missing-secret"): string => {
  const message = error === "missing-secret"
    ? "SPEECHDESK_APP_SECRET is not configured for this worker yet."
    : error === "invalid-secret"
      ? "The app secret was not accepted."
      : undefined;

  return renderDocument(
    "SpeechDesk Broker Admin",
    loginStyles(),
    `
      <main class="login-shell">
        <section class="login-overview">
          <div class="brand-pill">
            <span class="brand-pulse" aria-hidden="true"></span>
            <span>SpeechDesk Broker</span>
          </div>
          <p class="page-kicker">Cloudflare worker admin</p>
          <h1>Keep key routing clean and deliberate.</h1>
          <p>Sign in with the shared app secret to manage durable keys, review worker secrets, and trigger a deploy without a crowded dashboard.</p>
        </section>

        <section class="login-panel">
          <div class="login-panel-head">
            <p class="page-kicker">Sign in</p>
            <h2>Open the console</h2>
            <p>Use the same app secret your client sends in the <code>x-whispr-app-secret</code> header.</p>
          </div>
          ${message ? `<p class="callout error">${escapeHtml(message)}</p>` : ""}
          <form method="post" action="/admin/login" class="auth-form">
            <div class="field">
              <label for="secret" class="field-label">App secret</label>
              <input id="secret" name="secret" type="password" autocomplete="current-password" placeholder="Paste the shared secret" required />
            </div>
            <button type="submit" class="primary-button">Open admin</button>
          </form>
        </section>
      </main>
    `,
  );
};

const renderConsolePage = (
  keys: ManagedKeyView[],
  canDeploy: boolean,
  deployMode: "github" | "webhook" | "none",
  localAdminAccess: boolean,
): string => {
  const summary = summarizeKeys(keys);

  return renderDocument(
    "SpeechDesk Broker Admin",
    consoleStyles(),
    `
      <main class="console-shell">
        <aside class="sidebar">
          <div class="sidebar-block">
            <div class="brand-pill">
              <span class="brand-pulse" aria-hidden="true"></span>
              <span>SpeechDesk Broker</span>
            </div>
            <p class="page-kicker">Cloudflare worker admin</p>
            <h1 class="sidebar-title">Quiet control over every routing key.</h1>
            <p class="sidebar-copy">Managed keys live in durable storage. Secrets named <code>SPEECHMATICS_KEY_*</code> appear automatically and stay read only.</p>
          </div>

          <section class="sidebar-block" aria-labelledby="overview-title">
            <p id="overview-title" class="section-label">Overview</p>
            <dl class="summary-list" id="summary-list">
              ${renderSummary(summary, deployMode)}
            </dl>
          </section>

          <section class="sidebar-block" aria-labelledby="actions-title">
            <p id="actions-title" class="section-label">Actions</p>
            <p class="sidebar-copy">${renderDeployDescription(deployMode)}</p>
          </section>

          <div class="sidebar-actions">
            <button id="deploy-button" type="button" class="primary-button" ${canDeploy ? "" : "disabled"}>Deploy worker</button>
            ${localAdminAccess
              ? '<p class="sidebar-copy">Loopback request detected. Admin access is automatic in local development.</p>'
              : `<form method="post" action="/admin/logout">
              <button type="submit" class="secondary-button">Log out</button>
            </form>`}
          </div>
        </aside>

        <section class="content">
          <header class="page-header">
            <div class="page-header-copy">
              <p class="page-kicker">Key routing</p>
              <h1>All keys, one surface.</h1>
              <p>Review health, current-month usage, and cooldowns at a glance. Add managed keys from the toolbar and leave worker secrets untouched.</p>
            </div>
            <button id="open-create-key-button" type="button" class="primary-button">
              <span class="button-icon" aria-hidden="true">+</span>
              <span>Add key</span>
            </button>
          </header>

          <p id="notice" class="notice-bar" aria-live="polite">Ready.</p>

          <section class="toolbar" aria-label="Key filters">
            <label class="search-field">
              <span class="field-label">Search</span>
              <input id="search-input" type="search" placeholder="Search by key name" />
            </label>

            <div class="filter-group">
              <span class="field-label">Filter</span>
              <div class="filter-rail" id="filter-rail">
                ${renderFilterButton("all", "All", true)}
                ${renderFilterButton("managed", "Managed", false)}
                ${renderFilterButton("env", "Worker secrets", false)}
                ${renderFilterButton("cooling", "Cooling", false)}
              </div>
            </div>
          </section>

          <section class="list-shell" aria-labelledby="key-list-title">
            <div class="list-top">
              <div class="list-top-copy">
                <p class="page-kicker">Keys</p>
                <h2 id="key-list-title">Routing inventory</h2>
                <p>Managed keys can be edited here. Worker secrets are visible for context only.</p>
              </div>
              <p class="result-count" id="result-count">${keys.length} key${keys.length === 1 ? "" : "s"} shown</p>
            </div>

            <div class="list-head" aria-hidden="true">
              <span class="list-column-label">Key</span>
              <span class="list-column-label">Status</span>
              <span class="list-column-label">Requests</span>
              <span class="list-column-label">This month</span>
              <span class="list-column-label">Last used</span>
              <span class="list-column-label">Actions</span>
            </div>

            <ul class="key-list" id="key-list">
              ${renderKeyRows(keys)}
            </ul>
          </section>
        </section>
      </main>

      <div class="modal-shell" id="create-key-modal" hidden>
        <section class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="create-key-title">
          <div class="modal-head">
            <div class="modal-head-copy">
              <p class="page-kicker">Add managed key</p>
              <h2 id="create-key-title">Save a new Speechmatics key.</h2>
              <p>Use short names like <code>EU_1</code> or <code>BACKUP_B</code>. Managed keys are stored inside the worker and can be deleted later.</p>
            </div>
            <button id="close-create-key-button" type="button" class="secondary-button modal-close" aria-label="Close dialog">X</button>
          </div>

          <form id="create-key-form" class="modal-form">
            <div class="field">
              <label for="create-key-name" class="field-label">Key name</label>
              <input id="create-key-name" name="name" type="text" placeholder="EU_1" pattern="[A-Za-z0-9_\\-]+" required />
            </div>

            <div class="field">
              <label for="create-key-value" class="field-label">Speechmatics API key</label>
              <input id="create-key-value" name="value" type="password" placeholder="sm_api_key..." required />
            </div>

            <p class="helper-text">Worker secrets remain the source of truth for shared environment keys. This dialog only adds durable, managed keys.</p>

            <div class="form-actions">
              <button id="cancel-create-key-button" type="button" class="secondary-button">Cancel</button>
              <button type="submit" class="primary-button">Save key</button>
            </div>
          </form>
        </section>
      </div>
    `,
    renderConsoleScript(keys, canDeploy, deployMode),
  );
};

const renderSummary = (
  summary: ReturnType<typeof summarizeKeys>,
  deployMode: "github" | "webhook" | "none",
): string => {
  return [
    renderSummaryRow("Total keys", summary.total),
    renderSummaryRow("Managed", summary.managed),
    renderSummaryRow("Worker secrets", summary.env),
    renderSummaryRow("Ready", summary.ready),
    renderSummaryRow("Cooling", summary.cooling),
    renderSummaryRow("UTC month sessions", summary.currentMonthSessionCount),
    renderSummaryRow("UTC month usage", formatUsageDuration(summary.currentMonthSessionDurationMs)),
    renderSummaryRow("Over 300m", summary.overMonthlyLimit),
    renderSummaryRow("Deploy", renderDeploySummary(deployMode)),
  ].join("");
};

const renderDeploySummary = (deployMode: "github" | "webhook" | "none"): string => {
  if (deployMode === "github") {
    return "GitHub Actions";
  }

  if (deployMode === "webhook") {
    return "Webhook";
  }

  return "Manual";
};

const renderDeployDescription = (deployMode: "github" | "webhook" | "none"): string => {
  if (deployMode === "github") {
    return "GitHub Actions deploy is connected. Trigger a fresh rollout when key configuration changes.";
  }

  if (deployMode === "webhook") {
    return "Deploy webhook is connected. Trigger a fresh rollout when key configuration changes.";
  }

  return "Deploy is not configured. Add DEPLOY_WEBHOOK_URL or set GITHUB_DEPLOY_OWNER, GITHUB_DEPLOY_REPO, GITHUB_DEPLOY_WORKFLOW, GITHUB_DEPLOY_REF, and GITHUB_DEPLOY_TOKEN to enable deploy from this console.";
};

const renderSummaryRow = (label: string, value: number | string): string => {
  return `<div class="summary-row"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(String(value))}</dd></div>`;
};

const renderFilterButton = (filter: KeyFilter, label: string, active: boolean): string => {
  return `<button type="button" class="filter-chip" data-filter="${filter}" data-active="${active ? "true" : "false"}" aria-pressed="${active ? "true" : "false"}">${escapeHtml(label)}</button>`;
};

const renderKeyRows = (keys: ManagedKeyView[]): string => {
  if (keys.length === 0) {
    return `<li class="empty-state"><strong>No keys configured yet.</strong><span>Use Add key or provide a worker secret named <code>SPEECHMATICS_KEY_*</code>.</span></li>`;
  }

  return keys.map(renderKeyRow).join("");
};

const renderKeyRow = (key: ManagedKeyView): string => {
  const source = getSourceMeta(key.source);
  const status = getStatusMeta(key);
  const currentMonthUsage = formatCurrentMonthUsage(key);
  const currentMonthNote = `${formatSessionCount(key.currentMonthSessionCount)} this month`;
  const lastUsedAt = formatLastUsedAt(key.lastUsedAt);
  const lastResult = typeof key.lastStatus === "number" ? `HTTP ${key.lastStatus}` : "No result yet";
  const actionMarkup = key.source === "managed"
    ? `<button type="button" class="quiet-button danger-button" data-action="delete" data-name="${escapeHtml(key.name)}">Delete</button>`
    : `<span class="readonly-chip">Read only</span>`;

  return `<li class="list-row">
    <div class="row-name">
      <strong class="key-name">${escapeHtml(key.name)}</strong>
      <div class="key-meta">
        <span class="source-badge ${source.className}">${source.label}</span>
        <span>${key.success} token success</span>
        <span aria-hidden="true">/</span>
        <span>${key.failures} token failures</span>
        <span aria-hidden="true">/</span>
        <span>${formatSessionCount(key.sessionCount)} lifetime</span>
        <span aria-hidden="true">/</span>
        <span>${formatUsageDuration(key.sessionDurationMs)} lifetime</span>
        <span aria-hidden="true">/</span>
        <span>${escapeHtml(lastResult)}</span>
      </div>
    </div>
    <div class="row-stat">
      <span class="status-badge ${status.className}">${status.label}</span>
      <span class="row-note">${escapeHtml(status.note)}</span>
    </div>
    <div class="row-stat">
      <span class="list-column-label">Requests</span>
      <strong>${key.used}</strong>
    </div>
    <div class="row-stat">
      <span class="list-column-label">This month</span>
      <strong>${escapeHtml(currentMonthUsage)}</strong>
      <span class="row-note">${escapeHtml(currentMonthNote)}</span>
    </div>
    <div class="row-stat">
      <span class="list-column-label">Last used</span>
      <strong>${escapeHtml(lastUsedAt)}</strong>
    </div>
    <div class="row-actions">
      <button type="button" class="quiet-button" data-action="reset" data-name="${escapeHtml(key.name)}">Reset</button>
      ${actionMarkup}
    </div>
  </li>`;
};

const summarizeKeys = (keys: ManagedKeyView[]) => {
  const now = Date.now();
  const managed = keys.filter((key) => key.source === "managed").length;
  const env = keys.length - managed;
  const cooling = keys.filter((key) => key.cooldownUntil > now).length;
  const currentMonthSessionCount = keys.reduce((total, key) => total + key.currentMonthSessionCount, 0);
  const currentMonthSessionDurationMs = keys.reduce((total, key) => total + key.currentMonthSessionDurationMs, 0);
  const overMonthlyLimit = keys.filter((key) => key.isOverMonthlyLimit).length;

  return {
    total: keys.length,
    managed,
    env,
    cooling,
    ready: Math.max(keys.length - cooling, 0),
    currentMonthSessionCount,
    currentMonthSessionDurationMs,
    overMonthlyLimit,
  };
};

const getStatusMeta = (key: ManagedKeyView): { className: "ready" | "cooling"; label: string; note: string } => {
  const monthlyNote = key.isOverMonthlyLimit ? "Over 300m this month" : "Under 300m this month";
  if (key.cooldownUntil > Date.now()) {
    return {
      className: "cooling",
      label: "Cooling",
      note: `Until ${new Date(key.cooldownUntil).toLocaleString()} · ${monthlyNote}`,
    };
  }

  return {
    className: "ready",
    label: "Ready",
    note: key.isOverMonthlyLimit ? "Fallback only after below-cap keys" : monthlyNote,
  };
};

const getSourceMeta = (source: ManagedKeyView["source"]): { className: "managed" | "env"; label: string } => {
  if (source === "managed") {
    return {
      className: "managed",
      label: "Managed",
    };
  }

  return {
    className: "env",
    label: "Worker secret",
  };
};

const formatSessionCount = (count: number): string => {
  return `${count} session${count === 1 ? "" : "s"}`;
};

const formatUsageDuration = (durationMs: number): string => {
  const totalSeconds = Math.max(0, Math.round(durationMs / 1000));
  if (totalSeconds >= 3600) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor(totalSeconds % 3600 / 60);
    return `${hours}h ${minutes}m`;
  }

  if (totalSeconds >= 60) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}m ${seconds}s`;
  }

  return `${totalSeconds}s`;
};

const formatCurrentMonthUsage = (key: ManagedKeyView): string => {
  return `${formatUsageDuration(key.currentMonthSessionDurationMs)} of 300m`;
};

const formatLastUsedAt = (lastUsedAt?: number): string => {
  if (typeof lastUsedAt !== "number") {
    return "Never used";
  }

  return new Date(lastUsedAt).toLocaleString();
};

const escapeHtml = (value: string): string => {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
};
