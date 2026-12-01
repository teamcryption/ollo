# tools/backend — D1/R2 importer

`sync.mjs` copies the built static data (`apps/web/public/data`) into the Cloudflare backend described
in `docs/backend/ARCHITECTURE.md`: D1 `ollo-db` (icons, categories, motion, illustrations,
hairline_figures, meta) and R2 `ollo-assets` (`v/<version>/*.json` snapshots + `current.json`).
Node >= 20, no dependencies; wrangler is run through `npx` (or `apps/api/node_modules/wrangler` when
installed, or `$WRANGLER`), always with cwd `apps/api` so `wrangler.jsonc` is used.

## After each icon batch
```
pnpm --filter @library/web data     # rebuild apps/web/public/data
pnpm backend:sync --remote          # upsert changed rows, upload snapshots, flip the version
```
Only rows whose content changed are sent (a batch is a few hundred icons, so seconds, not minutes).

## Flags
| Flag | Effect |
|---|---|
| `--local` (default) / `--remote` | wrangler local state (`apps/api/.wrangler`) or the real D1/R2 |
| `--full` | resend every row and every snapshot (ignore the hash state) |
| `--dry-run` | write SQL + snapshots to `tools/backend/.out/` only, execute nothing |
| `--skip-d1` / `--skip-r2` | leave one side alone |

## What it does
1. Loads `index.json`, `icons/o*.json` + `f*.json`, `motion.json`, `illustrations.json`, `hairline.json`, `.source`.
2. Builds one row per icon/category/motion/illustration/figure + the meta keys. Each row's SQL is hashed;
   hashes live in `.out/state-<local|remote>.json`. A table whose DB row count is lower than the state
   expects (e.g. a reset DB) is resent in full.
3. Writes `.out/d1-NNN-<data|prune|version>.sql`: multi-row `INSERT OR REPLACE`, every statement < 90 KB,
   files <= 45 MB, no `BEGIN/COMMIT`. Prune = keep-list table `_keep` + `DELETE ... NOT IN (SELECT n FROM _keep)`,
   each DELETE guarded by the keep-list count, then `DROP TABLE _keep`.
4. Executes the data and prune files (`wrangler d1 execute ollo-db --file ... -y`), retrying transient errors.
   State is saved after each file, so a failed run resumes where it stopped.
5. Uploads `v/<version>/index.json`, `motion.json`, `illustrations.json` (skipped when unchanged), then `current.json`.
6. Writes `meta.version` + `meta.updated_at` last.

`version` = `<latest batch>-<7-char sha from .source>`; if the same commit is re-imported with different
content, a `.<content hash>` suffix is added so cached URLs never mix data.

## First local test
```
cd apps/api && npx wrangler d1 migrations apply ollo-db --local && cd ../..
node tools/backend/sync.mjs --local
cd apps/api && npx wrangler d1 execute ollo-db --local --command "SELECT count(*) FROM icons"
```

## Sizes (273-c73e3a8: 78,467 icons, 2,359 illustrations/figures)
Full import: 180 MB SQL in 4 data files + 2.2 MB prune file; snapshots 11.3 MB (index 10.1 MB).
Local full run ~2 min. Remote full import: plan for ~10–20 min (4 × 45 MB D1 imports; the DB is busy
while each imports). An incremental batch sync is a few hundred rows (< 2 MB SQL).
