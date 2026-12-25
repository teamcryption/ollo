# Adding icons and illustrations to ollo

The website never reads files from this repo at runtime. It reads **D1 `ollo-db`** (names, tags,
SVGs, templates) and **R2 `ollo-assets`** (JSON snapshots). Publishing = put the source files in the
right folder, then run one command that rebuilds the data and syncs only what changed.

```
pnpm assets:publish        # = rebuild data  +  sync to D1/R2  +  pre-render Pro previews
```

Or without any Cloudflare access: open a pull request with the new files. When it is merged into
`main`, GitHub publishes it automatically (section 7).

New items show on the live site within about a minute (pages cache for 60 s). No deploy is needed
for new assets; deploy only when code changes (see the end of this file).

## 1. Icons

One folder per icon in `packages/assets/icons/<name>/`:

| File | What |
|---|---|
| `light.svg`, `regular.svg`, `bold.svg` | 24 × 24, stroke 0.75 / 1 / 1.5 px, colour `#171729` (becomes `currentColor`) |
| `duotone.svg` | 1 px outline + main shape in the same colour at 25 % opacity |
| `fill.svg` | solid, inner details as ~1.3 px knocked-out gaps |
| `meta.json` | `name`, `title`, `category` (an id from `packages/forge/taxonomy.json`), `tags`, `styles`, optional `animation` |

Most icons are drawn by the forge generator in batches; follow `docs/cloud-batch-runbook.md`
(spec → `generate.mjs` → contact-sheet review → commit). The batch number in the commit subject
(`Icons batch N: ...`) becomes the icon's release batch, which the Pro plan date is checked against.

## 2. Illustrations

**Live (Hairline) figures**, the main set: one `packages/hairline-figures/<name>.js` per figure, listed in
`packages/hairline-figures/figures.json` with `c` (category), `t` (title) and `g` (tags). Then:

```
cd packages/hairline-figures && node export.mjs     # renders dist/<name>.svg + dist/hairline.json
```

Only the Stroke type is drawn; Fill and Duotone are derived from it automatically.

**Static scenes**: `packages/assets/illustrations/<name>/{stroke,fill,duotone}.svg` + `meta.json`
(isometric, 260 × 260, colours as tokens `{{primary}}`, `{{secondary}}`, `{{background}}`, `{{ink}}`).

## 3. What is Free and what is Pro

| | Free account | Pro | Lifetime |
|---|---|---|---|
| Icons, Light + Regular + Bold | every icon | every icon | every icon |
| Icons, Fill / Duotone | preview only | batches released up to the plan's date | everything |
| Animated icons in the free set | every format | every format | every format |
| Other animated icons | plays, no export | yes | yes |
| Illustrations marked Free, every type | yes | yes | yes |
| Other illustrations | picture and preview video | yes | yes |

Free assets need no account; buying a plan does.

The rules are in **`packages/assets/access.json`**:

```json
"illustrations": { "freeFirst": 0, "include": ["some-name"], "exclude": ["other-name"] }
```

- `freeFirst`: the first N illustrations (in the library's order, A to Z) are Free. Kept at 0: with a number,
  every new batch would push some Free ones to Pro. The 240 Free ones are named in `include`, spread over 143 categories.
- `include` / `exclude`: force a name Free or Pro. Run `pnpm assets:publish` after editing.

- The free animated icons are listed in `apps/web/lib/free-animated.ts`. This lock is in the site's buttons only:
  the motion data itself is public, because the icons play for everyone.

**Preview videos.** A Pro illustration moves for a free visitor as a recorded video. After adding illustrations run
`node tools/previews/record.mjs --workers 3` (only new or changed ones are recorded) and
`node tools/previews/upload.mjs`. Without a video the tile keeps its still picture.

The icon rule (Light + Regular + Bold free) is enforced by the server in `apps/api/src/access.ts`.
Locked assets never leave the server as vectors: visitors without access get a low-resolution
picture (`data-ollo-preview`), so nothing Pro can be copied from the page or the network tab.

## 4. Giving someone a plan

Checkout is closed (Pro / Lifetime buttons collect a waitlist). Plans are set only on the server:

```
pnpm plan waitlist                                   # who asked for Pro / Lifetime
pnpm plan set someone@example.com pro 2027-12-06     # Pro: batches released up to that date
pnpm plan set someone@example.com lifetime           # everything, forever
pnpm plan set someone@example.com free
pnpm plan show someone@example.com
```

The person must have signed up first. Their plan applies on their next page load.

## 5. One-time setup on a new machine

```
pnpm install
cd apps/api && npx wrangler login        # the Cloudflare account that owns ollo-db / ollo-assets
```

## 6. Deploying code (not needed for new assets)

```
cd apps/api && npx wrangler d1 migrations apply ollo-db --remote && npx wrangler deploy   # public API (Figma plugin)
pnpm --filter @library/web deploy                                                        # website + /api/v1 + accounts
```

## 7. Publishing from GitHub (no Cloudflare login needed)

`.github/workflows/publish-assets.yml` runs `pnpm assets:publish` whenever a merge into `main` changes
`packages/assets`, `packages/hairline-figures` or the data scripts. It can also be started by hand:
Actions → **Publish assets** → **Run workflow**. Contributors only need GitHub access; the owner decides
what goes live by merging.

What each publish already sent is kept in R2 (`ollo-assets/_sync/state-remote.json`), shared by GitHub and
every PC, so a run writes only what changed. The very first run has no state yet and re-sends everything
once (several minutes).

**One-time setup (repository owner):**

1. Cloudflare dashboard → **My Profile → API Tokens → Create Token → Custom token**.
2. Permissions: **Account · D1 · Edit** and **Account · Workers R2 Storage · Edit**. Nothing else.
3. Account resources: **Include** only the account that owns `ollo-db` / `ollo-assets`. Create the token and copy it.
4. Copy the **Account ID** (Workers & Pages overview, right-hand side).
5. GitHub → `teamcryption/ollo` → **Settings → Secrets and variables → Actions → New repository secret**:
   - `CLOUDFLARE_API_TOKEN` = the token
   - `CLOUDFLARE_ACCOUNT_ID` = the account ID
6. Actions → **Publish assets** → **Run workflow** once to check it (the first run is the slow one).

The token can write any D1 database and R2 bucket in that account. Keep it only in GitHub Secrets, and
revoke it in Cloudflare if it ever leaks.

## Checks before publishing

- `pnpm assets:validate` (icon files and meta).
- `node tools/backend/sync.mjs --dry-run` writes the SQL to `tools/backend/.out/` without sending it.
- After publishing, open `/icons/<new-name>` on the site: it should show the icon, and a wrong name gives a 404.
