/**
 * Customs scan: an articulated lorry parked on a yard, an officer's booth
 * beside it and a tall scanner portal straddling it on rails. The pointer
 * sets where along the lorry the portal stands; it rolls there on a spring,
 * and the crates in the part it has passed show on the trailer's side. At
 * rest it stands a third of the way, bright. The slider is how stiff it rolls.
 *
 * The pattern: a continuous position on one axis (spring); the hit is on the
 * yard's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 4, X1 = 128, HW = 13, REST = 44, PT = 62, PW = 9;
const LOAD = [[12, 12, 12], [26, 9, 20], [37, 14, 14], [53, 9, 24], [64, 13, 11], [79, 8, 18]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-4, -40, -5], [136, -40, -5], [-4, 34, -5], [136, 34, -5], [X0, -20, PT + 4], [116, -30, 34]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, 0.9), e = solid(par); put(e, prism(P, front, o, i, z0, z1)); return e; };
  const L = (list, par = g) => mk("path", { class: "nf lo", d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, par);
  const quad = (q, cls = "nf lo") => mk("path", { class: cls, d: poly(q.map((p) => P(...p))) }, g);
  const wheel = (x, y) => {
    const c = (yy, r) => Array.from({ length: 20 }, (_, j) => { const a = (j / 20) * Math.PI * 2; return P(x + r * Math.cos(a), yy, 5 + r * Math.sin(a)); });
    mk("path", { class: "sil", d: poly(hull([...c(y - 3, 5), ...c(y, 5)])) }, g);
    mk("path", { class: "nf lo", d: poly(c(y, 2.2)) }, g);
  };

  box(-4, -40, 136, 34, -5, 0, 10);
  for (const y of [-20, 22]) L([[[2, y - 1.5, 0], [132, y - 1.5, 0]], [[2, y + 1.5, 0], [132, y + 1.5, 0]]]);
  // the booth, at the far side by the cab: walls, window band, a flat roof oversailing them
  box(104, -37, 124, -25, 0, 25);
  quad([[124, -35, 11], [124, -27, 11], [124, -27, 21], [124, -35, 21]]);
  quad([[107, -25, 11], [115, -25, 11], [115, -25, 21], [107, -25, 21]]);
  box(101, -40, 127, -22, 25, 28);

  const farPost = solid(g);
  // the lorry: wheels, chassis, trailer, then the cab with its windscreen
  box(8, -10, 118, 10, 6, 10);
  box(8, -12, 92, 12, 10, 47, 2);
  const load = mk("path", { class: "nf lo" }, g), edge = mk("path", { class: "nf" }, g);
  for (const x of [18, 30, 82, 112]) wheel(x, 12);
  const roof = [[97, -11], [97, 11], [112, -11], [112, 11]].map(([x, y]) => [x, y, 38]);
  const foot = [[97, -11], [97, 11], [121, -11], [121, 11]];
  mk("path", { class: "sil", d: poly(hull([...roof, ...foot.map(([x, y]) => [x, y, 20]), ...foot.map(([x, y]) => [x, y, 7])].map((p) => P(...p)))) }, g);
  mk("path", { class: "nf lo", d: open([[98, 11, 37], [112, 11, 37.4], [121, 11, 20], [121, 11, 8]].map((p) => P(...p))) }, g);
  quad([[113.6, -9, 35], [113.6, 9, 35], [119.6, 9, 23], [119.6, -9, 23]]);
  quad([[101, 11, 22], [116, 11, 22], [110.5, 11, 33], [101, 11, 33]]);
  L([[[121, -8, 12], [121, 8, 12]], [[121, -8, 15], [121, 8, 15]]]);
  wheel(112, 12);

  const beam = solid(g), nearPost = solid(g), panel = mk("path", { class: "nf lo" }, g);
  for (const e of [farPost, beam, nearPost]) e.sil.classList.add("hi");
  const px = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(x) {
    if (x === last) return;
    last = x;
    const part = (e, y0, y1, z0, z1) => { const [o, i] = rings(x - PW, y0, x + PW, y1, 1.5, 0.9); put(e, prism(P, front, o, i, z0, z1)); };
    part(farPost, -24, -16, 0, PT); part(beam, -24, 18, PT - 9, PT); part(nearPost, 18, 26, 0, PT);
    panel.setAttribute("d", [8, 46].map((z) => seg(P(x - PW + 3, 26, z), P(x + PW - 3, 26, z))).join("") + seg(P(x, 26, 8), P(x, 26, 46)));
    // what has been scanned so far
    const to = clamp(x, 10, 90);
    load.setAttribute("d", LOAD.filter((q) => q[0] + q[1] <= to + 2).map(([a, w, h]) => poly([P(a, 12, 13), P(a + w, 12, 13), P(a + w, 12, 13 + h), P(a, 12, 13 + h)]) + seg(P(a, 12, 13 + h / 2), P(a + w, 12, 13 + h / 2))).join(""));
    edge.setAttribute("d", "");
  }
  const B = register(stage, (dt) => { const m = stepS(px, dt); draw(px.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let x = null;
    if (p) { const q = unproj(C, p[0], p[1], 24), w = (q[0] - q[1]) + 12; if (w > -26 && w < 166 && q[1] > -60 && q[1] < 70) x = clamp(w, X0 + PW, X1 - PW); }
    px.t = x ?? REST;
    read.textContent = x === null ? "rest" : ((x - X0) / 8).toFixed(1) + " m";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { px.k = 100 * v; px.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "customsyard",
  means: "A lorry under a customs scanner: the portal rolls along it to the pointer, and the load it has passed shows through.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[105, 124], [226, 201], [262, 219], null],
  mount,
});
