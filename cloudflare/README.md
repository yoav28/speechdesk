# SpeechDesk Broker

This broker is intended for self-hosted Speechmatics access. Do not embed `SPEECHDESK_APP_SECRET` into a published desktop client.

This worker exposes `POST /v1/speechmatics/realtime-token`, rotates across every configured Speechmatics API key automatically, tracks completed session usage per key by UTC month, and ships with a small admin UI at `/admin`.

## How key discovery works

The worker scans its Cloudflare environment for secrets named `SPEECHMATICS_KEY_*`.

Examples:

- `SPEECHMATICS_KEY_A`
- `SPEECHMATICS_KEY_EU_1`
- `SPEECHMATICS_KEY_BACKUP_B`

There is no fixed limit on the number of configured keys.

You can manage keys in two ways:

- Environment secrets named `SPEECHMATICS_KEY_*`
- Managed keys stored in the worker through the `/admin` UI

Environment secrets are read only in the UI. Managed keys can be added and deleted in the UI.

## Prerequisites

- Cloudflare account with Workers enabled
- `pnpm`
- `wrangler` access authenticated for the target Cloudflare account
- A shared app secret for your client in `SPEECHDESK_APP_SECRET`
- One or more Speechmatics API keys

## Local setup

Install dependencies:

```bash
cd cloudflare
pnpm install
```

Create a local secrets file at `cloudflare/.dev.vars`:

```bash
SPEECHDESK_APP_SECRET="your-shared-secret"
ALLOW_LOCAL_ADMIN_BYPASS="true"
SPEECHMATICS_KEY_A="your-speechmatics-api-key"
```

Add more local keys by adding more `SPEECHMATICS_KEY_*` entries:

```bash
SPEECHDESK_APP_SECRET="your-shared-secret"
ALLOW_LOCAL_ADMIN_BYPASS="true"
SPEECHMATICS_KEY_A="your-first-key"
SPEECHMATICS_KEY_EU_1="your-second-key"
SPEECHMATICS_KEY_BACKUP_B="your-third-key"
```

Run locally:

```bash
pnpm dev
```

Open the admin UI:

```text
http://127.0.0.1:8787/admin
```

When `ALLOW_LOCAL_ADMIN_BYPASS="true"` is set for local development, opening the admin UI on a loopback host such as `localhost`, `127.0.0.1`, or `::1` authorizes automatically without a manual sign-in step. Leave this unset in deployed environments.

Cloudflare's current Wrangler docs say local secrets for `wrangler dev` should be provided in `.dev.vars` or `.env` next to `wrangler.jsonc`, rather than relying on deployed secrets.

Optional local deploy button setup with a generic webhook:

```bash
DEPLOY_WEBHOOK_URL="https://your-deploy-endpoint.example.com"
DEPLOY_WEBHOOK_TOKEN="your-webhook-bearer-token"
```

Optional local deploy button setup with GitHub Actions instead of a webhook:

```bash
GITHUB_DEPLOY_OWNER="yoav28"
GITHUB_DEPLOY_REPO="speechdesk"
GITHUB_DEPLOY_WORKFLOW="deploy-broker.yml"
GITHUB_DEPLOY_REF="main"
GITHUB_DEPLOY_TOKEN="github_pat_or_token_with_repo_and_workflow_scope"
```

## Deploy

Set deployed secrets:

```bash
cd cloudflare
pnpm wrangler secret put SPEECHDESK_APP_SECRET
pnpm wrangler secret put SPEECHMATICS_KEY_A
```

Deploy the worker:

```bash
cd cloudflare
pnpm deploy
```

After deploy, the worker accepts:

- Method: `POST`
- Path: `/v1/speechmatics/realtime-token`
- Path: `/v1/speechmatics/session-usage`
- Header: `x-whispr-app-secret: <your shared secret>`
- Admin UI: `GET /admin`

Keep `ALLOW_LOCAL_ADMIN_BYPASS` unset in production so admin access always requires the shared secret.

Example:

```bash
curl -X POST "https://<your-worker-domain>/v1/speechmatics/realtime-token" \
  -H "x-whispr-app-secret: <your shared secret>"
```

## Manage keys in the UI

Open:

```text
https://<your-worker-domain>/admin
```

Use the shared app secret to sign in.

The UI can:

- Add or update managed keys
- Delete managed keys
- Reset per-key routing stats, monthly usage history, last-used time, and cooldown state
- Show read-only environment keys plus current UTC month usage, over-limit fallback state, and last-used time
- Trigger a GitHub Actions deploy when `GITHUB_DEPLOY_*` is configured
- Trigger a deploy webhook when `DEPLOY_WEBHOOK_URL` is configured

The deploy button does not run `wrangler deploy` directly from the browser. It either dispatches the configured GitHub Actions workflow or sends a `POST` request from the worker to the configured webhook URL.

## Manage environment keys with Wrangler

Add a key:

```bash
pnpm wrangler secret put SPEECHMATICS_KEY_NEW_REGION
```

Rotate a key in place:

```bash
pnpm wrangler secret put SPEECHMATICS_KEY_A
```

Delete a key:

```bash
pnpm wrangler secret delete SPEECHMATICS_KEY_BACKUP_B
```

List secrets configured for the worker:

```bash
pnpm wrangler secret list
```

Recommended operational pattern:

1. Add the new key with a new `SPEECHMATICS_KEY_*` name.
2. Deploy if needed for other code changes. Secret changes apply independently; a deploy is not required just to add or rotate a secret.
3. Confirm traffic is healthy.
4. Delete old keys after the cutover.

## Routing behavior

- Keys are loaded from both worker environment secrets and UI-managed durable storage.
- Non-cooling keys are preferred first.
- Non-cooling keys under 300 minutes of usage in the current UTC month are preferred over keys at or above 300 minutes.
- Within each routing bucket, keys with lower current UTC month usage are tried first to keep load balanced.
- Retryable upstream failures put a key on a 5 minute cooldown.
- If every non-cooling key is already at or above 300 minutes for the current UTC month, the worker still routes to the lowest-usage key instead of failing.
- If every key is cooling down or failing, the worker returns `503`.
- Completed client sessions can be reported to `POST /v1/speechmatics/session-usage` so each key accumulates lifetime totals plus UTC month bucketed session count and used quota time in durable storage.

## Validation

Run the TypeScript check before deploying:

```bash
pnpm check
```
