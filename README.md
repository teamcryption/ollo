# ollo

Icons + illustrations (static and animated), one source of truth, three outputs: website, Figma plugin, developer packages. See `CLAUDE.md` for the product brief.

**Live site:** https://ollo-web.resentric.workers.dev (Cloudflare Worker `ollo-web`).

## Where to start

| I want to… | Read |
|---|---|
| Add or publish icons / illustrations, mark Free vs Pro, give someone a plan | [`docs/UPLOAD.md`](docs/UPLOAD.md) |
| Ship an icon batch with the generator | [`docs/cloud-batch-runbook.md`](docs/cloud-batch-runbook.md) |
| Understand the backend (D1, R2, `/api/v1`, access rules, previews) | [`docs/backend/ARCHITECTURE.md`](docs/backend/ARCHITECTURE.md) |
| Run the site locally for the Figma plugin | `tools/start-local.cmd` (or `node apps/web/scripts/dev.mjs`) |

Old handoff notes are kept for history in `docs/archive/`.

## Layout

| Path | What |
|---|---|
| `packages/assets` | Source of truth. `icons/<name>/{light,regular,bold,duotone,fill}.svg + meta.json`, `illustrations/<name>/{stroke,fill,duotone}.svg + meta.json`, `tokens.json`, `access.json` (Free rules), JSON schemas, raw Figma exports. |
| `packages/hairline-figures` | The live isometric illustrations (one `.js` per figure, `figures.json` lists what ships). |
| `packages/forge` | Icon source definitions + generator: one drawing per icon -> 5 styles, variants, motion presets, QA. |
| `packages/build` | Asset pipeline: CDN bundle, `manifest.json`, React component generation. |
| `packages/react` | `@library/react` components (not published to npm yet). |
| `apps/web` | The website: Next.js static export + Cloudflare Worker (pages with server data, `/api/v1` assets by plan, accounts on D1 `ollo-auth`). |
| `apps/api` | Public read API Worker `ollo-api` (D1 `ollo-db`, R2 `ollo-assets`), also used by the website worker as a library. |
| `apps/figma-plugin` | Figma plugin. |
| `tools/backend` | `sync.mjs`: built data -> D1/R2. `tools/admin/plan.mjs`: set a user's plan. `tools/batch`: icon batch helpers. |

## Commands

```bash
pnpm install
pnpm assets:publish     # rebuild site data + sync changed rows to D1/R2 (see docs/UPLOAD.md)
pnpm plan set <email> <free|pro|lifetime> [YYYY-MM-DD]
pnpm build              # turbo: assets pipeline -> React package
pnpm assets:validate    # check every meta.json + svg
pnpm --filter @library/web deploy   # deploy the website worker
```

## Asset format

- **Icons** - 24x24 viewBox, exported straight from Figma. The pipeline replaces `#171729` (`icon/primary`) with `currentColor`, hoists the stroke width to the root `<svg>` and keeps path order intact (motion targets path indexes). Duotone tint is `fill-opacity=.25` of the same colour, so one colour drives every style.
- **Optical sizing** - per-size stroke multiplier in `tokens.json -> icon.opticalStroke` (16px x1.25, 20px x1.1, 24px x1, 32px x0.875). Used for the per-size SVG/PNG output and by the React component.
- **Illustrations** - 260x260. Hex colours become `{{primary}}`, `{{secondary}}`, `{{background}}`, `{{ink}}` templates so any surface can recolour them. Named `<g>` layers become `data-part` attributes (animation targets).
- **Motion** - `meta.json -> animation`, a renderer-agnostic keyframe spec (`schema/motion.schema.json`): tracks of `scale | rotate | translateX | translateY | opacity | draw` with times, values and per-segment easing. Compiled today to CSS-animated SVG; the same spec will drive Lottie/dotLottie and GIF export.

## Build output (`packages/build/dist`, CDN layout)

```
manifest.json
icons/svg/<style>/<name>.svg              icons/svg/<style>/<size>/<name>.svg
icons/png/<style>/<size>/<name>@{1,2,3}x.png
icons/sprite/<style>.svg                  icons/animated/<name>.svg
illustrations/svg/<type>/<name>.svg       illustrations/png/<type>/<name>@{1,2,3}x.png
illustrations/animated/<type>/<name>.svg  illustrations/templates.json
preview.html
```

## Re-exporting from Figma

The container can't reach the Figma REST API without a personal token, so exports go through the Figma MCP server: run `node.exportAsync({ format: 'SVG_STRING', svgIdAttribute: true })` for every variant in the Icons board (`12:2`) and Illustrations board (`8:5`), save to `packages/assets/figma-export/{icons,illustrations}.json`, then `pnpm assets:import && pnpm build`. Hand edits to `meta.json` (tags, notes) survive a re-import.

## Not done yet

- Lottie / dotLottie / GIF export (spec is ready; renderer next).
- Motion for mail, chat, folder and all illustrations is approximated from the brief (`"source": "approximated"`), pending a Figma keyframe export.
- React package emits extensionless ESM imports - fine for bundlers; add `.js` extensions or a bundler (tsup) before publishing to npm.
