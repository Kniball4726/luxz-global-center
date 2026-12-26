# MEMORY.md

<!-- MEMORY-SNAPSHOT-BEGIN -->
## Project memory snapshot

- Project: LUXZ GLOBAL CENTER
- Application: static frontend with Cloudflare Worker (Static Assets) and Supabase
- State: catalog and account prototype; real payments and balance spending are not enabled
- Architecture constraint: modular implementation, no unrelated domain logic in monolithic modules
- Security constraint: financial mutations and payment verification are server-only
- Source language: Spanish for product documentation and user-facing copy
- Constitution: spec/constitution.md
- Contracts: spec/contracts/
- Skills: spec/skills/
- Current baseline: TypeScript, HTML, CSS, SQL, Cloudflare Workers, Supabase
- Frontend build: Vite with TypeScript modules
- Server functions: TypeScript Web handlers in Cloudflare Worker
- CI: GitHub Actions runs Vitest, build/type-check, dependency audit, HTTP smoke checks and Worker bundle dry-run
- Working rule: update MEMORY.md through scripts/sync-memory.mjs after AGENTS.md governance changes
<!-- MEMORY-SNAPSHOT-END -->

## Operational handoffs

- Preserve the generated snapshot above without manual edits.
- Record completed work here only as a short dated handoff.
- Remove superseded operational notes instead of accumulating duplicate history.
- 2026-12-19: Established the initial SDD constitution, modular and contract governance,
  project skill structure, and AGENTS-to-MEMORY synchronization workflow.
- 2026-12-19: Started full-stack TypeScript migration with Vite; frontend and server
  function sources now compile through the npm validation scripts.
- 2026-12-19: Added the CI contract, GitHub Actions validation workflow, unit tests,
  dependency audit and credential-free HTTP smoke checks.
- 2026-12-26: Prepared Cloudflare Workers deployment with Static Assets (`wrangler.jsonc`,
  `worker/index.ts`, `src/server/` shared handlers, `/api/*` frontend endpoints, `.dev.vars`
  documentation and `wrangler deploy --dry-run` CI validation). No financial behavior changed.
- 2026-12-26: Removed legacy third-party serverless deployment files, dependency and docs.
  Cloudflare Workers is now the only serverless runtime; type-check config and scripts were
  renamed to `tsconfig.worker.json` and `build:worker`.
