/**
 * Rice puffing cannon: a sealed iron drum lying on two posts over a brazier,
 * hooped twice, with a seam along it and a latch lever on its lid. The
 * pointer, moving across the cannon, turns the drum over the fire, and near
 * the end of its reach the lid lever swings open. At rest the drum lies
 * still and the brazier's rim is bright. The slider is the reach.
 *
 * The pattern: one continuous value on a spring, read from the pointer's
 * screen x over the machine's fixed rest box; a rotated cylinder hull.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 6, X1 = 46, YC = 16, ZC = 30, R = 11, TURNS = 1.25;
const seen = (a) => 0.61 * Math.cos(a) + 0.5 * Math.sin(a) > 0;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 100;
  const C = Cam(45, 0.5, 3.3);
  const PTS = [[0, 2, 0], [52, 30, 0], [52, 2, 0], [0, 30, 0], [X0, YC, ZC + R], [X1, YC, ZC + R], [X1 + 3, YC - 17, ZC], [X1 + 3, YC, ZC + 17]];
  fit(C, PTS, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ring = (x, r, n = 40) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(x, YC + r * Math.cos(a), ZC + r * Math.sin(a)); });
  const arc = (x, r) => { const pts = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2 - 0.69; if (seen(a)) pts.push(P(x, YC + r * Math.cos(a), ZC + r * Math.sin(a))); } return open(pts); };

  box(0, 2, 52, 30, 5, 1.5, 0, 4);
  box(8, 13, 12, 19, 1.5, 0.6, 4, ZC);
  // the brazier, with a few flames standing in it
  const braz = box(16, 6, 36, 26, 4, 1.2, 4, 14);
  const flames = [[20, 12], [25, 18], [30, 11], [27, 21]].map(([x, y]) => open([P(x - 2, y, 14), P(x, y, 19), P(x + 2, y, 14)])).join("");
  mk("path", { class: "nf lo", d: flames }, braz.g);
  box(40, 13, 44, 19, 1.5, 0.6, 4, ZC);
  // the drum: a cylinder lying along x, its near cap facing the viewer
  const drum = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(ring(X0, R).concat(ring(X1, R)))) }, drum);
  mk("path", { class: "nf lo", d: poly(ring(X1, R)) + arc(X0 + 9, R) + arc(X1 - 9, R) }, drum);
  const seam = mk("path", { class: "nf lo" }, drum);
  mk("path", { d: poly(ring(X1 + 0.5, 2.2, 16)) }, drum);
  const lever = mk("path", { class: "sil" }, g);

  function draw(t) {
    const th = 0.5 + t * TURNS * Math.PI * 2, at = (a, x, r) => P(x, YC + r * Math.cos(a), ZC + r * Math.sin(a));
    seam.setAttribute("d", seen(th) ? seg(at(th, X0 + 1, R), at(th, X1 - 1, R)) : "");
    const ph = th + clamp((t - 0.7) / 0.3, 0, 1) * 1.3, w = 1.6, pts = [];
    for (const x of [X1 + 1, X1 + 3]) for (const [r, s] of [[0, w], [0, -w], [R + 5, w + 0.6], [R + 5, -w - 0.6]]) {
      pts.push(P(x, YC + r * Math.cos(ph) - s * Math.sin(ph), ZC + r * Math.sin(ph) + s * Math.cos(ph)));
    }
    lever.setAttribute("d", poly(hull(pts)));
  }
  const sp = spring(0);
  let last = 0;
  draw(0);
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (sp.x !== last) { last = sp.x; draw(clamp(sp.x, 0, 1)); }
    return m;
  });
  bag.add(B.unregister);

  // the hit: the pointer's screen x across the cannon's rest box
  const sc = PTS.map((p) => P(...p)), xs = sc.map((p) => p[0]), ys = sc.map((p) => p[1]);
  const SX0 = Math.min(...xs), SX1 = Math.max(...xs), SY0 = Math.min(...ys), SY1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < SX0 - 10 || sx > SX1 + 10 || sy < SY0 - 10 || sy > SY1 + 10) return -1;
    return clamp((sx - SX0) / (SX1 - SX0), 0, 1);
  }
  function set(t) {
    sp.t = t < 0 ? 0 : t * reach;
    braz.sil.classList.toggle("hi", t < 0);
    lever.classList.toggle("hi", t >= 0);
    read.textContent = t < 0 ? "rest" : Math.round(sp.t * 10) + " bar";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "ricepuffer",
  means: "A rice puffing cannon: the pointer turns the drum over the fire, and at full reach the lid lever swings open.",
  rules: [1, 3, 5, 8],
  range: [30, 80, 100],
  tour: [[130, 180], [200, 96], [280, 200], null],
  mount,
});
