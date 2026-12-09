# apps/figma-plugin: ollo Icons for Figma

The ollo library inside Figma. The panel is the ollo website itself (desktop layout): Icons and
Illustrations, sidebar categories, search, filters, colour and size. Clicking an asset inserts it as a
**component named after the asset**, with a **Style** (icons) or **Type** (illustrations) variant
property.

- Sign in: **Sign in with browser** shows a short code and opens ollo in the browser; press
  **Allow** there and the plugin is signed in to that account (token kept in Figma's
  `clientStorage`, per Figma user and device). Account → Disconnect on the site signs every plugin out.
- Free accounts insert the free styles; Pro accounts insert every style. The same rules as the site.
- Pricing, checkout and account pages open in the browser.

Each asset's component set lives on an `ollo icons` page (one set per asset, reused if you insert it
again). An instance of the chosen variant is placed in the middle of your view and selected.

## Install it (Figma desktop app)

This is a normal Figma plugin. Figma-hosted "generative" plugins (Tools panel, edited with the Figma
agent or MCP) cannot make signed-in network calls, so sign-in and Pro only work in this version.

1. Install the Figma **desktop** app and sign in with the account that should own the plugin.
2. Open any design file, then **Main menu → Plugins → Development → Import plugin from manifest…**
   and pick `apps/figma-plugin/manifest.json`.
3. Run it: **Plugins → Development → ollo Icons**.

`dist/` is committed, so no build is needed. The panel talks to the live site
(`https://ollo-web.resentric.workers.dev`); nothing has to run locally.

## Publish it (Figma Community)

Publishing makes the plugin public. In the desktop app: **Plugins → Manage plugins → ollo Icons →
Publish**. Figma asks for a name, description, icon (128 × 128), cover image (1920 × 1080), support
contact and category, and gives the plugin a real id. Put that id in `manifest.json` (`"id"`), then
commit it. Figma reviews new plugins before they appear in the Community.

To update a published plugin: build, then **Publish new version** from the same menu.

## Build

After changing `src/` or the website panel (`apps/web`), run
`pnpm --filter @library/figma-plugin build`. It writes:

- `dist/code.js`: the Figma side (`src/code.ts`).
- `dist/ui.html`: the panel, the ollo website bundled into one page.
- `apps/web/public/plugin/panel.js|css` and `dist/shell.html`: the same panel served by the site, for
  the Figma-hosted copy below.

Set `OLLO_SITE` to point the build at another site (for example a local one).

## Figma-hosted copy (Tools panel)

A Figma-hosted plugin "ollo Icons" also exists (id `a5462ac4-5bbc-4c68-82b5-92a24a402d51`). Figma does
not allow signed-in network calls there, so it cannot offer sign-in or Pro. Use the normal plugin above.
