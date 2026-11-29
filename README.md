# Zof Command Center — MVP

A single-operator Sales Engineer command center for humans and agents. This is the MVP shell and design foundation; the full build order is in [`docs/roadmap.md`](docs/roadmap.md) and the build brief in [`docs/master-prompt.md`](docs/master-prompt.md).

## Project structure

```
.
├── index.html                root redirect for Pages output `/`
├── web/                      deployable frontend (served as site root)
│   ├── index.html            command center shell
│   ├── offline.html          service-worker fallback
│   ├── manifest.json         PWA manifest
│   ├── sw.js                 service worker
│   ├── styles/
│   │   ├── tokens.css        trust palette and design tokens
│   │   └── app.css           layout and component styles
│   ├── js/app.js             interactions, demo gate, help, agent briefs
│   ├── help.json             in-app help articles
│   └── icons/                brand icons
├── open-me.html              single-file copy you can double-click
├── review.html               fresh login-free copy for browser review
├── scripts/serve.mjs         zero-dependency local/static server with API proxy
├── scripts/build-standalone.mjs  rebuilds open-me.html
├── api/                      scoped API, sessions, AI adapter, audit trail
├── db/                       dialect-neutral schema and migration
├── config/                   dev / staging / prod config shapes
├── .env.example              environment variable template
├── tests/                    automated structure, design, smoke and API tests
├── .github/workflows/        CI and deploy pipelines
└── docs/                     role research, brief, roadmap, source scrape
```

## Run locally

```bash
npm start
```

Easiest: double-click `review.html` (or `open-me.html`) — it opens the full dashboard in your browser with no server, no login gate, and no setup.

The served version is at `http://localhost:4173` with no client-side login gate. Start the scoped API separately with `npm run api` (HTTP `8787`); the static server proxies `/api` to it. Endpoints cover health, sessions, help, accounts, evidence, briefs, agent tasks, suppressions, audit, and metrics. No dependencies need installing; everything uses only Node.js built-ins.

Click **Help** (or press `?`) for searchable in-app documentation. Click **Generate** in Agent Activity to draft a sourced brief: claims must have HTTP URLs, the draft waits for human approval, and no send path exists. The default AI provider is `fixture`; set `ZOF_LLM_PROVIDER=openai` and `ZOF_LLM_API_KEY` for a live model. Rebuild the double-click file with `npm run build:standalone`.

## Cloudflare Pages security

Production access is enforced by `functions/_middleware.js` at the Cloudflare edge. Set `ACCESS_PASSWORD` and `SESSION_SECRET` in **Cloudflare → Workers & Pages → sell → Settings → Environment variables**; the site fails closed with HTTP 503 until both are present. Sessions are HMAC-SHA256 signed, `HttpOnly`, `Secure`, `SameSite=Lax`, and expire after 8 hours. There is no client-side bypass and no service-worker shell cache. **Sign out** clears the edge session cookie via `/logout`; Settings is reachable from the sidebar and avatar menu. root `_headers` adds `no-store`, a content security policy, `nosniff`, frame denial, and a strict referrer policy. For email-based SSO, Cloudflare Access can be layered in front of the same site.

## Automated checks

```bash
npm run check
```

This runs, in order:

1. `node --check` on the browser script, static server, and all API modules.
2. `tests/structure.test.mjs` — required files and folders exist.
3. `tests/design.test.mjs` — trust palette tokens are present, legacy neon colors are absent, stylesheet order is correct, manifest and icons use the navy brand.
4. `tests/smoke.test.mjs` — every route returns 200 with expected content, missing routes return 404, and path traversal is rejected.
5. `tests/api.test.mjs` — sessions, rate limiting, tenant scoping, dedupe, suppression, idempotency, help articles, sourced brief generation, human approval, audit actors, and metrics denominators.
6. `tests/security.test.mjs` — edge authentication, signed sessions, fail-closed configuration, no client-side bypass, and security headers.
7. `tests/navigation.test.mjs` — five distinct views, hash links, tab targets, and no pipeline re-show bug.
8. `tests/ux.test.mjs` — header delivery, inert dialogs, focus trapping, mobile help/toasts, history, search, demo labels, settings, logout, and fresh help docs.

## CI/CD

- **CI** (`.github/workflows/ci.yml`) runs `npm run check` on every push and pull request to `main`, and on manual dispatch.
- **Deploy** (`.github/workflows/deploy.yml`) re-runs the full checks, then syncs `web/` to the server on a `v*` tag or manual dispatch. It never deploys a failing build. Cloudflare Pages deploys from Git with output directory `web/` and root `functions/`; the SSH workflow is unused for Pages.

Required repository secrets for deploy:

| Secret | Value |
|---|---|
| `DEPLOY_HOST` | Hostname of the server |
| `DEPLOY_USER` | SSH user with write access to the web root |
| `DEPLOY_PATH` | absolute path to the directory served at `sell.gabochie.com` |
| `DEPLOY_KEY` | private SSH key for that user |
| `RELOAD_COMMAND` | command to reload the web server after sync |

Promotion path: MVP is served at `sell.gabochie.com`; after validation, the same code moves to `app.sell.gabochie.com` and public marketing pages take the root domain. Demo URLs derive from `location.host`, so no code change is needed for that move.

## Publish to GitHub

The project is already pointed at `gabochie/sell` on branch `main`.

1. On GitHub, create an empty repository named `sell` under `gabochie`. Do not add a README, license, or `.gitignore`.
2. In `/public/zof`, run:

```bash
git add .
git commit -m "Build Zof command center MVP foundation"
git push -u origin main
```

3. After the push, add the deploy secrets listed above in the repository settings, then tag a release with `v0.1.0` to trigger deployment.

## Color scheme and rationale

The palette is built for **trust and clarity**, not decoration: deep navy for authority and stability, a restrained corporate blue as the primary action color, teal as a calm secondary, and semantic green/amber/red for status.

| Token | Hex | Use | Contrast on panel |
|---|---|---|---|
| `--bg` | `#0B1220` | page background | — |
| `--panel` | `#111B2E` | cards and surfaces | — |
| `--accent` | `#2563EB` | primary actions, links, active state | 5.17:1 with white |
| `--accent2` | `#0F766E` | secondary emphasis | — |
| `--good` | `#22C55E` | success, healthy agents | 7.55:1 |
| `--warn` | `#F59E0B` | caution, at-risk deals | 8.01:1 |
| `--danger` | `#F87171` | errors, opt-outs, kill switch | 6.22:1 |
| `--text` | `#EAF0F8` | primary text | 16.33:1 |
| `--muted` | `#A8B5C8` | secondary text | 8.29:1 |

Blue is the dominant hue because it is consistently associated with reliability and professionalism in enterprise and financial interfaces. All text/background pairs above meet or exceed WCAG AA; most meet AAA. Neon gradients were removed — the previous cyan/purple prototype read as playful rather than trustworthy.

## MVP scope

- Command center shell with dashboard, pipeline board, agent activity, evidence and outreach surfaces.
- Five responsive views wired to the mobile bottom bar and sidebar: pipeline, accounts, demos, follow-up, and metrics.
- Searchable in-app help and documentation drawer, backed by `web/help.json`.
- Sourced research brief generation with URL-per-claim validation, draft status, human approval, and no send path.
- Agent identity, dry-run, idempotency, cancellation, and separate human/agent audit actors.
- Host-aware demo links with optional `window.ZOF_CC_CONFIG.appHost` override.
- Offline fallback and installable PWA manifest.
- Automated quality gates and safe static deployment.

A scoped, JSON-backed API foundation and pluggable AI adapter are in place; Postgres migration, MCP tool bindings, and public marketing pages remain in later roadmap phases.
