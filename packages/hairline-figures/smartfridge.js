/**
 * Smart fridge: a tall fridge with a freezer drawer below and a main door
 * carrying a screen with a short list on it and a long handle. Behind the
 * door are three shelves of jars and bottles over a crisper drawer. The
 * nearer the pointer comes, the wider the door swings open on its far hinge,
 * on a spring; the shelf at the pointer's height goes bright. At rest the
 * door is shut and the screen is bright. The slider is how far it may open.
 *
 * The pattern: a continuous reach for the door (terrain's spring), and one of
 * many in a stack for the shelves, picked by their fixed resting heights.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const D = 34, W = 40, H = 96, DW = 39, MAX = 105;
const SH = [48, 64, 79];
const ITEMS = [[[D - 8, -10, 3.2, 12], [D - 10, 1, 4, 8], [D - 7, 10, 3, 10]], [[D - 10, -6, 4.5, 7], [D - 8, 8, 3, 11]],
  [[D - 8, -10, 3, 9], [D - 10, 0, 3.5, 6], [D - 8, 10, 4, 8]]];
const disc = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.4);
  const fx = D + DW * Math.sin(rad(MAX)), fy = -W / 2 + 0.5 + DW * Math.cos(rad(MAX));
  fit(C, [[0, -W / 2, 0], [D + 5, W / 2, 0], [0, W / 2, H], [0, -W / 2, H], [D + 5, W / 2, 0], [fx, fy, 94], [fx, fy, 33]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, -W / 2, D, W / 2, 3, 1.2), bp = prism(P, front, br, bi, 0, H);
  mk("path", { d: bp.sil, class: "sil" }, g);
  mk("path", { d: poly(rrect(-17, 34, 17, 92, 2, 3).map((q) => P(D, q.u, q.v))), class: "lo" }, g);
  { const [r, i] = rings(D - 24, -16, D - 1, 16, 2, 0.8); put(solid(g), prism(P, front, r, i, 34, 42)); }
  const shelves = SH.map((z, k) => {
    const el = mk("path", { d: poly(ringAt(P, rrect(D - 26, -17, D, 17, 1, 2), z)), class: "lo" }, g);
    for (const [x, y, r, h] of ITEMS[k]) put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - 1), z, z + h));
    return el;
  });
  // the top and near side cover what lies deep inside; then the body is outlined again over them
  const face = (pts) => mk("path", { d: poly(pts.map((q) => P(...q))), class: "fo" }, g);
  face([[0, W / 2, 0], [D, W / 2, 0], [D, W / 2, H], [0, W / 2, H]]);
  face([[0, -W / 2, H], [D, -W / 2, H], [D, W / 2, H], [0, W / 2, H]]);
  mk("path", { d: bp.sil, class: "nf sil" }, g);
  mk("path", { d: bp.crease, class: "nf lo" }, g);
  { const [r, i] = rings(D, -W / 2 + 0.5, D + 2.5, W / 2 - 0.5, 1.2, 0.5); put(solid(g), prism(P, front, r, i, 2, 30)); }
  { const [r, i] = rings(D + 2.5, -10, D + 4.5, 10, 1, 0.4); put(solid(g), prism(P, front, r, i, 24, 26.5)); }

  // the door, in its own frame: u along the door from the hinge, w out of its face, z up
  const door = mk("path", { class: "sil" }, g), crease = mk("path", { class: "nf lo" }, g);
  const screen = mk("path", { class: "nf" }, g), list = mk("path", { class: "nf lo" }, g), handle = mk("path", {}, g);
  const th = spring(0);
  let last = NaN, act = -1;
  function draw() {
    if (th.x === last) return;
    last = th.x;
    const a = rad(th.x), s = Math.sin(a), c = Math.cos(a), hx = D, hy = -W / 2 + 0.5;
    const Q = (u, w, z) => P(hx + u * s + w * c, hy + u * c - w * s, z);
    const ring = (rr, w) => rr.map((q) => Q(q.u, w, q.v));
    const o = rrect(0, 33, DW, 94, 3, 4);
    door.setAttribute("d", poly(hull(ring(o, 0).concat(ring(o, 2.5)))));
    const show = c - s > 0.05;
    if (!show) { for (const el of [crease, screen, list, handle]) el.setAttribute("d", ""); return; }
    crease.setAttribute("d", poly(ring(rrect(1.2, 34.2, DW - 1.2, 92.8, 2, 3), 2.5)));
    screen.setAttribute("d", poly(ring(rrect(8, 62, 29, 86, 2, 3), 2.6)));
    list.setAttribute("d", [80, 75.5, 71, 66.5].map((z, i) => seg(Q(11, 2.7, z), Q(26 - (i % 2) * 5, 2.7, z))).join(""));
    const hp = [];
    for (const u of [34.5, 36.5]) for (const w of [2.5, 5]) for (const z of [44, 72]) hp.push(Q(u, w, z));
    handle.setAttribute("d", poly(hull(hp)));
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  const mids = SH.map((z) => P(D - 13, 0, z + 5)), ctr = P(D, 0, 60);
  function aim(p) {
    let a = -1;
    if (p && Math.abs(p[0] - mids[0][0]) < 60) {
      let bd = Infinity;
      mids.forEach((m, k) => { const d = Math.abs(m[1] - p[1]); if (d < bd) { bd = d; a = k; } });
      if (bd > 14) a = -1;
    }
    th.t = p ? clamp(1.3 - Math.hypot(p[0] - ctr[0], p[1] - ctr[1]) / 130, 0, 1) * MAX * reach : 0;
    if (a !== act) { act = a; shelves.forEach((el, k) => el.setAttribute("class", k === a ? "hi" : "lo")); screen.classList.toggle("hi", a < 0); }
    read.textContent = !p ? "rest" : (a < 0 ? 8 : ITEMS[a].length) + " items";
    B.wake();
  }
  act = 0; aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "smartfridge",
  means: "A smart fridge with a screen door: the door swings open as the pointer nears, and the shelf at its height lights.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[320, 250], [200, 160], [200, 120], null],
  mount,
});
