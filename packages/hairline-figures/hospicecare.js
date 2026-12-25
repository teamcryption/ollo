/**
 * Hospice comfort room: an open-top cutaway with a bed against the side wall,
 * a bedside table and lamp, and a wide window in the back wall that looks out
 * on a lawn, a hedge and a tree. Two curtains hang from a rail. The pointer's
 * place across the room draws the curtains open on a spring. At rest they are
 * half open, bright. The slider is how far they may open.
 *
 * The pattern: one continuous value from the ground point (terrain's spring).
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RW = 130, RD = 100, WH = 62, T = 5, WX0 = 46, WX1 = 112, WZ0 = 20, WZ1 = 50, CW = (WX1 - WX0) / 2 + 6, REST = 0.12;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 100;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[0, 0, -4], [RW, 0, -4], [0, RD, -4], [RW, RD, -4], [0, 0, WH], [RW, 0, WH], [0, RD, WH], [6, -52, 0], [74, -52, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const Q = (pts, cls) => mk("path", { d: poly(pts.map((p) => P(...p))), class: cls }, g);

  // the garden beyond the window: lawn, hedge, a round tree
  box(6, -52, 74, -6, -1, 0, 4, 1.5);
  box(12, -46, 78, -40, 0, 15, 4, 1.5);
  box(49.5, -29.5, 52.5, -26.5, 0, 12, 1.2, 0.5);
  { const pts = []; for (let i = -3; i <= 3; i++) { const t = (i / 3) * (Math.PI / 2); pts.push(...ringAt(P, disc(51, -28, 10 * Math.cos(t) + 0.01), 20 + 10 * Math.sin(t))); } mk("path", { d: poly(hull(pts)) }, g); }

  box(0, 0, RW, RD, -4, 0, 4, 2);
  // the back wall, with the window cut through it: faces filled, then outlined
  const face = (x0, x1, z0, z1) => Q([[x0, T, z0], [x1, T, z0], [x1, T, z1], [x0, T, z1]], "fo");
  face(0, WX0, 0, WH); face(WX1, RW, 0, WH); face(WX0, WX1, 0, WZ0); face(WX0, WX1, WZ1, WH);
  Q([[0, 0, WH], [RW, 0, WH], [RW, T, WH], [0, T, WH]], "fo");
  Q([[RW, 0, 0], [RW, T, 0], [RW, T, WH], [RW, 0, WH]], "fo");
  Q([[WX0, 0, WZ0], [WX1, 0, WZ0], [WX1, T, WZ0], [WX0, T, WZ0]], "fo");
  Q([[WX0, 0, WZ0], [WX0, T, WZ0], [WX0, T, WZ1], [WX0, 0, WZ1]], "fo");
  { const [a, i] = rings(0, 0, RW, T, 1, 0.5), w = prism(P, front, a, i, 0, WH); mk("path", { d: w.sil, class: "sil nf" }, g); mk("path", { d: w.crease, class: "nf lo" }, g); }
  Q([[WX0, T, WZ0], [WX1, T, WZ0], [WX1, T, WZ1], [WX0, T, WZ1]], "nf");
  mk("path", { d: open([P(WX1, 0, WZ0), P(WX0, 0, WZ0), P(WX0, 0, WZ1)]), class: "nf lo" }, g);
  box(0, 0, T, RD, 0, WH, 1, 0.5);

  // rail and curtains
  box(WX0 - 10, T, WX1 + 10, T + 1.5, WZ1 + 7, WZ1 + 8.5, 0.6, 0.25);
  const cur = [solid(g), solid(g)], folds = mk("path", { class: "nf lo" }, g);
  cur.forEach((c) => c.sil.classList.add("hi"));

  // bedside table and lamp, then the bed
  box(T + 3, 22, T + 19, 38, 0, 22);
  put(solid(g), prism(P, front, disc(T + 11, 30, 3.5), disc(T + 11, 30, 2.5), 22, 24));
  box(T + 10.4, 29.4, T + 11.6, 30.6, 24, 30, 0.5, 0.2);
  mk("path", { d: poly(hull(ringAt(P, disc(T + 11, 30, 7), 30).concat(ringAt(P, disc(T + 11, 30, 4.5), 39)))) }, g);
  box(T + 1, 46, T + 4, 92, 0, 36, 1, 0.5);
  box(T + 4, 47, 84, 91, 0, 12, 2, 1);
  box(T + 5, 48, 83, 90, 12, 19, 3, 1.2);
  box(T + 8, 53, T + 22, 85, 19, 23.5, 4, 1.5);
  mk("path", { d: open([P(44, 48, 19), P(44, 90, 19), P(44, 90, 12)]), class: "nf lo" }, g);
  box(84, 46, 87, 92, 0, 24, 1, 0.5);

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const o = clamp(sp.x, 0, 1);
    if (o === last) return;
    last = o;
    const w = lerp(CW, 9, o), z0 = WZ0 - 6, z1 = WZ1 + 7, spans = [[WX0 - 6, WX0 - 6 + w], [WX1 + 6 - w, WX1 + 6]];
    let d = "";
    spans.forEach(([x0, x1], k) => {
      const [a, i] = rings(x0, T + 1.5, x1, T + 3.5, 0.8, 0.4);
      put(cur[k], prism(P, front, a, i, z0, z1));
      for (const f of [1 / 3, 2 / 3]) { const x = lerp(x0, x1, f); d += seg(P(x, T + 3.5, z0 + 3), P(x, T + 3.5, z1 - 3)); }
    });
    folds.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let o = -1;
    if (p) { const [x, y] = unproj(C, p[0], p[1], 0); if (x >= 0 && x <= RW && y >= 0 && y <= RD) o = clamp(x / RW, 0, 1) * reach; }
    sp.t = o < 0 ? REST : o;
    read.textContent = o < 0 ? "rest" : Math.round((2 * CW - 2 * lerp(CW, 9, o)) * 1.5) + " cm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "hospicecare",
  means: "A quiet hospice room with a bed by a garden window: the pointer's place across the room draws the curtains open.",
  rules: [1, 3, 5, 8],
  range: [40, 100, 100],
  tour: [[120, 205], [223, 230], [300, 215], null],
  mount,
});
