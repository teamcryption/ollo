/**
 * Potometer: a leafy shoot sealed in a round flask, a glass capillary running
 * out of the flask along a graduated board, and one air bubble in it. The
 * pointer is where along the capillary the bubble should be: it travels
 * there on a spring. At rest the bubble sits a little way out, bright.
 * The slider is the spring.
 *
 * The pattern: a continuous position along one line; the hit is the pointer
 * on a fixed plane through the capillary.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid, circ,
} = HL;

const TY = -2, TZ = 13, TR = 3.6, X0 = -12, X1 = 46, REST = 4, FX = -32;
const xr = (P, x, r, n = 24) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, TY + r * Math.cos(t), TZ + r * Math.sin(t)); });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-48, -14, 0], [54, 10, 0], [54, -14, 0], [-48, 10, 0], [FX, -1, 70], [FX - 12, -1, 60], [FX + 12, -1, 60]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-48, -14, 54, 10, 5, 1.4);
  const board = solid(g);
  put(board, prism(P, front, br, bi, 0, 4));
  const ticks = [];
  for (let k = 0; k <= 29; k++) { const x = X0 + k * 2; ticks.push(seg(P(x, 9, 4), P(x, k % 5 ? 6.5 : 4, 4))); }
  mk("path", { class: "nf lo", d: ticks.join("") }, board.g);
  // the flask: a round body, a neck and its stopper
  const fl = rrectRing(P, FX, -1);
  mk("path", { class: "sil", d: fl.body }, g);
  mk("path", { class: "nf lo", d: fl.crease }, g);
  const [nr, ni] = rings(FX - 4.5, -5.5, FX + 4.5, 3.5, 4.5, 1);
  put(solid(g), prism(P, front, nr, ni, 28, 36));
  const [sr, si] = rings(FX - 5.5, -6.5, FX + 5.5, 4.5, 5.5, 1.2);
  put(solid(g), prism(P, front, sr, si, 36, 40));
  // the shoot out of the stopper
  mk("path", { class: "nf sil", d: open([[FX, -1, 40], [FX + 1, -1, 52], [FX - 1, -1, 64], [FX, -1, 70]].map((p) => P(...p))) }, g);
  const leaf = (z, s) => poly([[0, 0], [4, 3], [9, 3.4], [12, 0], [8, -2], [3, -2]].map(([u, v]) => P(FX + u * s * 0.7, -1 - u * s * 0.7, z + v + u * 0.3)));
  mk("path", { class: "sil", d: leaf(48, 1) + leaf(56, -1) + leaf(64, 1) }, g);
  // two clamps, then the capillary over them
  for (const x of [6, 34]) { const [cr, ci] = rings(x - 3, TY - 4, x + 3, TY + 4, 1.5, 0.6); put(solid(g), prism(P, front, cr, ci, 4, TZ)); }
  const rider = solid(g);
  mk("path", { class: "sil", d: poly(hull(xr(P, -24, TR).concat(xr(P, X1 + 2, TR)))) }, g);
  mk("path", { class: "nf lo", d: poly(xr(P, X1 + 2, TR - 1.2)) }, g);
  const bub = mk("path", { class: "nf hi" }, g);
  const bx = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    if (bx.x === last) return;
    last = bx.x;
    bub.setAttribute("d", poly(hull(xr(P, bx.x - 5, TR - 1, 16).concat(xr(P, bx.x + 5, TR - 1, 16)))));
    const [rr, ri] = rings(bx.x - 5, TY - 8, bx.x + 5, TY + 11, 2, 0.8);
    put(rider, prism(P, front, rr, ri, 4, 8));
  }
  const B = register(stage, (dt) => { const m = stepS(bx, dt); draw(); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ);
    if (Math.abs(y - TY) > 24 || x < X0 - 14 || x > X1 + 12) return null;
    return clamp(x, X0, X1 - 6);
  }
  function set(x) {
    bx.t = x === null ? REST : x;
    read.textContent = x === null ? "rest" : Math.round(x - X0) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return {
    set: (v) => { bx.k = 100 * v; bx.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

/** The flask's round body: a sphere's outline and its equator, seen from the camera. */
function rrectRing(P, cx, cy) {
  const pts = [], eq = [], R = 13, cz = 16;
  for (let i = 0; i < 36; i++) {
    const t = (i / 36) * Math.PI * 2;
    for (const z of [-0.6, 0, 0.6, 0.95]) { const rr = R * Math.sqrt(1 - z * z); pts.push(P(cx + rr * Math.cos(t), cy + rr * Math.sin(t), cz + R * z)); }
    eq.push(P(cx + R * Math.cos(t), cy + R * Math.sin(t), cz));
  }
  pts.push(P(cx, cy, cz - R), P(cx, cy, cz + R));
  return { body: poly(hull(pts)), crease: open(eq.filter((_, i) => i <= 9 || i >= 27)) };
}

hairline({
  name: "potometer",
  means: "A potometer: the air bubble in the capillary from the shoot's flask travels along the scale toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[267, 232], [196, 196], [236, 216], null],
  mount,
});
