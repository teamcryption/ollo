#!/usr/bin/env node
// `pnpm assets:publish`: puts the icons and illustrations in this checkout on the live site.
//   1. fetch the sync state from R2 (what was already sent, shared by every PC and GitHub Actions)
//   2. rebuild the data (apps/web/scripts/build-data.mjs)
//   3. sync only what changed to D1 ollo-db and R2 ollo-assets (sync.mjs --remote)
//   4. save the sync state back to R2, even if step 3 stopped half way
//   5. pre-render the Pro previews (warm-previews.mjs)
// Needs Cloudflare access: `npx wrangler login` on a PC, or CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const api = path.join(root, 'apps/api');
const stateFile = path.join(root, 'tools/backend/.out/state-remote.json');
const stateKey = 'ollo-assets/_sync/state-remote.json';
const wranglerJs = path.join(api, 'node_modules/wrangler/bin/wrangler.js');

function run(cmd, args, opts = {}) {
  console.log(`\n> ${[cmd, ...args].join(' ')}`);
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit', shell: cmd === 'pnpm', ...opts });
  return r.status === 0;
}
const wrangler = (args, quiet = false) =>
  spawnSync(process.execPath, [wranglerJs, ...args], { cwd: api, stdio: quiet ? 'pipe' : 'inherit', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } }).status === 0;

fs.mkdirSync(path.dirname(stateFile), { recursive: true });
console.log('Fetching sync state from R2 ...');
if (!wrangler(['r2', 'object', 'get', stateKey, '--file', stateFile, '--remote'], true)) {
  fs.rmSync(stateFile, { force: true }); // a failed download leaves an empty file
  console.log('No shared state yet: this run compares against the database and sends what differs.');
}

if (!run('pnpm', ['--filter', '@library/web', 'data'])) process.exit(1);
const synced = run(process.execPath, ['tools/backend/sync.mjs', '--remote']);

if (fs.existsSync(stateFile)) {
  console.log('\nSaving sync state to R2 ...');
  if (!wrangler(['r2', 'object', 'put', stateKey, '--file', stateFile, '--content-type', 'application/json', '--remote'], true)) {
    console.warn('Could not save the sync state; the next publish will compare against the database again.');
  }
}
if (!synced) process.exit(1);

if (!run(process.execPath, ['tools/backend/warm-previews.mjs'])) process.exit(1);
console.log('\nPublished. New items show on the site within about a minute.');
