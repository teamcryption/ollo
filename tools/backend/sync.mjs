#!/usr/bin/env node
// Syncs the built static data (apps/web/public/data) into the Cloudflare backend:
//   D1 `ollo-db`  — icons, categories, motion, illustrations, hairline_figures, meta
//   R2 `ollo-assets` — v/<version>/{index,motion,illustrations}.json, then current.json
// Contract: docs/backend/ARCHITECTURE.md. No dependencies beyond Node >= 20 and wrangler (via npx).
//
//   node tools/backend/sync.mjs [--local | --remote] [--full] [--dry-run] [--skip-d1] [--skip-r2]
//
// Incremental by default: every row's SQL is hashed and the hashes are kept in
// tools/backend/.out/state-<local|remote>.json; only changed rows are written. --full re-sends all.
// SQL is plain INSERT OR REPLACE (no BEGIN/COMMIT — D1 import rejects them), each statement < 90 KB,
// each file <= ~45 MB. Order: D1 rows -> D1 prune -> R2 snapshots -> current.json -> meta.version.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../..');
const DATA = path.join(ROOT, 'apps/web/public/data');
const API = path.join(ROOT, 'apps/api');
const OUT = path.join(here, '.out');
const DB = 'ollo-db';
const BUCKET = 'ollo-assets';

const STMT_MAX = 90_000; // bytes per statement (D1 limit is 100 KB)
const FILE_MAX = 45 * 1048576; // bytes per .sql file

// ---------- flags ----------
const argv = new Set(process.argv.slice(2));
for (const a of argv) {
  if (!['--local', '--remote', '--full', '--dry-run', '--skip-d1', '--skip-r2', '--help', '-h'].includes(a)) {
    console.error(`Unknown flag ${a}`);
    process.exit(2);
  }
}
if (argv.has('--help') || argv.has('-h')) {
  console.log('node tools/backend/sync.mjs [--local|--remote] [--full] [--dry-run] [--skip-d1] [--skip-r2]');
  process.exit(0);
}
if (argv.has('--local') && argv.has('--remote')) {
  console.error('Pick one of --local / --remote');
  process.exit(2);
}
const TARGET = argv.has('--remote') ? 'remote' : 'local';
const FULL = argv.has('--full');
const DRY = argv.has('--dry-run');
const SKIP_D1 = argv.has('--skip-d1');
const SKIP_R2 = argv.has('--skip-r2');
const STATE_FILE = path.join(OUT, `state-${TARGET}.json`);

const t0 = Date.now();
const secs = (ms) => `${(ms / 1000).toFixed(1)}s`;
const mb = (b) => `${(b / 1048576).toFixed(1)} MB`;
const fmt = (n) => n.toLocaleString('en-US');
const log = (...a) => console.log(`[${secs(Date.now() - t0).padStart(7)}]`, ...a);

// ---------- input ----------
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
for (const f of ['index.json', 'motion.json', 'illustrations.json', 'hairline.json', '.source']) {
  if (!fs.existsSync(path.join(DATA, f))) {
    console.error(`Missing ${path.join(DATA, f)} — run: pnpm --filter @library/web data`);
    process.exit(1);
  }
}
log(`Loading ${path.relative(ROOT, DATA)} ...`);
const index = readJson('index.json');
const motion = readJson('motion.json');
const illustrations = readJson('illustrations.json');
// Free vs Pro illustrations: packages/assets/access.json (docs/UPLOAD.md)
const ACCESS = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/assets/access.json'), 'utf8')).illustrations;
const freeInclude = new Set(ACCESS.include ?? []);
const freeExclude = new Set(ACCESS.exclude ?? []);
for (const n of [...freeInclude, ...freeExclude])
  if (!illustrations.some((i) => i.n === n)) console.warn(`access.json: no illustration named "${n}"`);
const isFree = (n, ord) => !freeExclude.has(n) && (ord < (ACCESS.freeFirst ?? 0) || freeInclude.has(n));
const hairline = readJson('hairline.json');
// a Windows checkout has CRLF files: send the same bytes from every PC
const lf = (s) => s.replace(/\r\n/g, '\n');
hairline.kernel = lf(hairline.kernel);
for (const f of Object.values(hairline.figures)) f.code = lf(f.code);
const source = fs.readFileSync(path.join(DATA, '.source'), 'utf8').trim();
const sha = (source.split('@').pop() || '').trim();
if (!/^[0-9a-f]{7,40}$/i.test(sha)) throw new Error(`.source has no commit sha: ${source}`);

const outline = {};
const fill = {};
for (let k = 0; k < index.chunks; k++) {
  Object.assign(outline, readJson(`icons/o${k}.json`));
  Object.assign(fill, readJson(`icons/f${k}.json`));
}
log(`Loaded ${fmt(index.icons.length)} icons (${index.chunks} chunks), ${fmt(motion.length)} motion, ${fmt(illustrations.length)} illustrations, ${fmt(Object.keys(hairline.figures).length)} figures`);

// ---------- rows ----------
const ROW_MAX = 90_000; // bytes in one statement; D1 stops at 100 KB
const PIECE = 40_000; // characters per append
const q = (v) => {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Error(`Non-finite number ${v}`);
    return String(v);
  }
  const s = String(v);
  if (s.includes('\0')) throw new Error('NUL byte in value');
  return `'${s.replace(/'/g, "''")}'`;
};
const json = (v) => (v === undefined || v === null ? null : JSON.stringify(v));

/** table -> { cols, key, rows: [{ key, tuple, big? }] } */
const tables = {};
function table(name, cols, key) {
  tables[name] = { name, cols, key, rows: [] };
}
function row(name, values) {
  const t = tables[name];
  const tuple = `(${t.cols.map((c) => q(values[c])).join(',')})`;
  const r = { key: String(values[t.key]), tuple };
  if (Buffer.byteLength(tuple) > ROW_MAX) r.big = splitRow(t, values);
  t.rows.push(r);
}
/** A row too large for one D1 statement: the row with its long texts empty, then UPDATEs that append them piece by piece. */
function splitRow(t, values) {
  const long = t.cols.filter((c) => typeof values[c] === 'string' && values[c].length > 2_000);
  const tuple = `(${t.cols.map((c) => q(long.includes(c) ? '' : values[c])).join(',')})`;
  const appends = [];
  for (const c of long) {
    for (let i = 0; i < values[c].length; ) {
      let end = Math.min(i + PIECE, values[c].length);
      if (/[\uD800-\uDBFF]/.test(values[c][end - 1]) && end < values[c].length) end--; // keep surrogate pairs whole
      appends.push(`UPDATE ${t.name} SET ${c} = ${c} || ${q(values[c].slice(i, end))} WHERE ${t.key} = ${q(values[t.key])};`);
      i = end;
    }
  }
  return { tuple, appends };
}

table('categories', ['id', 'ord', 'title', 'count'], 'id');
index.categories.forEach((c, ord) => row('categories', { id: c.id, ord, title: c.title, count: c.count }));

table('motion', ['id', 'spec'], 'id');
motion.forEach((spec, id) => row('motion', { id, spec: JSON.stringify(spec) }));

table('icons', ['n', 'ord', 't', 'c', 'g', 'm', 'b', 'mi', 'o', 'f'], 'n');
let missing = 0;
index.icons.forEach((i, ord) => {
  if (!(i.n in outline) || !(i.n in fill)) missing++;
  row('icons', { n: i.n, ord, t: i.t, c: i.c, g: i.g ?? '', m: i.m, b: i.b, mi: i.mi, o: json(outline[i.n]), f: json(fill[i.n]) });
});
if (missing) throw new Error(`${missing} icons have no outline/fill chunk entry`);

table('illustrations', ['n', 'ord', 't', 'c', 'g', 'live', 'a', 'motion', 'stroke', 'fill', 'duotone', 'free'], 'n');
illustrations.forEach((it, ord) =>
  row('illustrations', {
    n: it.n, ord, t: it.t, c: it.c, g: it.g ?? '', live: it.live, a: it.a,
    motion: json(it.motion), stroke: it.types?.stroke, fill: it.types?.fill, duotone: it.types?.duotone,
    free: isFree(it.n, ord) ? 1 : 0,
  }),
);

table('hairline_figures', ['n', 'code'], 'n');
for (const [n, f] of Object.entries(hairline.figures)) row('hairline_figures', { n, code: f.code });

const latestCount = index.icons.filter((i) => i.b === index.latest).length;
const counts = { icons: index.icons.length, illustrations: illustrations.length, figures: Object.keys(hairline.figures).length, latestCount };
table('meta', ['key', 'value'], 'key');
const metaValues = {
  total: index.total,
  latest: index.latest,
  batchDate: index.batchDate,
  attrs: index.attrs,
  styles: index.styles,
  tokens: index.tokens,
  hairline_kernel: hairline.kernel,
  counts,
};
for (const [key, v] of Object.entries(metaValues)) row('meta', { key, value: JSON.stringify(v) });

// ---------- R2 snapshots ----------
const { chunks: _chunks, ...indexRest } = index;
const snapIndex = { ...indexRest, icons: index.icons.map(({ k: _k, ...rest }) => rest) };
const snapIll = illustrations.map(({ types: _t, ...rest }) => rest); // {n,t,c,g,motion,live?,a?}
const hash = (s) => crypto.createHash('sha1').update(s).digest('base64url').slice(0, 16);

// ---------- state + version ----------
const emptyState = () => ({ version: null, digest: null, tables: {}, r2: {} });
let state = emptyState();
if (fs.existsSync(STATE_FILE)) {
  try { state = { ...emptyState(), ...JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) }; } catch { state = emptyState(); }
}
const rowHashes = {};
const digestH = crypto.createHash('sha1');
for (const t of Object.values(tables)) {
  const h = (rowHashes[t.name] = {});
  for (const r of t.rows) {
    if (r.key in h) throw new Error(`Duplicate key ${t.name}.${r.key}`);
    h[r.key] = hash(r.tuple);
    digestH.update(`${t.name}\0${r.key}\0${h[r.key]}\n`);
  }
}
const snapJson = { index: JSON.stringify(snapIndex), motion: JSON.stringify(motion), illustrations: JSON.stringify(snapIll) };
for (const [k, v] of Object.entries(snapJson)) digestH.update(`r2\0${k}\0${hash(v)}\n`);
const digest = digestH.digest('hex').slice(0, 12);
// version = <latest batch>-<short sha>. If the same commit is re-imported with different content
// (e.g. a rebuild from a dirty tree), add a content suffix so cached URLs never mix data.
let version = `${index.latest}-${sha.slice(0, 7)}`;
const prevBase = state.version?.split('.')[0];
if (prevBase === version && state.digest && state.digest !== digest) version = `${version}.${digest.slice(0, 6)}`;
else if (prevBase === version && state.digest === digest) version = state.version;
snapIndex.version = version;
snapIndex.latestCount = latestCount;
snapJson.index = JSON.stringify(snapIndex);
log(`Version ${version} (content ${digest})`);

// ---------- wrangler ----------
function wranglerCmd() {
  if (process.env.WRANGLER) return { cmd: process.env.WRANGLER, pre: [], node: false };
  for (const dir of [API, ROOT]) {
    const js = path.join(dir, 'node_modules/wrangler/bin/wrangler.js');
    if (fs.existsSync(js)) return { cmd: process.execPath, pre: [js], node: true };
  }
  return { cmd: 'npx', pre: ['--yes', 'wrangler@4'], node: false };
}
const W = wranglerCmd();
const quoteArg = (a) => (/^[\w@%+=:,./\\-]+$/.test(a) ? a : `"${a.replace(/"/g, '\\"')}"`);
/** Runs wrangler with cwd apps/api; resolves { code, out }. */
function wrangler(args) {
  const all = [...W.pre, ...args];
  const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: process.env.CI ?? '1' };
  // Git Bash may not export ComSpec; npx/npm need it on Windows.
  if (process.platform === 'win32' && !(env.ComSpec && fs.existsSync(env.ComSpec))) {
    env.ComSpec = path.join(env.SystemRoot || env.SYSTEMROOT || 'C:\\Windows', 'System32', 'cmd.exe');
  }
  return new Promise((resolve) => {
    const child = W.node
      ? spawn(W.cmd, all, { cwd: API, env })
      : spawn([W.cmd, ...all].map(quoteArg).join(' '), { cwd: API, env, shell: true });
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (out += d));
    child.on('error', (e) => resolve({ code: -1, out: out + String(e) }));
    child.on('close', (code) => resolve({ code, out }));
  });
}
const TRANSIENT = /timeout|timed out|ETIMEDOUT|ECONNRESET|EAI_AGAIN|ENOTFOUND|socket hang up|fetch failed|5\d\d|rate limit|Too Many|SQLITE_BUSY|database is locked|internal error|temporarily|try again/i;
async function run(args, what, tries = 4) {
  for (let attempt = 1; ; attempt++) {
    const s = Date.now();
    const r = await wrangler(args);
    if (r.code === 0) return { ...r, ms: Date.now() - s };
    const tail = r.out.trim().split('\n').slice(-15).join('\n');
    if (attempt >= tries || !TRANSIENT.test(r.out)) {
      throw new Error(`${what} failed (exit ${r.code}):\n${tail}`);
    }
    const wait = 2000 * 2 ** (attempt - 1);
    log(`  ${what}: transient failure (attempt ${attempt}/${tries}), retrying in ${secs(wait)}\n${tail.split('\n').slice(-3).join('\n')}`);
    await new Promise((res) => setTimeout(res, wait));
  }
}
const loc = TARGET === 'remote' ? '--remote' : '--local';
const d1File = (f) => run(['d1', 'execute', DB, '--file', f, loc, '-y'], `d1 ${path.basename(f)}`);
async function d1Query(sql) {
  const r = await run(['d1', 'execute', DB, '--command', sql, loc, '--json', '-y'], 'd1 query');
  const i = r.out.indexOf('[');
  return JSON.parse(r.out.slice(i, r.out.lastIndexOf(']') + 1))[0].results;
}
const r2Put = (key, file) =>
  run(['r2', 'object', 'put', `${BUCKET}/${key}`, '--file', file, '--content-type', 'application/json', loc], `r2 ${key}`);

// ---------- seed ----------
// No state on this PC or in R2: a full resend is ~170k row writes, past D1's daily free limit. Ask the
// database what it holds (counts and text lengths) and keep every part that already matches.
if (!SKIP_D1 && !FULL && !Object.keys(state.tables).length) {
  log(`No sync state: comparing with ${DB} (${TARGET}) ...`);
  const len = (v) => (v === null || v === undefined ? 0 : [...String(v)].length);
  const seed = (name, match) => {
    const st = (state.tables[name] = {});
    for (const r of tables[name].rows) if (match(r.key)) st[r.key] = rowHashes[name][r.key];
    log(`  ${name}: ${fmt(Object.keys(st).length)} of ${fmt(tables[name].rows.length)} already there`);
  };
  const dbMotion = Object.fromEntries((await d1Query('SELECT id, length(spec) l FROM motion')).map((r) => [r.id, r.l]));
  seed('motion', (k) => dbMotion[k] === len(JSON.stringify(motion[k])));
  const sig = (xs) => xs.join('|');
  const group = {};
  index.icons.forEach((i, ord) => {
    const g = (group[i.b ?? 'null'] ??= [0, 0, 0, 0, 0, 0, 0]);
    g[0]++; g[1] += ord; g[2] += len(i.t) + len(i.c) + len(i.g ?? ''); g[3] += len(i.m); g[4] += i.mi ?? 0; g[5] += len(json(outline[i.n])); g[6] += len(json(fill[i.n]));
  });
  const dbIcons = Object.fromEntries((await d1Query('SELECT b, count(*) n, sum(ord) o1, sum(length(t)+length(c)+length(g)) tx, sum(coalesce(length(m),0)) m, coalesce(sum(mi),0) mi, sum(coalesce(length(o),0)) o, sum(coalesce(length(f),0)) f FROM icons GROUP BY b')).map((r) => [r.b, sig([r.n, r.o1, r.tx, r.m, r.mi, r.o, r.f])]));
  const batchOf = new Map(index.icons.map((i) => [i.n, i.b]));
  const same = new Set(Object.keys(group).filter((b) => dbIcons[b] === sig(group[b])));
  seed('icons', (k) => same.has(String(batchOf.get(k) ?? 'null')));
  const dbIll = Object.fromEntries((await d1Query('SELECT n, ord, free, length(t)+length(c)+length(g) tx, coalesce(live,0) live, coalesce(a,0) a, coalesce(length(motion),0) mo, coalesce(length(stroke),0) s, coalesce(length(fill),0) f, coalesce(length(duotone),0) d FROM illustrations')).map((r) => [r.n, sig([r.ord, r.free, r.tx, r.live, r.a, r.mo, r.s, r.f, r.d])]));
  const illSig = new Map(illustrations.map((it, ord) => [it.n, sig([ord, isFree(it.n, ord) ? 1 : 0, len(it.t) + len(it.c) + len(it.g ?? ''), it.live ?? 0, it.a ?? 0, len(json(it.motion)), len(it.types?.stroke), len(it.types?.fill), len(it.types?.duotone)])]));
  seed('illustrations', (k) => dbIll[k] === illSig.get(k));
  const dbFig = Object.fromEntries((await d1Query('SELECT n, length(code) l FROM hairline_figures')).map((r) => [r.n, r.l]));
  seed('hairline_figures', (k) => dbFig[k] === len(hairline.figures[k].code));
}

// ---------- plan ----------
const KEYED = ['categories', 'icons', 'illustrations', 'hairline_figures'];
const ORDER = ['categories', 'motion', 'icons', 'illustrations', 'hairline_figures', 'meta'];
let dbCounts = null;
if (!SKIP_D1 && !DRY && !FULL) {
  try {
    dbCounts = (await d1Query(ORDER.map((t) => `(SELECT count(*) FROM ${t}) AS ${t}`).reduce((a, s) => a + (a ? ', ' : 'SELECT ') + s, '')))[0];
  } catch (e) {
    console.error(`Could not read ${DB} (${TARGET}). Apply migrations first:\n  cd apps/api && npx wrangler d1 migrations apply ${DB} ${loc}\n${e.message}`);
    process.exit(1);
  }
}
const plan = {}; // table -> { emit: rows[], prune: bool, total }
for (const name of ORDER) {
  const t = tables[name];
  const prev = state.tables[name] ?? {};
  const prevN = Object.keys(prev).length;
  // A DB that does not match the state (reset, other importer) gets the whole table again.
  // Fewer rows than the state knows (DB reset) => resend the table; more rows (extras written by
  // someone else) => just prune. meta also holds version/updated_at (not row-hashed): not compared.
  const stale = FULL || !prevN || (dbCounts && name !== 'meta' && dbCounts[name] < prevN);
  const cur = rowHashes[name];
  const emit = stale ? t.rows : t.rows.filter((r) => prev[r.key] !== cur[r.key]);
  const removed = Object.keys(prev).filter((k) => !(k in cur)).length;
  const added = t.rows.filter((r) => !(r.key in prev)).length;
  const prune = name === 'meta' ? stale || removed > 0 : stale || removed > 0 || !dbCounts || dbCounts[name] + added !== t.rows.length;
  plan[name] = { emit, prune: !!prune, total: t.rows.length, stale: !!stale, removed };
}
const anyChange = ORDER.some((n) => plan[n].emit.length || (plan[n].removed ?? 0)) || state.version !== version;

// ---------- SQL files ----------
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/^d1-.*\.sql$/.test(f)) fs.rmSync(path.join(OUT, f));
const files = []; // { file, bytes, stmts, updates: [[table, key, hash]] }
let cur = null;
function openFile(tag) {
  cur = { file: path.join(OUT, `d1-${String(files.length).padStart(3, '0')}-${tag}.sql`), parts: [], bytes: 0, stmts: 0, updates: [] };
  files.push(cur);
}
function stmt(sql, tag) {
  const b = Buffer.byteLength(sql) + 1;
  if (b > 100_000) throw new Error(`Statement of ${b} bytes exceeds the D1 limit (${sql.slice(0, 80)}...)`);
  if (!cur || cur.tag !== tag || cur.bytes + b > FILE_MAX) { openFile(tag); cur.tag = tag; }
  cur.parts.push(sql);
  cur.bytes += b;
  cur.stmts++;
}
function inserts(name, rows, tag, verb = 'INSERT OR REPLACE') {
  const t = tables[name];
  const head = `${verb} INTO ${name} (${t.cols.join(',')}) VALUES `;
  let batch = [];
  let size = Buffer.byteLength(head);
  const flush = () => {
    if (!batch.length) return;
    stmt(head + batch.map((r) => r.tuple).join(',') + ';', tag);
    for (const r of batch) cur.updates.push([name, r.key, rowHashes[name][r.key]]);
    batch = [];
    size = Buffer.byteLength(head);
  };
  for (const r of rows) {
    if (r.big) {
      flush();
      stmt(`INSERT OR REPLACE INTO ${name} (${t.cols.join(',')}) VALUES ${r.big.tuple};`, tag);
      for (const a of r.big.appends) stmt(a, tag);
      cur.updates.push([name, r.key, rowHashes[name][r.key]]);
      continue;
    }
    const b = Buffer.byteLength(r.tuple) + 1;
    if (batch.length && size + b > STMT_MAX) flush();
    batch.push(r);
    size += b;
  }
  flush();
}
if (!SKIP_D1) {
  for (const name of ORDER) inserts(name, plan[name].emit, 'data');
  // Prune rows that are gone, via a keep-list table (no giant NOT IN literal). Each DELETE is guarded
  // by the keep-list count, so a half-loaded keep-list can never wipe a table.
  const pruneTables = KEYED.filter((n) => plan[n].prune);
  if (pruneTables.length || plan.motion.prune || plan.meta.prune) {
    stmt('DROP TABLE IF EXISTS _keep;', 'prune');
    stmt('CREATE TABLE _keep (t TEXT NOT NULL, n TEXT NOT NULL, PRIMARY KEY (t, n)) WITHOUT ROWID;', 'prune');
    for (const name of pruneTables) {
      const head = 'INSERT INTO _keep (t,n) VALUES ';
      let batch = [];
      let size = head.length;
      const flush = () => { if (batch.length) stmt(head + batch.join(',') + ';', 'prune'); batch = []; size = head.length; };
      for (const r of tables[name].rows) {
        const tup = `(${q(name)},${q(r.key)})`;
        if (batch.length && size + tup.length + 1 > STMT_MAX) flush();
        batch.push(tup);
        size += Buffer.byteLength(tup) + 1;
      }
      flush();
      const k = tables[name].key;
      stmt(`DELETE FROM ${name} WHERE ${k} NOT IN (SELECT n FROM _keep WHERE t = ${q(name)}) AND (SELECT count(*) FROM _keep WHERE t = ${q(name)}) = ${tables[name].rows.length};`, 'prune');
    }
    stmt(`DELETE FROM motion WHERE id >= ${motion.length};`, 'prune');
    stmt(`DELETE FROM meta WHERE key NOT IN (${[...Object.keys(metaValues), 'version', 'updated_at'].map(q).join(',')});`, 'prune');
    stmt('DROP TABLE _keep;', 'prune');
  }
  // Version switch, last.
  if (anyChange) {
    stmt(`INSERT OR REPLACE INTO meta (key,value) VALUES ('version',${q(JSON.stringify(version))}),('updated_at',${q(JSON.stringify(new Date().toISOString()))});`, 'version');
  }
  for (const f of files) {
    fs.writeFileSync(f.file, f.parts.join('\n') + '\n');
    f.parts = null;
  }
}
const sqlBytes = files.reduce((a, f) => a + f.bytes, 0);
log(`SQL: ${files.length} file(s), ${mb(sqlBytes)} in ${path.relative(ROOT, OUT)}`);
for (const f of files) log(`  ${path.basename(f.file)}  ${mb(f.bytes)}  ${fmt(f.stmts)} statements`);

// ---------- R2 snapshot files ----------
const r2Dir = path.join(OUT, 'r2', 'v', version);
const r2Files = [];
if (!SKIP_R2) {
  fs.mkdirSync(r2Dir, { recursive: true });
  for (const [k, v] of Object.entries(snapJson)) {
    const key = `v/${version}/${k}.json`;
    const file = path.join(r2Dir, `${k}.json`);
    fs.writeFileSync(file, v);
    r2Files.push({ key, file, bytes: Buffer.byteLength(v), h: hash(v), skip: state.r2[key] === hash(v) });
  }
  const cj = JSON.stringify({ version });
  const cfile = path.join(OUT, 'r2', 'current.json');
  fs.writeFileSync(cfile, cj);
  r2Files.push({ key: 'current.json', file: cfile, bytes: cj.length, h: hash(cj), skip: state.r2['current.json'] === hash(cj) });
}

// ---------- execute ----------
const saveState = () => {
  if (DRY) return;
  fs.writeFileSync(STATE_FILE, JSON.stringify(state));
};
let d1Ms = 0;
let r2Ms = 0;
if (DRY) {
  log('Dry run: SQL and snapshots written, nothing executed.');
} else {
  if (!SKIP_D1) {
    const versionFiles = files.filter((f) => f.tag === 'version');
    for (const f of files.filter((f) => f.tag !== 'version')) {
      log(`D1 ${TARGET}: ${path.basename(f.file)} (${mb(f.bytes)}) ...`);
      const r = await d1File(f.file);
      d1Ms += r.ms;
      log(`  done in ${secs(r.ms)} (${mb(f.bytes / (r.ms / 1000))}/s)`);
      for (const [t, k, h] of f.updates) (state.tables[t] ??= {})[k] = h;
      if (f.tag === 'prune') {
        for (const name of ORDER) {
          const st = state.tables[name] ?? {};
          for (const k of Object.keys(st)) if (!(k in rowHashes[name])) delete st[k];
        }
      }
      saveState();
    }
    state.pendingVersion = versionFiles.length ? version : null;
  }
  if (!SKIP_R2) {
    // Snapshots first, current.json last (atomic switch for readers of R2).
    for (const f of r2Files) {
      if (f.skip && !FULL) { log(`R2 ${f.key}: unchanged, skipped`); continue; }
      log(`R2 ${TARGET}: ${f.key} (${mb(f.bytes)}) ...`);
      const r = await r2Put(f.key, f.file);
      r2Ms += r.ms;
      state.r2[f.key] = f.h;
      saveState();
    }
  }
  if (!SKIP_D1) {
    for (const f of files.filter((f) => f.tag === 'version')) {
      log(`D1 ${TARGET}: ${path.basename(f.file)} (meta.version = ${version}) ...`);
      const r = await d1File(f.file);
      d1Ms += r.ms;
    }
    delete state.pendingVersion;
    state.version = version;
    state.digest = digest;
  }
  saveState();
}

// ---------- summary ----------
console.log('\nSummary' + (DRY ? ' (dry run)' : '') + ` — target ${TARGET}, version ${version}${FULL ? ', full' : ', incremental'}`);
if (!SKIP_D1) {
  console.log('  table              rows sent / total   prune');
  for (const name of ORDER) {
    const p = plan[name];
    console.log(`  ${name.padEnd(18)} ${fmt(p.emit.length).padStart(9)} / ${fmt(p.total).padEnd(8)} ${p.prune ? 'yes' : 'no'}${p.stale && !FULL ? '  (state reset)' : ''}`);
  }
  console.log(`  SQL ${mb(sqlBytes)} in ${files.length} file(s); D1 time ${secs(d1Ms)}`);
}
if (!SKIP_R2) {
  const sent = r2Files.filter((f) => !f.skip || FULL);
  console.log(`  R2 ${sent.length}/${r2Files.length} object(s), ${mb(sent.reduce((a, f) => a + f.bytes, 0))}; R2 time ${secs(r2Ms)}`);
}
console.log(`  counts ${JSON.stringify(counts)}`);
console.log(`  total time ${secs(Date.now() - t0)}`);
