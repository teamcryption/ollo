/**
 * French doors: an arched opening in a garden wall with a fanlight, two glazed
 * leaves, a step down to the patio and a clipped bush in a pot at each side.
 * The pointer opens the leaves: the nearer it is to the doorway the wider they
 * swing, and the leaf on its side leads and is bright. At rest one leaf is
 * ajar. The slider is how far they may open.
 *
 * The pattern: a continuous answer (a spring per leaf); the hit is read on the
 * wall's front plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 44, D = 9, H = 88, LW = 23, Z0 = 7, Z1 = 58, RISE = 21, T = 2.2;
const REST = [30, 9];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.12);
  fit(C, [[-W - 4, -4, 0], [W + 4, -4, 0], [-W - 4, 46, 0], [W + 4, 46, 0], [-W, 0, H], [W, 0, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const rd = (pts, r) => fillet(pts, pts.map(() => r), 4);
  const line = (d, cls) => mk("path", { d, class: "nf " + cls }, g);
  const box = (x0, y0, z0, x1, y1, z1, r = 1.4, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const el = solid(g); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const F = (x, z, y = D) => P(x, y, z);

  box(-W - 4, -4, -3, W + 4, 46, 0, 4, 1.6);
  let pave = "";
  for (const x of [-32, -10.7, 10.7, 32]) pave += seg(P(x, 11, 0), P(x, 44, 0));
  for (const y of [22, 33]) pave += seg(P(-W - 1, y, 0), P(W + 1, y, 0));
  line(pave, "lo");
  box(-W, 0, 0, W, D, H - 4, 1.4, 1);
  box(-W - 2, -1.5, H - 4, W + 2, D + 2, H, 1.4, 1);

  // the opening: an elliptical head over a square doorway
  const arch = (a, b, n = 28) => Array.from({ length: n + 1 }, (_, k) => { const t = Math.PI * (k / n); return [a * Math.cos(t), Z1 + b * Math.sin(t)]; });
  const hole = (o) => [[-LW - o, Z0], ...arch(LW + o, RISE + o).reverse(), [LW + o, Z0]].map(([x, z]) => F(x, z));
  mk("path", { d: poly(hole(3)), class: "lo" }, g);
  mk("path", { d: poly(hole(0)) }, g);
  line(seg(F(-LW, Z0), F(-LW, Z0, 1)) + open([F(-LW + 0.2, Z1 - 7, 1), F(-LW + 0.2, Z0, 1), F(LW - 8, Z0, 1)]), "lo");
  // the fanlight over its transom, and its bars
  mk("path", { d: poly(arch(LW, RISE).map(([x, z]) => F(x, z))) }, g);
  mk("path", { d: poly(arch(LW - 2.4, RISE - 3).map(([x, z]) => F(x, z + 1.2))), class: "nf lo" }, g);
  let fan = open(arch(8, 7).map(([x, z]) => F(x, z + 1.2)));
  for (const a of [36, 72, 108, 144]) { const t = (a * Math.PI) / 180; fan += seg(F(8 * Math.cos(t), Z1 + 1.2 + 7 * Math.sin(t)), F((LW - 2.4) * Math.cos(t), Z1 + 1.2 + (RISE - 3) * Math.sin(t))); }
  line(fan, "lo");
  // the step, and a pot at each side
  box(-LW - 5, D, 0, LW + 5, D + 8, Z0 / 2 + 2, 1.2, 1);
  const disc = (x, y, r) => circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const pot = (x, y) => {
    const el = solid(g), rim = disc(x, y, 5.6), foot = disc(x, y, 4);
    put(el, { sil: poly(hull(foot.map((q) => P(q.u, q.v, 0)).concat(rim.map((q) => P(q.u, q.v, 10))))), crease: poly(disc(x, y, 4.6).map((q) => P(q.u, q.v, 10))) });
    const [cx, cy] = P(x, y, 18), R = 7.4 * C.S;
    const ball = circ(R, 48).map((q) => [cx + q.u, cy + q.v]);
    mk("path", { d: poly(ball), class: "sil" }, g);
    const tuft = [[-7, -5], [2, -9], [7, -1], [-2, 0], [-8, 5], [4, 7]].map(([u, v]) => open([[cx + u - 2, cy + v + 1.2], [cx + u, cy + v - 1], [cx + u + 2, cy + v + 1.2]])).join("");
    line(tuft, "lo");
  };
  pot(-36.5, 18);
  const leaves = [1, -1].map((s, i) => ({ s, hx: -s * LW, el: solid(g), sp: spring(REST[i]), drawn: NaN }));
  pot(37, 20);

  function draw(l) {
    if (Math.abs(l.sp.x - l.drawn) < 0.02) return;
    l.drawn = l.sp.x;
    const a = (l.sp.x * Math.PI) / 180, dx = l.s * Math.cos(a), dy = Math.sin(a), nx = -l.s * Math.sin(a), ny = Math.cos(a);
    const L = (u, z, o) => P(l.hx + dx * u + nx * o, D + dy * u + ny * o, z);
    const pts = [];
    for (const u of [0.2, LW - 0.2]) for (const z of [Z0, Z1]) for (const o of [0, T]) pts.push(L(u, z, o));
    const o = nx + ny > 0 ? T : 0, u0 = 3.2, u1 = LW - 3.2, um = LW / 2, z0 = Z0 + 14, z1 = Z1 - 3;
    const rect = (a0, b0, a1, b1) => poly([[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([u, z]) => L(u, z, o)));
    let d = rect(u0, z0, u1, z1) + rect(u0, Z0 + 3, u1, Z0 + 11) + seg(L(um, z0, o), L(um, z1, o));
    for (const k of [1, 2]) { const z = z0 + (k * (z1 - z0)) / 3; d += seg(L(u0, z, o), L(u1, z, o)); }
    put(l.el, { sil: poly(rd(hull(pts), 1)), crease: d });
  }

  const B = register(stage, (d) => {
    let m = false;
    for (const l of leaves) { if (stepS(l.sp, d)) m = true; draw(l); }
    return m;
  });
  bag.add(B.unregister);

  let at = null;
  function retarget() {
    let lead = 0;
    if (at) {
      lead = at[0] < 0 ? 0 : 1;
      const f = clamp(1.3 - Math.hypot(at[0], (at[1] - 32) * 0.7) / 58, 0.12, 1);
      leaves.forEach((l, i) => { l.sp.t = max * f * (i === lead ? 1 : 0.84); });
    } else leaves.forEach((l, i) => { l.sp.t = REST[i]; });
    leaves.forEach((l, i) => l.el.sil.classList.toggle("hi", i === lead));
    read.textContent = at ? Math.round(leaves[lead].sp.t) + "°" : "rest";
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
  name: "frenchdoors",
  means: "French doors under a fanlight: both glazed leaves swing open onto the patio as the pointer nears them.",
  rules: [1, 3, 5, 8],
  range: [75, 104, 112],
  tour: [[206, 170], [230, 182], [152, 147], null],
  mount,
});
