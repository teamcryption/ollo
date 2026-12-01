// Builds the test fixture from the REAL built data in apps/web/public/data:
//   test/fixture.sql            D1 rows (meta, categories, ~20 icons, motion, 3 illustrations, 2 figures)
//   test/fixture/r2/*.json      R2 objects (current.json + v/<version>/{index,motion,illustrations}.json)
//   test/fixture/expected.json  decode() output of the web app's own source for every fixture icon/style,
//                               plus searchIcons() results from apps/web/lib/search.ts
// Run: pnpm --filter @library/api fixture   (re-run after the data format changes)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const here = dirname(fileURLToPath(import.meta.url));
const web = join(here, '../../web');
const data = join(web, 'public/data');
const readJson = (p) => JSON.parse(readFileSync(join(data, p), 'utf8'));

const VERSION = 'test-1';
const STYLES = ['light', 'regular', 'bold', 'duotone', 'fill'];

// ---- load the web app's decode() and searchIcons() from source (no copy) ----
function transpile(src) {
  return ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
}
const dataTs = readFileSync(join(web, 'lib/data.ts'), 'utf8').replace(/\r\n/g, '\n');
const svgOpen = /^const SVG_OPEN = .*;$/m.exec(dataTs)?.[0];
const decodeSrc = /^function decode\([\s\S]*?\n}\n/m.exec(dataTs)?.[0];
if (!svgOpen || !decodeSrc) throw new Error('could not find SVG_OPEN / decode() in apps/web/lib/data.ts');
const webDecode = new Function(`${transpile(svgOpen + '\n' + decodeSrc)}\nreturn decode;`)();
const searchMod = { exports: {} };
new Function('exports', 'module', transpile(readFileSync(join(web, 'lib/search.ts'), 'utf8')))(searchMod.exports, searchMod);
const { searchIcons } = searchMod.exports;

// ---- pick fixture items ----
const index = readJson('index.json');
const must = ['home', 'user', 'bell'];
const picked = [...must.map((n) => index.icons.find((i) => i.n === n))];
for (const i of index.icons) {
  if (picked.length >= 20) break;
  if (i.k === 0 && !picked.includes(i)) picked.push(i);
}
// a couple from other chunks / with a batch number, so filters and b are exercised
for (const i of index.icons) {
  if (picked.length >= 22) break;
  if (i.k > 0 && i.b !== undefined && !picked.includes(i)) picked.push(i);
}
const chunks = new Map();
const chunk = (kind, k) => {
  const key = kind + k;
  if (!chunks.has(key)) chunks.set(key, readJson(`icons/${key}.json`));
  return chunks.get(key);
};

const motionAll = readJson('motion.json');
const motionIds = [...new Set(picked.filter((i) => i.mi !== undefined).map((i) => i.mi))].sort((a, b) => a - b);

const ills = readJson('illustrations.json');
const pickedIlls = ['envelopemoist', 'inkpad', 'cajon'].map((n) => ills.find((i) => i.n === n));
const hairline = readJson('hairline.json');
const pickedFigs = ['petscale', 'magnet'];

// ---- SQL ----
const q = (v) => {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  // one statement per line: text with newlines goes in as a hex blob cast to TEXT (exact bytes)
  if (v.includes('\n')) return `CAST(X'${Buffer.from(v, 'utf8').toString('hex')}' AS TEXT)`;
  return `'${v.replace(/'/g, "''")}'`;
};
const sql = [];
const ins = (table, row) => sql.push(`INSERT INTO ${table} (${Object.keys(row).join(', ')}) VALUES (${Object.values(row).map(q).join(', ')});`);

const latestCount = picked.filter((i) => i.b === index.latest).length;
const counts = { icons: picked.length, illustrations: pickedIlls.length, figures: pickedFigs.length, latestCount };
const meta = {
  version: VERSION,
  total: picked.length,
  latest: index.latest,
  batchDate: index.batchDate,
  attrs: index.attrs,
  styles: index.styles,
  tokens: index.tokens,
  hairline_kernel: hairline.kernel,
  counts,
  updated_at: '2026-12-02T00:00:00.000Z',
};
for (const [key, value] of Object.entries(meta)) ins('meta', { key, value: JSON.stringify(value) });
index.categories.forEach((c, ord) => ins('categories', { id: c.id, ord, title: c.title, count: c.count }));
for (const i of picked) {
  const o = chunk('o', i.k)[i.n];
  const f = chunk('f', i.k)[i.n];
  ins('icons', {
    n: i.n, ord: index.icons.indexOf(i), t: i.t, c: i.c, g: i.g ?? '', m: i.m ?? null, b: i.b ?? null, mi: i.mi ?? null,
    o: o ? JSON.stringify(o) : null, f: f ? JSON.stringify(f) : null,
  });
}
for (const id of motionIds) ins('motion', { id, spec: JSON.stringify(motionAll[id]) });
for (const it of pickedIlls)
  ins('illustrations', {
    n: it.n, ord: ills.indexOf(it), t: it.t, c: it.c, g: it.g ?? '', live: it.live ?? null, a: it.a ?? null,
    motion: it.motion ? JSON.stringify(it.motion) : null,
    stroke: it.types.stroke ?? null, fill: it.types.fill ?? null, duotone: it.types.duotone ?? null,
  });
for (const n of pickedFigs) ins('hairline_figures', { n, code: hairline.figures[n].code });
writeFileSync(join(here, 'fixture.sql'), sql.join('\n') + '\n');

// ---- R2 snapshots ----
const r2 = join(here, 'fixture/r2');
mkdirSync(join(r2, `v/${VERSION}`), { recursive: true });
const snapIcons = picked
  .slice()
  .sort((a, b) => index.icons.indexOf(a) - index.icons.indexOf(b))
  .map(({ k, ...rest }) => rest);
const { chunks: _c, icons: _i, ...indexTop } = index;
const snapIndex = { ...indexTop, total: snapIcons.length, icons: snapIcons, version: VERSION, latestCount };
// motion.json is indexed by mi: keep the array length, null the recipes the fixture doesn't use
const snapMotion = motionAll.slice(0, Math.max(...motionIds) + 1).map((m, id) => (motionIds.includes(id) ? m : null));
const snapIlls = pickedIlls.map(({ types, ...rest }) => rest);
writeFileSync(join(r2, 'current.json'), JSON.stringify({ version: VERSION }));
writeFileSync(join(r2, `v/${VERSION}/index.json`), JSON.stringify(snapIndex));
writeFileSync(join(r2, `v/${VERSION}/motion.json`), JSON.stringify(snapMotion));
writeFileSync(join(r2, `v/${VERSION}/illustrations.json`), JSON.stringify(snapIlls));

// ---- expectations from the web source ----
const svg = {};
for (const i of picked) {
  svg[i.n] = {};
  for (const s of STYLES) {
    svg[i.n][s] = s === 'fill' ? webDecode(i.n, s, index.attrs, {}, chunk('f', i.k)) : webDecode(i.n, s, index.attrs, chunk('o', i.k), null);
  }
}
const catTitles = new Map(index.categories.map((c) => [c.id, c.title]));
const searches = {};
for (const query of ['home icon', 'notification', 'user profile', 'arrow', '']) {
  searches[query] = searchIcons(snapIcons, query, catTitles).map((i) => i.n);
}
const templates = Object.fromEntries(pickedIlls.map((it) => [it.n, it.types]));
const figures = Object.fromEntries(pickedFigs.map((n) => [n, hairline.figures[n].code]));
writeFileSync(
  join(here, 'fixture/expected.json'),
  JSON.stringify({ version: VERSION, names: picked.map((i) => i.n), svg, searches, templates, figures, kernel: hairline.kernel, counts }, null, 1),
);
console.log(`fixture: ${picked.length} icons, ${motionIds.length} motion, ${pickedIlls.length} illustrations, ${pickedFigs.length} figures, ${sql.length} SQL rows`);
