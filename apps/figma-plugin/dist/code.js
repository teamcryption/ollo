"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));

  // src/code.ts
  var LIBRARY_PAGE = "ollo icons";
  var DEFAULT_SIZE = { width: 1080, height: 760 };
  var MIN = { width: 880, height: 520 };
  var SIZE_KEY = "ollo-size-desktop";
  var AUTH_KEY = "ollo-auth";
  var SITE = "https://ollo-web.resentric.workers.dev";
  async function libraryPage() {
    let page = figma.root.children.find((p) => p.name === LIBRARY_PAGE);
    if (!page) {
      page = figma.createPage();
      page.name = LIBRARY_PAGE;
    }
    await page.loadAsync();
    return page;
  }
  function nextSpot(page) {
    const sets = page.children;
    if (!sets.length) return { x: 0, y: 0 };
    const last = sets[sets.length - 1];
    const row = sets.filter((n) => Math.abs(n.y - last.y) < 1);
    if (row.length < 6) return { x: Math.max(...row.map((n) => n.x + n.width)) + 40, y: last.y };
    return { x: 0, y: Math.max(...sets.map((n) => n.y + n.height)) + 40 };
  }
  var TOLERANCE = { TRANSLATION_X: 0.2, TRANSLATION_Y: 0.2, ROTATION: 0.4, SCALE_X: 4e-3, SCALE_Y: 4e-3, OPACITY: 0.02 };
  function thin(rows, tolerance) {
    const keep = /* @__PURE__ */ new Set([0, rows.length - 1]);
    const spans = [[0, rows.length - 1]];
    while (spans.length) {
      const [a, b] = spans.pop();
      const [t0, v0] = rows[a], [t1, v1] = rows[b];
      let worst = tolerance, at = -1;
      for (let i = a + 1; i < b; i++) {
        const u = t1 === t0 ? 0 : (rows[i][0] - t0) / (t1 - t0);
        const off = Math.abs(rows[i][1] - (v0 + (v1 - v0) * u));
        if (off > worst) worst = off, at = i;
      }
      if (at > 0) keep.add(at), spans.push([a, at], [at, b]);
    }
    return rows.filter((_, i) => keep.has(i));
  }
  var breathe = () => new Promise((r) => setTimeout(r, 0));
  async function animate(root, motion) {
    var _a, _b;
    let since = Date.now();
    const done = [];
    const byName = /* @__PURE__ */ new Map();
    for (const n of root.findAll(() => true)) if (n.name in motion && !byName.has(n.name)) byName.set(n.name, n);
    for (const [id, m] of Object.entries(motion)) {
      const node = byName.get(id);
      if (!(node == null ? void 0 : node.applyManualKeyframeTrack)) continue;
      if (Date.now() - since > 60) await breathe(), since = Date.now();
      const track = (name, rows, col, map = (v) => v) => {
        const all = rows.map((r) => [r[0], map(r[col])]);
        const rest = name.startsWith("SCALE") ? 1 : 0;
        if (name !== "OPACITY" && all.every(([, v]) => Math.abs(v - rest) < TOLERANCE[name])) return;
        const keys = thin(all, TOLERANCE[name]);
        node.applyManualKeyframeTrack(
          { type: "PROPERTY", name },
          { keyframes: keys.map(([t, v]) => ({ timelinePosition: t, value: { type: "FLOAT", value: v }, easing: { type: "LINEAR" } })) }
        );
      };
      try {
        if ((_a = m.moves) == null ? void 0 : _a.length) {
          track("TRANSLATION_X", m.moves, 1);
          track("TRANSLATION_Y", m.moves, 2);
          track("ROTATION", m.moves, 3, (v) => -v);
          track("SCALE_X", m.moves, 5);
          track("SCALE_Y", m.moves, 6);
        }
        if ((_b = m.fades) == null ? void 0 : _b.length) track("OPACITY", m.fades, 1);
        done.push(node);
      } catch (e) {
        console.warn("ollo: motion", id, e);
      }
    }
    return done;
  }
  async function insert(msg) {
    var _a, _b, _c, _d;
    const page = await libraryPage();
    const ordered = [...msg.variants].sort((a, b) => a.label === msg.pick ? -1 : b.label === msg.pick ? 1 : 0);
    let set = (_a = page.children.find((n) => n.type === "COMPONENT_SET" && n.name === msg.name)) != null ? _a : null;
    const LOOP = "ollo-loop";
    const stale = [];
    if (set)
      for (const v of ordered) {
        const old = set.children.find((c) => c.name === `${msg.prop}=${v.label}`);
        if (v.motion && (old == null ? void 0 : old.type) === "COMPONENT" && !old.getPluginData(LOOP)) stale.push(old);
      }
    const have = new Set(set ? set.children.filter((c) => !stale.includes(c)).map((c) => c.name.split("=")[1]) : []);
    const fresh = [];
    const moving = [];
    let duration = 0;
    for (const v of ordered) {
      if (have.has(v.label)) continue;
      const frame = figma.createNodeFromSvg(v.svg);
      if (msg.size) frame.resize(msg.size, msg.size);
      const comp = figma.createComponentFromNode(frame);
      comp.fills = [];
      comp.name = `${msg.prop}=${v.label}`;
      comp.description = `${msg.title} ${msg.kind}, ${v.label}. ollo library.`;
      if (msg.kind === "icon") for (const n of comp.findAll((x) => x.type === "VECTOR")) n.name = msg.name;
      if (v.motion) {
        const done = await animate(comp, v.motion);
        moving.push(...done);
        duration = Math.max(duration, (_b = v.duration) != null ? _b : 0);
        if (done.length && v.duration) comp.setPluginData(LOOP, String(v.duration));
      }
      fresh.push(comp);
    }
    if (!set) {
      const spot = nextSpot(page);
      for (const c of fresh) page.appendChild(c);
      set = figma.combineAsVariants(fresh, page);
      set.name = msg.name;
      set.description = `${msg.title} from the ollo library. Switch ${msg.prop} to change the variant.`;
      set.layoutMode = "HORIZONTAL";
      set.itemSpacing = 16;
      set.paddingLeft = set.paddingRight = set.paddingTop = set.paddingBottom = 16;
      set.primaryAxisSizingMode = "AUTO";
      set.counterAxisSizingMode = "AUTO";
      set.x = spot.x;
      set.y = spot.y;
    } else {
      for (const c of fresh) set.appendChild(c);
      for (const c of stale) c.remove();
    }
    const timed = moving.find((n) => {
      var _a2;
      return ((_a2 = n.timelines) == null ? void 0 : _a2.length) && n.setTimelineDuration;
    });
    if (timed && duration > 0) {
      try {
        timed.setTimelineDuration(timed.timelines[0].id, duration);
      } catch (e) {
        console.warn("ollo: timeline", e);
      }
    }
    const variant = (_c = set.children.find((c) => c.type === "COMPONENT" && c.name === `${msg.prop}=${msg.pick}`)) != null ? _c : set.children.find((c) => c.type === "COMPONENT");
    const instance = variant.createInstance();
    instance.name = msg.name;
    const center = figma.viewport.center;
    instance.x = Math.round(center.x - instance.width / 2);
    instance.y = Math.round(center.y - instance.height / 2);
    figma.currentPage.appendChild(instance);
    const loop = Number(variant.getPluginData(LOOP)) || 0;
    let placed = instance;
    if (loop > 0) {
      try {
        const frame = figma.createFrame();
        frame.name = msg.name;
        frame.resize(instance.width, instance.height);
        frame.fills = [];
        frame.clipsContent = true;
        frame.x = instance.x;
        frame.y = instance.y;
        figma.currentPage.appendChild(frame);
        if ((_d = frame.timelines) == null ? void 0 : _d.length) frame.setTimelineDuration(frame.timelines[0].id, loop);
        const loose = instance.detachInstance();
        for (const c of [...loose.children]) frame.appendChild(c);
        loose.remove();
        placed = frame;
      } catch (e) {
        console.warn("ollo: animated frame", e);
      }
    }
    figma.currentPage.selection = [placed];
  }
  async function start() {
    const saved = await figma.clientStorage.getAsync(SIZE_KEY);
    figma.showUI(__html__, __spreadProps(__spreadValues({}, saved ? clamp(saved) : DEFAULT_SIZE), { themeColors: true }));
    figma.ui.onmessage = onMessage;
  }
  var clamp = (s) => ({
    width: Math.round(Math.max(MIN.width, Math.min(1800, s.width))),
    height: Math.round(Math.max(MIN.height, Math.min(1400, s.height)))
  });
  var saveTimer = 0;
  async function onMessage(msg) {
    try {
      if (msg.type === "resize") {
        const size = clamp(msg);
        figma.ui.resize(size.width, size.height);
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => figma.clientStorage.setAsync(SIZE_KEY, size), 300);
      } else if (msg.type === "insert") await insert(msg);
      else if (msg.type === "get-auth") {
        const token = await figma.clientStorage.getAsync(AUTH_KEY);
        figma.ui.postMessage({ type: "auth", token: typeof token === "string" ? token : null });
      } else if (msg.type === "set-auth") {
        if (msg.token) await figma.clientStorage.setAsync(AUTH_KEY, msg.token);
        else await figma.clientStorage.deleteAsync(AUTH_KEY);
      } else if (msg.type === "open") {
        if (typeof msg.url === "string" && msg.url.startsWith(SITE + "/")) figma.openExternal(msg.url);
      } else if (msg.type === "notify") figma.notify(msg.text);
    } catch (e) {
      figma.notify(`ollo: ${e.message}`, { error: true });
    }
  }
  start();
})();
