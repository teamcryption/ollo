// Static build for Cloudflare (Worker `ollo-web`, see ../wrangler.jsonc).
// The site loads every icon, illustration and figure from the ollo API, so public/data (the local
// static copy written by build-data.mjs) is left out of the upload.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(web, 'out');
fs.rmSync(out, { recursive: true, force: true });

// In export mode distDir is where the static site lands; using out/ also keeps the dev server's .next intact.
// webpack, not Turbopack: its chunk names are content hashes, so the year-long immutable cache on
// /_next/static (worker/index.ts) is safe. Turbopack reused a name for changed code and browsers kept the old file.
const r = spawnSync('next', ['build', '--webpack'], {
  cwd: web,
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, NEXT_OUTPUT: 'export', NEXT_DIST_DIR: 'out' },
});
if (r.status !== 0) process.exit(r.status ?? 1);

fs.rmSync(path.join(out, 'data'), { recursive: true, force: true });

const files = fs.readdirSync(out, { recursive: true }).filter((f) => fs.statSync(path.join(out, f)).isFile());
const mb = files.reduce((t, f) => t + fs.statSync(path.join(out, f)).size, 0) / 1048576;
console.log(`out/: ${files.length} files, ${mb.toFixed(1)} MB (no static data)`);
