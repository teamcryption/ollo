// Builds the ollo Figma plugin:
//   dist/code.js     Figma side (src/code.ts)
//   dist/ui.html     the panel: the ollo website itself (apps/web, Library UI) bundled into one page
//                    in plugin mode, so it looks and works like the site; clicks insert into Figma.
//   dist/shell.html  ui.html for the Figma-hosted plugin: loads the panel from the live site
//                    (SITE/plugin/panel.js + panel.css, deployed with ollo-web), so panel updates ship
//                    with the website and only code.ts / this shell ever need re-uploading to Figma.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const web = path.resolve(root, '../web');
const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });
// The live ollo site: its API (with the signed-in plan), sign-in pages and the served panel.
const SITE = (process.env.OLLO_SITE ?? 'https://ollo-web.resentric.workers.dev').replace(/\/+$/, '');
const OLLO = JSON.stringify({ figma: true, site: SITE, start: 'all' });

await build({
  entryPoints: [path.join(root, 'src/code.ts')],
  bundle: true,
  outfile: path.join(dist, 'code.js'),
  target: 'es2017',
  format: 'iife',
  logLevel: 'error',
});

const ui = await build({
  entryPoints: [path.join(web, 'preview/entry.tsx')],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  platform: 'browser',
  target: 'es2020',
  jsx: 'automatic',
  tsconfig: path.join(web, 'tsconfig.json'),
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'error',
});
const js = ui.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const read = (f) => fs.readFileSync(path.join(web, 'app', f), 'utf8');
const tokens = read('tokens.css');
const css = [
  ":root { --font-bricolage: 'Bricolage Grotesque'; --font-figtree: 'Figtree'; --font-jetbrains: 'JetBrains Mono'; }",
  tokens,
  read('globals.css'),
  read('modal.css'),
  read('subscribe.css'),
  read('account.css'),
  read('landing.css'),
  read('motion.css'),
  read('landing-phone.css'),
]
  .join('\n')
  // The plugin always shows the desktop layout: tablet and phone rules never apply and desktop-only
  // rules always do (the panel opens 1080 px wide; usePhone() is false in plugin mode too).
  .replace(/@media \(min-width: 600px\) and \(max-width: 1023\.98px\)/g, '@media not all')
  .replace(/@media \((?:max-width: (?:1023|599)\.98px)\)/g, '@media not all')
  .replace(/@media \(min-width: (?:1024|600)px\)/g, '@media all');
const fonts =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700' +
  '&family=Figtree:wght@400;500;600&family=JetBrains+Mono:wght@500&display=swap';

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ollo Icons</title>
<link rel="stylesheet" href="${fonts}">
<style data-ollo>
${css}
</style>
</head>
<body>
<div id="root"></div>
<script>window.__OLLO__ = ${OLLO};</script>
<script>${js}</script>
</body>
</html>
`;
fs.writeFileSync(path.join(dist, 'ui.html'), html);
// The same panel served by the site, for the Figma-hosted plugin's shell (dist/shell.html).
const served = path.join(web, 'public/plugin');
fs.mkdirSync(served, { recursive: true });
fs.writeFileSync(path.join(served, 'panel.js'), ui.outputFiles[0].text);
fs.writeFileSync(path.join(served, 'panel.css'), css);
const shell = fs.readFileSync(path.join(root, 'src/shell.html'), 'utf8').replaceAll('__SITE__', SITE).replace('__CONFIG__', OLLO);
fs.writeFileSync(path.join(dist, 'shell.html'), shell);
console.log(
  `figma plugin: dist/code.js ${Math.round(fs.statSync(path.join(dist, 'code.js')).size / 1024)} KB, ` +
    `dist/ui.html ${Math.round(html.length / 1024)} KB, dist/shell.html (site: ${SITE})`,
);
