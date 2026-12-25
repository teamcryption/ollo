// Uploads the recorded previews (tools/previews/record.mjs) to R2 as previews/<style>/<name>.mp4.
//   node tools/previews/upload.mjs [--all]   (default: only files not uploaded before, by size and time)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '.out');
const DONE = path.join(OUT, 'uploaded.json');
const done = !process.argv.includes('--all') && fs.existsSync(DONE) ? JSON.parse(fs.readFileSync(DONE, 'utf8')) : {};
const list = [];
for (const style of ['stroke', 'fill', 'duotone']) {
  const dir = path.join(OUT, style);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.mp4')) continue;
    const file = path.join(dir, f), s = fs.statSync(file), mark = `${s.size}-${Math.round(s.mtimeMs)}`;
    if (done[`${style}/${f}`] !== mark) list.push({ key: `previews/${style}/${f}`, file, mark });
  }
}
console.log(`${list.length} to upload`);
// Small groups, each tried again after a pause: storage answers a few of thousands of uploads with a 500.
const GROUP = 250;
for (let i = 0, tries = 0; i < list.length; ) {
  const part = list.slice(i, i + GROUP), json = path.join(OUT, 'put.json');
  fs.writeFileSync(json, JSON.stringify(part.map(({ key, file }) => ({ key, file }))));
  const r = spawnSync(
    `npx wrangler r2 bulk put ollo-assets --filename "${json}" --content-type video/mp4 --cache-control "public, max-age=2592000" --remote --concurrency 20`,
    { cwd: path.join(HERE, '../../apps/api'), shell: true, encoding: 'utf8', env: { ...process.env, CI: '1' } },
  );
  if (r.status !== 0) {
    const why = /(APIError|ERROR)[^\n]*/.exec(r.stdout + r.stderr)?.[0] ?? '';
    if (++tries > 6) {
      console.error((r.stdout + r.stderr).slice(-1500));
      process.exit(1);
    }
    console.log(`  again in ${tries * 10} s: ${why.slice(0, 160)}`);
    await new Promise((go) => setTimeout(go, tries * 10_000));
    continue;
  }
  tries = 0;
  for (const p of part) done[p.key.slice('previews/'.length)] = p.mark;
  fs.writeFileSync(DONE, JSON.stringify(done));
  console.log(`${Math.min((i += GROUP), list.length)}/${list.length}`);
}
