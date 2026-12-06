#!/usr/bin/env node
// Renders every locked illustration preview once, so no visitor waits for one to be drawn.
// Previews are stored in R2 under previews/ill/<name>.<type>.<content hash>.svg, so this only
// does real work for new or changed illustrations. Runs at the end of `pnpm assets:publish`.
//
//   node tools/backend/warm-previews.mjs [api origin]     (default: the public ollo-api)
const API = (process.argv[2] ?? 'https://ollo-api.resentric.workers.dev').replace(/\/+$/, '');
const BATCH = 12;
const PARALLEL = 4;

const list = await (await fetch(`${API}/v1/illustrations`)).json();
const names = list.map((i) => i.n);
const batches = [];
for (let i = 0; i < names.length; i += BATCH) batches.push(names.slice(i, i + BATCH));
console.log(`Warming previews for ${names.length} illustrations in ${batches.length} requests ...`);

const t0 = Date.now();
let done = 0;
let failed = 0;
const stamp = Date.now(); // skips the edge cache so the worker really checks R2
async function worker() {
  for (let b; (b = batches.shift()); ) {
    for (let attempt = 1; ; attempt++) {
      const res = await fetch(`${API}/v1/illustrations/templates?names=${b.join(',')}&warm=${stamp}`).catch(() => null);
      if (res?.ok) {
        await res.arrayBuffer();
        break;
      }
      if (attempt === 3) {
        failed++;
        console.warn(`failed: ${b.join(',')} (${res?.status ?? 'network'})`);
        break;
      }
    }
    if (++done % 20 === 0) console.log(`  ${done} requests, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
}
await Promise.all(Array.from({ length: PARALLEL }, worker));
console.log(`Done in ${((Date.now() - t0) / 1000).toFixed(0)} s${failed ? `, ${failed} batch(es) failed: run again` : ''}.`);
if (failed) process.exit(1);
