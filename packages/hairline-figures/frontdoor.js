/**
 * Front door: a panelled door with a letterbox and a knob, in a surround under
 * a gabled canopy, at the top of three steps. The pointer opens it: the nearer
 * it comes to the doorway the wider the door swings on its left hinge. At rest
 * the door is on the latch, a little open and bright. The slider is how far it
 * may open.
 *
 * The pattern: one part on one spring; the hit is read on the wall's front
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 36, D = 9, H = 90, X0 = -17, X1 = 15, LW = X1 - X0, Z0 = 12, Z1 = 64, T = 2.6, REST = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-W - 4, -4, -3], [W + 4, -4, 0], [-W - 4, 46, 0], [W + 4, 46, -3], [-W, 0, H], [W, 0, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const rd = (pts, r) => fillet(pts, pts.map(() => r), 4);
  const line = (d, cls) => mk("path", { d, class: "nf " + cls }, g);
  const face = (pts, cls, r = 1.2) => mk("path", { d: poly(rd(pts.map((q) => P(...q)), r)), class: cls }, g);
  const box = (x0, y0, z0, x1, y1, z1, r = 1.4, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  box(-W - 4, -4, -3, W + 4, 46, 0, 4, 1.6);
  box(-W, 0, 0, W, D, H, 1.6, 1);
  // a few bricks on the wall's face and its end
  let bricks = "";
  for (const [x, z] of [[-33, 78], [-28, 72], [-33, 30], [-30, 24], [26, 82], [23, 76], [26, 40], [28, 34], [25, 28]]) bricks += poly([[x, z], [x + 6, z], [x + 6, z + 4], [x, z + 4]].map(([a, b]) => P(a, D, b)));
  line(bricks, "lo");

  // the surround, the opening, and the jamb and floor seen through it
  face([[X0 - 4.5, D, 0], [X1 + 4.5, D, 0], [X1 + 4.5, D, Z1 + 4.5], [X0 - 4.5, D, Z1 + 4.5]], "lo");
  face([[X0, D, Z0], [X1, D, Z0], [X1, D, Z1], [X0, D, Z1]], "", 0.6);
  line(seg(P(X0, D, Z0), P(X0, 0, Z0)) + open([P(X0 + 0.2, 0, Z1 - 7.4), P(X0 + 0.2, 0, Z0), P(X1 - 9, 0, Z0)]), "lo");
  // three steps, the top one a landing; then a potted bush beside them
  for (let k = 0; k < 3; k++) {
    const y1 = D + 10 + k * 7, z = Z0 - k * 4;
    box(X0 - 7, D, 0, X1 + 7, y1, z, 1.2, 1);
  }
  const disc = (x, y, r) => circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  const leaf = solid(g), marks = mk("path", {}, leaf.g);

  // the canopy: its front beam and gable, its right roof plane with tile courses
  const CX = (X0 + X1) / 2, HW = 23, YC = D + 17, ZC = 75, ZT = 90;
  face([[CX - HW, YC, ZC - 4], [CX + HW, YC, ZC - 4], [CX + HW, YC, ZC], [CX, YC, ZT], [CX - HW, YC, ZC]], "sil", 1);
  face([[CX + HW, YC, ZC - 4], [CX + HW, D, ZC - 4], [CX + HW, D, ZC], [CX + HW, YC, ZC]], "sil", 0.8);
  face([[CX - HW + 7, YC, ZC], [CX + HW - 7, YC, ZC], [CX, YC, ZT - 4.6]], "nf lo", 1);
  face([[CX + HW + 1, YC + 1, ZC], [CX, YC + 1, ZT + 0.6], [CX, D, ZT + 0.6], [CX + HW + 1, D, ZC]], "sil", 1);
  let tl = "";
  for (const f of [0.25, 0.5, 0.75]) { const x = CX + f * (HW + 1), z = ZT + 0.6 + f * (ZC - ZT - 0.6); tl += seg(P(x, YC + 0.4, z), P(x, D + 0.6, z)); }
  line(tl, "lo");

  // the pot in the near corner
  const px = 30, py = 28, rim = disc(px, py, 5.4), foot = disc(px, py, 3.9);
  put(solid(g), { sil: poly(hull(foot.map((q) => P(q.u, q.v, 0)).concat(rim.map((q) => P(q.u, q.v, 10))))), crease: poly(disc(px, py, 4.4).map((q) => P(q.u, q.v, 10))) });
  const cone = disc(px, py, 5).map((q) => P(q.u, q.v, 11)).concat(circ(1.6, 16).map((q) => P(px + q.u, py + q.v, 33)));
  mk("path", { d: poly(hull(cone)), class: "sil" }, g);
  const swirl = [];
  for (let k = 0; k <= 60; k++) { const f = k / 60, a = f * Math.PI * 7 + 2.4, r = 5 - 3.4 * f; if (Math.cos(a) + Math.sin(a) > -0.1) swirl.push([k, P(px + r * Math.cos(a), py + r * Math.sin(a), 11 + 22 * f)]); }
  let sw = "", cur = [];
  swirl.forEach(([k, q], i) => { if (i && k !== swirl[i - 1][0] + 1) { if (cur.length > 2) sw += open(cur); cur = []; } cur.push(q); });
  line(sw + (cur.length > 2 ? open(cur) : ""), "lo");

  const sp = spring(REST);
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 0.02) return;
    drawn = sp.x;
    const a = (sp.x * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
    const L = (u, z, o) => P(X0 + dx * u + nx * o, D + dy * u + ny * o, z);
    const pts = [];
    for (const u of [0.2, LW - 0.2]) for (const z of [Z0 + 0.4, Z1]) for (const o of [0, T]) pts.push(L(u, z, o));
    const o = nx + ny > 0 ? T : 0, um = LW / 2, zl = Z0 + 22;
    const rect = (a0, b0, a1, b1) => poly([[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([u, z]) => L(u, z, o)));
    put(leaf, {
      sil: poly(rd(hull(pts), 1)),
      crease: rect(4, Z0 + 4, um - 1.6, zl - 4) + rect(um + 1.6, Z0 + 4, LW - 4, zl - 4) + rect(4, zl + 7, um - 1.6, Z1 - 4) + rect(um + 1.6, zl + 7, LW - 4, Z1 - 4),
    });
    marks.setAttribute("d", rect(um - 6, zl - 0.4, um + 6, zl + 3.4) + poly(circ(1.5, 16).map((q) => L(LW - 3 + q.u, zl + 1.5 + q.v, o))));
  }

  const B = register(stage, (d) => { const m = stepS(sp, d); draw(); return m; });
  bag.add(B.unregister);

  let at = null;
  function retarget() {
    sp.t = at ? max * clamp(1.3 - Math.hypot(at[0], (at[1] - 36) * 0.7) / 52, 0.2, 1) : REST;
    leaf.sil.classList.add("hi");
    read.textContent = at ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  // the pointer on the wall's front plane, y = D
  const onFront = ([sx, sy]) => {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const x = ((sx - C.ox) / C.S + D * s) / c, Y = x * s + D * c;
    return [x, (Y * C.k - (sy - C.oy) / C.S) / zf];
  };
  bag.add(pointer(stage, { move: (p) => { at = onFront(p); retarget(); }, leave: () => { at = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "frontdoor",
  means: "A panelled front door under a gabled canopy: the nearer the pointer comes to the doorway, the wider it opens.",
  rules: [1, 3, 5, 8],
  range: [75, 106, 112],
  tour: [[219, 168], [163, 151], [245, 205], null],
  mount,
});
