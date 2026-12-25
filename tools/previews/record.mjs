// Records the moving previews of live illustrations (page.ts) into tools/previews/.out/<style>/<name>.mp4.
//   node tools/previews/record.mjs [--names a,b] [--styles stroke,fill,duotone] [--limit n] [--workers 3]
// Skips files it already has for the same figure code; upload.mjs sends them to R2.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const out = path.join(here, '.out');
const arg = (k, d) => {
  const i = process.argv.indexOf(`--${k}`);
  return i < 0 ? d : process.argv[i + 1];
};
const styles = arg('styles', 'stroke,fill,duotone').split(',');
const workers = Number(arg('workers', 3));
const { build } = createRequire(createRequire(path.join(root, 'apps/web/package.json')).resolve('wrangler/package.json'))('esbuild');

const data = JSON.parse(fs.readFileSync(path.join(root, 'apps/web/public/data/hairline.json'), 'utf8'));
const names = arg('names') ? arg('names').split(',') : Object.keys(data.figures).sort();
// what a file was made from: a changed figure, kernel or recorder is recorded again
const recorder = fs.readFileSync(path.join(here, 'page.ts'), 'utf8');
const hashOf = (n) => createHash('sha1').update(recorder).update(data.kernel).update(data.figures[n].code).digest('hex').slice(0, 12);
const seenFile = path.join(out, 'seen.json');
const seen = fs.existsSync(seenFile) ? JSON.parse(fs.readFileSync(seenFile, 'utf8')) : {};
for (const s of styles) fs.mkdirSync(path.join(out, s), { recursive: true });
const jobs = names.flatMap((name) => styles.map((style) => ({ name, style }))).filter((j) => seen[`${j.style}/${j.name}`] !== hashOf(j.name)).slice(0, Number(arg('limit', Infinity)));
console.log(`${jobs.length} to record`);

const js = (await build({ entryPoints: [path.join(here, 'page.ts')], bundle: true, write: false, format: 'iife', platform: 'browser', target: 'chrome130', logLevel: 'error', tsconfig: path.join(root, 'apps/web/tsconfig.json') })).outputFiles[0].text;
const t0 = Date.now();
let next = 0, done = 0, bytes = 0;
const failed = [];
const queue = [...jobs];
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const json = (v) => (res.setHeader('Content-Type', 'application/json'), res.end(JSON.stringify(v)));
  if (u.pathname === '/') return res.setHeader('Content-Type', 'text/html'), res.end(`<!doctype html><script>window.__OLLO__={api:location.origin}</script><script src="/page.js"></script><script>work()</script>`);
  if (u.pathname === '/page.js') return res.setHeader('Content-Type', 'text/javascript'), res.end(js);
  if (u.pathname === '/v1/hairline/kernel') return res.end(data.kernel);
  if (u.pathname === '/v1/hairline/figures') return json(Object.fromEntries(u.searchParams.get('names').split(',').map((n) => [n, data.figures[n]?.code])));
  if (u.pathname === '/job') return json(queue[next++] ?? null);
  const body = [];
  for await (const c of req) body.push(c);
  const name = u.searchParams.get('name'), style = u.searchParams.get('style');
  if (u.pathname === '/done') {
    const buf = Buffer.concat(body);
    fs.writeFileSync(path.join(out, style, `${name}.mp4`), buf);
    seen[`${style}/${name}`] = hashOf(name);
    bytes += buf.length;
  } else if (u.pathname === '/failed') failed.push(`${style}/${name}: ${Buffer.concat(body)}`);
  else return (res.statusCode = 404), res.end();
  res.end();
  if (++done % 100 === 0 || done === jobs.length) {
    fs.writeFileSync(seenFile, JSON.stringify(seen));
    const s = (Date.now() - t0) / 1000;
    console.log(`${done}/${jobs.length}  ${(s / done).toFixed(2)} s each  ${Math.round(bytes / done / 1024)} KB each  ${Math.round(((jobs.length - done) * s) / done / 60)} min left  ${failed.length} failed`);
  }
  if (done === jobs.length) finish();
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://localhost:${server.address().port}/`;
// one Chrome per worker, so each has its own processor core
const profiles = Array.from({ length: Math.min(workers, jobs.length) }, () => fs.mkdtempSync(path.join(os.tmpdir(), 'ollo-previews-')));
const chromes = profiles.map((dir) =>
  spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--user-data-dir=${dir}`, '--no-first-run', '--disable-background-timer-throttling', '--window-size=800,600', '--remote-debugging-port=0', url], { stdio: 'ignore' }),
);
function finish() {
  if (failed.length) console.log(failed.slice(0, 20).join('\n'));
  for (const c of chromes) c.kill();
  setTimeout(() => {
    for (const d of profiles) fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    process.exit(failed.length ? 1 : 0);
  }, 800);
}
if (!jobs.length) finish();
