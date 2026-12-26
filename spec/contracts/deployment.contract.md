# Cloudflare Deployment HTTP Contract

**Status**: Active | **Version**: 1.1.0

**Producer**: Cloudflare Worker (`worker/index.ts`) + Static Assets (`dist/`)

**Consumer**: Frontend modules in `public/` and the Cloudflare runtime

## Purpose

Define the observable HTTP surface and environment requirements for deploying LUXZ GLOBAL
CENTER on Cloudflare Workers with Static Assets. Cloudflare Workers is the only serverless
deployment target of the project.

## Preconditions

- Node.js 22.18 or newer with locked dependencies (`npm ci`).
- Frontend built into `dist/` with `npm run build`.
- `wrangler.jsonc` declares `main`, `assets.directory` and the `ASSETS` binding.
- Environment bindings configured in Cloudflare or local `.dev.vars`:
  - `SUPABASE_URL` (public configuration value)
  - `SUPABASE_PUBLISHABLE_KEY` (publishable/browser-safe key)
  - `CENTRALONE_API_KEY` (server-only secret)
- `SUPABASE_SERVICE_ROLE_KEY` MUST NOT be exposed to the browser or returned by any endpoint.

## Authentication and authorization

- `/api/public-config` and `/api/exchange-rates` are public and unauthenticated.
- `/api/central-one` and `/api/centralone-catalog` require the server-side
  `CENTRALONE_API_KEY`; callers never provide or receive that key.
- `/api/create-payment` is a disabled placeholder and never charges or mutates financial data.
- The browser is never an authorization boundary for financial operations.

## Input and output schemas

| Method | Path | Input | Success output | Failure behavior |
|--------|------|-------|----------------|------------------|
| GET | `/api/public-config` | none | `200` `{ url: string, key: string }`, `Cache-Control: no-store` | `503` `{ error: string }` if env missing |
| GET | `/api/exchange-rates` | none | `200` or `502` `{ source: "Binance P2P", tradeType: "SELL", updatedAt: ISO-8601, rates: { VES: number\|null, COP: number\|null } }`, `Cache-Control: public, max-age=60, s-maxage=60`, `Access-Control-Allow-Origin: *` | `502` when no rate is available |
| GET | `/api/central-one` | none | `200` upstream JSON, `Cache-Control: public, max-age=60` | `503` missing key; upstream status with JSON body when upstream rejects; `502` network/parse error |
| GET | `/api/centralone-catalog` | none | `200` upstream JSON, `Cache-Control: public, max-age=60` | `503` missing key; `502` upstream rejection or network error |
| POST | `/api/create-payment` | none | Not enabled: `503` `{ error, message }` | `405` for non-POST |
| any | `/api/*` unknown | none | — | `404` `{ error: "Ruta no encontrada" }`, `Cache-Control: no-store` |

All endpoints return `405` with `{ error: "Método no permitido" }` and an `Allow` header
when called with an unsupported method.

Non-`/api/*` requests that do not match a static asset are delegated to `env.ASSETS.fetch(request)`
so the static asset routing and 404 behavior remain consistent.

## State transitions

| From | Event | To | Guard |
|------|-------|----|-------|
| Static asset present | Request asset path | Asset served by Cloudflare | Match in `dist/` |
| No asset match | Request `/api/<known>` | Endpoint handler | Supported method |
| No asset match | Request `/api/<unknown>` | JSON 404 | Path starts with `/api/` |
| No asset match | Request other path | `ASSETS` binding resolution | Worker invoked |

The Worker is stateless; no endpoint persists data or mutates balances.

## Idempotency and audit

- All GET endpoints are read-only and safe to replay.
- `create-payment` is idempotent in its disabled state: it performs no charge or mutation.
- Failure messages are stable Spanish strings and do not include secrets or stack traces.
- Deployment validation is deterministic through `npm run check`, Vitest and
  `wrangler deploy --dry-run` without production credentials.

## Acceptance examples

- GIVEN `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are configured, WHEN `GET /api/public-config`
  runs, THEN it returns `200` with only `url` and `key` and `Cache-Control: no-store`.
- GIVEN `SUPABASE_SERVICE_ROLE_KEY` exists in the Worker environment, WHEN
  `GET /api/public-config` runs, THEN the response body does not contain that secret.
- GIVEN Binance returns valid VES and COP quotes, WHEN `GET /api/exchange-rates` runs, THEN
  both rates are returned with public cache headers.
- GIVEN Binance fails for both currencies, WHEN `GET /api/exchange-rates` runs, THEN the
  response is `502` with both rates `null`.
- GIVEN an unsupported method, WHEN any `/api/*` endpoint is called, THEN it returns `405`
  with `Allow` and no side effects.
- GIVEN a request for `/images/logos/free-fire.svg`, WHEN the Worker does not own a route,
  THEN the request is delegated to `env.ASSETS.fetch` unchanged.

## Migration and rollback

- Migration (1.1.0): `wrangler.jsonc`, `worker/index.ts`, shared server modules in
  `src/server/`, frontend API endpoint constants, tests and Cloudflare deployment
  documentation. Configure Cloudflare env vars and secrets in the dashboard or with
  `wrangler secret put`.
- Rollback: revert the Worker/config changes. No persisted data or SQL migration is involved.
