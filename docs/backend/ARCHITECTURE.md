# ollo backend — architecture & contract

Status: v1 (2026-12-02). This file is the contract between the API (`apps/api`), the importer
(`tools/backend`) and the website (`apps/web/lib/data.ts`). Change it first, then the code.

## Why this shape
Today the site downloads static JSON from `apps/web/public/data` (184 MB on disk; a first landing
visit pulls ~46 MB raw). Icon paths sit in 16 chunks of 4–6 MB, so 36 tiles cost a 5 MB download.

The backend is **all Cloudflare** (account already on Workers Paid):

| Piece | Service | Holds |
|---|---|---|
| `ollo-db` | D1 (SQLite, APAC) | every icon (meta + paths), motion recipes, illustrations, Hairline figure code, categories, meta |
| `ollo-assets` | R2 | versioned bulk snapshots (`v/<version>/index.json`, `motion.json`, `illustrations.json`) |
| `ollo-api` | Worker (`apps/api`) | read-only JSON API, CORS `*`, edge-cached per data version |

Why not Supabase for this: free egress + edge cache at Cloudflare matters for an asset CDN, D1 has
no egress fees, the account is already paid, and one CLI (wrangler) does everything. Supabase can be
added later for accounts/payments without touching this.

Design rules:
- **Same UI, same features.** Search/filter/sort stay client-side over the slim index (≈0.8 MB
  brotli) so results are byte-identical to today. Heavy payloads (SVG paths, illustration
  templates, Hairline figures) are fetched **per item, on demand**.
- **Versioned + immutable.** Every import gets a `version` (e.g. `273-c73e3a8`). Snapshot keys and
  cache keys include it; responses are `Cache-Control: public, max-age=300, s-maxage=31536000`
  with the Worker purging nothing — a new version simply changes the URLs the client asks for.
  Version-pinned URLs (`?v=<version>`) get `max-age=31536000, immutable`.
- **Edge cache** via `caches.default` for every GET (key = full URL incl. `v`).

## D1 schema (`apps/api/migrations/0001_init.sql`)
```sql
meta(key TEXT PRIMARY KEY, value TEXT NOT NULL)            -- JSON values
categories(id TEXT PRIMARY KEY, ord INTEGER, title TEXT, count INTEGER)
icons(n TEXT PRIMARY KEY, ord INTEGER NOT NULL, t TEXT, c TEXT, g TEXT,
      m TEXT, b INTEGER, mi INTEGER, o TEXT, f TEXT)       -- o = outline record JSON {d,s,x}; f = fill JSON
motion(id INTEGER PRIMARY KEY, spec TEXT NOT NULL)
illustrations(n TEXT PRIMARY KEY, ord INTEGER NOT NULL, t TEXT, c TEXT, g TEXT,
      live INTEGER, a INTEGER, motion TEXT, stroke TEXT, fill TEXT, duotone TEXT)
hairline_figures(n TEXT PRIMARY KEY, code TEXT NOT NULL)
```
`meta` keys: `version`, `total`, `latest`, `batchDate`, `attrs`, `styles`, `tokens`,
`hairline_kernel`, `counts` ({icons, illustrations, figures, latestCount}), `updated_at`.

`ord` = array position in today's `index.json` / `illustrations.json` (that order **is** "Most popular").

Value encoding (as written by `tools/backend/sync.mjs`): every `meta.value` is JSON text, including
strings (`version` is stored as `"273-c73e3a8"` with the quotes; `hairline_kernel` is a JSON string of
the kernel code). `icons.o` / `icons.f` are `JSON.stringify` of the chunk entry (`f` may be a JSON
string when the fill SVG was kept raw). `motion.spec` and `illustrations.motion` are JSON;
`illustrations.motion` is SQL `NULL` when the source has `null`. Missing optional columns
(`m`, `b`, `mi`, `live`, `a`, `fill`, `duotone`) are SQL `NULL`.

`version` = `<latest batch>-<7-char commit sha from public/data/.source>`. If the same commit is
re-imported with different content, the importer appends `.<6-hex content hash>` (e.g.
`273-c73e3a8.1f2e3d`) so version-keyed caches never mix data.

## R2 snapshot keys (written by the importer)
- `v/<version>/index.json` — exactly today's `index.json` shape **minus `k` per icon** and with
  `chunks` removed; plus top-level `version` and `latestCount`.
- `v/<version>/motion.json` — today's motion.json array.
- `v/<version>/illustrations.json` — array of `{n,t,c,g,live?,a?,motion}` in `ord` order
  (**no templates**).
- `current.json` — `{ "version": "<version>" }` (written last = atomic switch).

## API (`https://ollo-api.<subdomain>.workers.dev`)
All `GET`, JSON unless noted, CORS `Access-Control-Allow-Origin: *` (Figma plugin has a null origin),
`OPTIONS` answered. Errors: `{ "error": "..." }` with 4xx/5xx. `v` query param optional everywhere;
when present and ≠ current version the response still serves current data but with short cache.

| Endpoint | Returns |
|---|---|
| `/v1/version` | `{ version, counts, updated_at }` — no edge cache (max-age 30) |
| `/v1/index` | R2 `v/<version>/index.json` |
| `/v1/motion` | R2 `v/<version>/motion.json` |
| `/v1/icons/svg?style=<s>&names=a,b,c` | `{ "<name>": "<svg>" }` — ≤ 200 names, decoded server-side exactly like `decode()` in `apps/web/lib/data.ts` (same `SVG_OPEN`, `attrs`). Unknown names omitted. |
| `/v1/icons/motion?names=a,b` | `{ "<name>": spec }` for animated icons only (≤ 200 names) — lets the landing page skip `/v1/index` + `/v1/motion` |
| `/v1/summary` | `{ version, total, latest, latestCount }` — landing-page numbers without the index |
| `/v1/icons/:name` | `{ n,t,c,g,m,b,motion:spec|null, svg:{light,regular,bold,duotone,fill} }` |
| `/v1/search?q=&collection=&limit=&offset=` | server search using the **same** `apps/web/lib/search.ts` (`searchIcons`) — for API/React/Figma/AI consumers; website does not need it |
| `/v1/categories` | `[{id,title,count}]` |
| `/v1/illustrations` | R2 `v/<version>/illustrations.json` (meta only) |
| `/v1/illustrations/templates?names=a,b` | `{ "<name>": { stroke, fill?, duotone? } }` — ≤ 100 names |
| `/v1/hairline/kernel` | `application/javascript` — kernel code |
| `/v1/hairline/figures?names=a,b` | `{ "<name>": "<code>" }` — ≤ 100 names |

### API details (as implemented in `apps/api`, tested in `apps/api/test`)
- **Storage encoding the API reads:** `meta.value`, `icons.o/f`, `motion.spec`, `illustrations.motion` are
  JSON text; `illustrations.stroke/fill/duotone` and `hairline_figures.code` are raw strings;
  `meta.hairline_kernel` is a JSON string (served raw as JS).
- **Current version:** R2 `current.json`, falling back to D1 `meta.version`; memoised per isolate for 30 s.
- **Names:** `[a-z0-9-]`, 1–80 chars, comma-separated, trimmed, de-duplicated; anything else → 400.
  `collection` follows the same rule.
- `/v1/icons/svg`: `style` defaults to `regular`; keys come back in request order.
- `/v1/icons/:name` and `/v1/search` items omit `m`/`b` when the icon has none (same as the index);
  `svg.<style>` is `null` if that style is missing. Unknown icon → 404.
- `/v1/search`: `limit` default 60, clamped to 500; `offset` default 0; `q` truncated to 200 chars;
  empty `q` returns everything in "Most popular" order. Response `{ total, items: [{n,t,c,g,m?,b?}] }`.
- **Caching:** edge key = URL with `v` removed, params sorted, `v=<current>` appended. Client
  `Cache-Control`: no `v` → `public, max-age=300, s-maxage=31536000`; `v` = current →
  `public, max-age=31536000, immutable`; stale `v` → `public, max-age=60`. `ETag: "<version>"`,
  `If-None-Match` → 304. Errors are `no-store` and never edge-cached. `HEAD` supported.
  `caches.default` only takes effect on a custom domain/route, not on `*.workers.dev`.
- CORS headers + `Vary: Accept-Encoding` on every response including errors and 304/204.

## Website wiring (`apps/web/lib/data.ts`)
- `API = window.__OLLO__?.api ?? process.env.NEXT_PUBLIC_OLLO_API ?? '<deployed worker url>'`.
- If `window.__OLLO__.data` is set (preview build, legacy Figma plugin) keep the old static path.
- `loadIndex` → `/v1/index` (fill `k: 0`, keep `a` derivation). `loadIcons(icons, style)` → batches
  of ≤ 200 uncached names to `/v1/icons/svg`, sorted, same return shape + `rendered` cache.
- `loadMotion` → `/v1/motion`. `loadIllustrations` → meta list; templates via
  `loadIllustrationTemplates(names)`; components that read `it.types.*` must await it (lazy per tile).
- `loadHairline` replaced by kernel + per-figure loading in `lib/hairline.ts` (`mountLive` loads
  only the figure it mounts).

## Sync after every icon batch
```
pnpm --filter @library/web data      # builds apps/web/public/data (as today)
node tools/backend/sync.mjs --remote # upserts D1, uploads snapshots, flips current.json
```
(`pnpm backend:sync --remote` is the same.) Write order: D1 changed rows → D1 prune of removed rows →
R2 `v/<version>/*` → R2 `current.json` → D1 `meta.version` + `updated_at`. So new per-item rows exist
before any reader sees the new version, and both version pointers flip at the very end. Rows of icons
removed from the library disappear at the prune step (before the switch); a client still on the old
index just gets that name omitted from `/v1/icons/svg`. Details and flags: `tools/backend/README.md`.

## Website hosting (Cloudflare)
The site is a static export served by the assets-only Worker `ollo-web`
(`apps/web/wrangler.jsonc`, https://ollo-web.resentric.workers.dev). No icon data ships with it:
`scripts/build-cf.mjs` builds into `apps/web/out` with `NEXT_OUTPUT=export` and drops `out/data`.
```
pnpm --filter @library/web deploy   # build:cf + wrangler deploy
```
Accounts (like clyro): Better Auth runs inside `ollo-web` at `/api/auth/*`; account data is at
`/api/me` and `/api/favourites` (`apps/web/worker`), stored in D1 `ollo-auth` (`apps/web/migrations/auth`).
Secrets: `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY`; vars `GOOGLE_CLIENT_ID`,
`OLLO_AUTH_EMAIL_FROM`. Email codes and reset links switch on once Resend + a sender domain exist.
Google OAuth client: Google Cloud project `ollo`, redirect URI `<site>/api/auth/callback/google`.

## Access by plan (Free / Pro / Lifetime)
Rules: `apps/api/src/access.ts` (icons) + D1 `illustrations.free` (set by `sync.mjs` from
`packages/assets/access.json`, migration `0002_free.sql`). Every asset route takes an `Access`
(`plan`, `batchesUntil`):
- Free and signed out: every icon in Light + Regular; illustrations with `free = 1` in Stroke.
- Pro: + Bold / Fill / Duotone of batches whose `meta.batchDate` ≤ `batchesUntil` (null = all), every illustration.
- Lifetime: everything.

A locked asset is never sent as vectors: `apps/api/src/raster.ts` renders it with resvg-wasm into a
PNG mask (`<svg data-ollo-preview>`, still recolourable). Illustration previews are stored in D1
`ill_previews` (migration 0003; one query per request, redrawn only when the drawing's hash changes;
pre-rendered by `node tools/backend/warm-previews.mjs`). `/v1/illustrations/templates?types=stroke` returns
only the asked types (the grid asks for the one it shows); a live figure's open Fill / Duotone come back
as `"derive"` and are drawn in the browser from its Stroke. Paid tiers are answered `private` with `Vary: Cookie` and
an ETag suffixed with the tier; the public `ollo-api` always answers as signed out.

## Website worker (`apps/web/worker`)
Routes in order: `/api/auth/*` Better Auth → `/api/v1/*` the same API with the visitor's plan
(`assets.ts`, bindings `OLLO_DB` / `OLLO_R2`) → `/api/me`, `/api/favourites`, `/api/waitlist`
(`account.ts`) → data pages (`pages.ts`) → static files.

Data pages `/`, `/icons`, `/icons/<name>`, `/illustrations`, `/illustrations/<name>` get their title,
description, canonical/og tags and first screen of data (`<script id="ollo-ssr">`, free data only, so
the HTML is cached publicly for 60 s). Unknown names answer 404. Other routes (`/pricing`, `/signin`,
`/signup`, `/licence`, `/terms`, `/privacy`, `/refunds`, account screens) are prerendered pages.

Checkout is closed: Pro / Lifetime buttons add the signed-in user to `waitlist` (D1 `ollo-auth`).
Plans are set with `pnpm plan set <email> <plan> [date]` (`tools/admin/plan.mjs`); see `docs/UPLOAD.md`.
