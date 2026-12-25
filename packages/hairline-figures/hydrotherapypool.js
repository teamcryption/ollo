/**
 * Hydrotherapy pool: a tiled pool sunk in its deck, with steps and handrails
 * at one end, a pair of walking bars standing in the water and a chair hoist
 * on the far side. The pointer is the hoist's lever: lower on the drawing
 * lowers the chair into the water, and rings spread from it. At rest the chair
 * hangs over the water, its seat bright. The slider is how deep it may go.
 *
 * The pattern: a continuous height (a spring); the hit is the pointer's own
 * screen height, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The kit: boxes, drums, flat panels and padded bars, all rounded, all opaque. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const boxd = (s, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const box = (to, ...q) => boxd(solid(to), ...q);
  const drum = (to, x, y, R, z0, z1) => {
    const s = solid(to);
    put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1));
    return s;
  };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const path = (pts) => open(pts.map((q) => P(...q)));
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: path(pts) }, to);
  const face = (to, pts, r = 1, cls = "") => mk("path", { class: cls, d: poly(fillet(pts.map((q) => P(...q)), pts.map(() => r * S), 4)) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 18).map((q) => [a + q.u, b + q.v]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const pad = (to, pts, r, cls = "sil") => mk("path", { class: cls, d: bar(pts, r) }, to);
  return { P, front, at, boxd, box, drum, onX, onY, path, line, face, bar, pad };
}
const S = 1.72, X0 = -56, X1 = 56, Y0 = -30, Y1 = 42, WZ = -6, K = 1.2247, REST = 25, TOP = 28, CX = 22, CY = -8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-70, 56, -20], [70, 56, -20], [70, -56, -20], [-70, -56, 0], [CX, -42, 84]], 200, 164);
  const { P, boxd, box, path, line, pad } = kit(C, S);
  const g = mk("g", {}, svg);
  let deep = value;

  // the deck, its tiled edge, and the pool sunk in it
  box(g, -70, -56, 70, 56, -20, 0, 4);
  for (let x = -56; x <= 56; x += 14) line(g, [[x, 56, -2], [x, 56, -18]]);
  for (let y = -42; y <= 42; y += 14) line(g, [[70, y, -2], [70, y, -18]]);
  line(g, [[-68, 56, -10], [68, 56, -10]]); line(g, [[70, 54, -10], [70, -54, -10]]);
  const flat = (ring, z) => poly(ring.map((q) => P(q.u, q.v, z)));
  mk("path", { d: flat(rrect(X0 - 4, Y0 - 4, X1 + 4, Y1 + 4, 5, 8), 0) }, g);
  mk("path", { class: "sil", d: flat(rrect(X0, Y0, X1, Y1, 2, 6), 0) }, g);
  // the far walls down to the waterline, tiled, as far as the near rim lets them be seen
  const s = K * -WZ;
  line(g, [[X0, Y1 - s, WZ], [X0, Y0, WZ], [X1 - s, Y0, WZ]], "nf");
  for (let x = X0 + 8; x < X1 - 4; x += 8) line(g, [[x, Y0, -0.6], [x, Y0, WZ]]);
  for (let y = Y0 + 8; y < Y1 - 8; y += 8) line(g, [[X0, y, -0.6], [X0, y, WZ]]);

  // the steps going down from the far end, and their two handrails
  for (const [w, z] of [[24, -4.4], [16, -2.6], [8, -0.8]]) box(g, X0 + 0.4, 4, X0 + w, 30, WZ, z, 1);
  for (const y of [4, 30]) {
    const r = [[X0 - 9, y, 0], [X0 - 9, y, 18], [X0 - 5, y, 22], [X0 + 4, y, 22], [X0 + 22, y, 9], [X0 + 25, y, 5], [X0 + 25, y, WZ]];
    for (let i = 1; i < r.length; i++) pad(g, [r[i - 1], r[i]], 0.9);
  }

  // the hoist: foot and mast; the rings on the water lie under the chair
  box(g, CX - 12, -54, CX + 12, -37, 0, 5, 3);
  box(g, CX - 5, -50, CX + 5, -41, 5, 80, 2);
  line(g, [[CX, -41, 10], [CX, -41, 76]], "nf");
  const ripple = [0, 1, 2, 3].map(() => mk("path", { class: "nf" }, g));
  const lift = mk("g", {}, g);
  const car = solid(lift), arm = solid(lift), back = solid(lift), slot = mk("path", { class: "nf lo" }, lift);
  const a1 = solid(lift), seat = solid(lift), shin = solid(lift), foot = solid(lift), a2 = solid(lift);

  // the walking bars: two rails on posts in the water, nearer than the chair
  for (const y of [22, 35]) {
    for (const x of [-18, 12, 42]) pad(g, [[x, y, WZ], [x, y, 12]], 1);
    pad(g, [[-26, y, 13], [48, y, 13]], 1.6);
  }

  const z = spring(REST), low = () => lerp(-12, -26, deep);
  let last = NaN;
  /** A box of the chair, kept only above the waterline. */
  const wetBox = (sol, x0, y0, x1, y1, a, b, r) => {
    if (b > WZ + 0.3) boxd(sol, x0, y0, x1, y1, Math.max(a, WZ), b, r);
    else { sol.sil.setAttribute("d", ""); sol.cr.setAttribute("d", ""); }
  };
  function draw() {
    if (z.x === last) return;
    last = z.x;
    const h = last;
    boxd(car, CX - 7, -51, CX + 7, -38, h + 27, h + 39, 2);
    boxd(arm, CX - 3, -38, CX + 3, CY - 11, h + 30, h + 36, 1.5);
    wetBox(back, CX - 13, CY - 12, CX + 13, CY - 7, h, h + 38, 2);
    wetBox(a1, CX - 15, CY - 8, CX - 11, CY + 11, h + 13, h + 17, 1.8);
    wetBox(seat, CX - 13, CY - 7, CX + 13, CY + 14, h, h + 6, 3);
    wetBox(shin, CX - 8, CY + 11, CX + 8, CY + 14, h - 12, h, 1);
    wetBox(foot, CX - 10, CY + 11, CX + 10, CY + 23, h - 15, h - 12, 2);
    wetBox(a2, CX + 11, CY - 8, CX + 15, CY + 11, h + 13, h + 17, 1.8);
    slot.setAttribute("d", h + 8 > WZ ? path([[CX - 9, CY - 7, h + 26], [CX + 9, CY - 7, h + 26]]) : "");
    const wet = clamp((WZ + 15 - h) / 16, 0, 1);
    ripple.forEach((p, i) => {
      const m = wet * (4 + i * 6);
      p.setAttribute("d", wet < 0.04 ? "" : flat(rrect(CX - 15 - m * 1.8, Math.max(Y0 + 2, CY - 12 - m * 0.5), Math.min(X1 - 9, CX + 15 + m * 0.9), CY + 15 + m * 1.15, 12, 8), WZ));
      p.setAttribute("class", i > 2 ? "nf lo" : "nf");
    });
  }
  const B = register(stage, (dt) => { const m = stepS(z, dt); draw(); return m; });
  bag.add(B.unregister);
  for (const q of [seat, back]) q.sil.classList.add("hi");

  let over = null;
  function aim() {
    z.t = over === null ? REST : lerp(TOP, low(), over);
    read.textContent = over === null ? "rest" : Math.round((z.t - low()) * 4) + " cm";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, { move: (p) => { over = clamp((p[1] - 80) / 115, 0, 1); aim(); }, leave: () => { over = null; aim(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { deep = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "hydrotherapypool",
  means: "A hydrotherapy pool: the chair hoist lowers its seat into the water as the pointer moves down, and rings spread.",
  rules: [1, 3, 5, 8],
  range: [0, 0.6, 1],
  tour: [[230, 110], [215, 160], [190, 205], null],
  mount,
});
