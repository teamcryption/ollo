// Stand-in for the hairline-create skill's build.mjs: wraps the kernel and one figure into
// hairline-<name>.html (a #stage[data-hairline] holding a 400 x 320 svg; no tour, so it holds its rest pose).
// Usage: node build.mjs <name>.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = process.argv[2];
const name = path.basename(file, '.js');
const kernel = fs.readFileSync(path.join(here, 'kernel.js'), 'utf8');
const code = fs.readFileSync(path.resolve(here, file), 'utf8');
const html = `<!doctype html><meta charset="utf-8"><title>${name}</title>
<style>body{margin:0;background:#fff}#stage{width:800px}</style>
<div id="stage" data-hairline data-hairline-theme="light" tabindex="0"><svg viewBox="0 0 400 320" aria-hidden="true"></svg><span data-hairline-live></span></div>
<script>${kernel.replace(/<\/script/gi, '<\\/script')}</script>
<script>
const stage = document.getElementById('stage'), svg = stage.querySelector('svg'), read = stage.querySelector('[data-hairline-live]');
HL.inject(document);
window.hairline = (spec) => { window.FIG = spec; window.INST = spec.mount({ stage, svg, read }, spec.range[1]); };
</script>
<script>${code.replace(/<\/script/gi, '<\\/script')}</script>`;
fs.writeFileSync(path.join(here, `hairline-${name}.html`), html);
