/**
 * Icebreaker: a polar ship with a raked bow, a deckhouse, a bridge and a
 * funnel, lying in a channel it has cut through a slab of sea ice. The pointer
 * pushes it on: the further ahead it is, the further the ship drives, the bow
 * riding up onto the plate, and the ice ahead cracks along the ship's line
 * into floes that part to either side, those nearest the bow first. At rest
 * the bow has just nosed in and the first floes have split, the hull bright.
 * The slider is how far the ship may drive.
 *
 * The pattern: one continuous value (spring) with a falloff along the path;
 * the hit is on the ice's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, proj, rings, run, rad, spring, stepS, unproj, lerp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const US = -42, BOW = 36, REST = 4, XF = [26, 42, 60, 76, 92], XN = [26, 45, 58, 77, 92];
function plan(us, ub, w, n = 48) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    pts.push(c >= 0 ? [ub * c, w * s * Math.pow(Math.abs(s), c * 0.7)] : [us * Math.pow(-c, 0.3), w * Math.sign(s) * Math.pow(Math.abs(s), 0.4)]);
  }
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv) || 1;
    return { u: p[0], v: p[1], nu: dv / l, nv: -du / l };
  });
}
const turn = (ring, a, cx, cy, dx, dy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + dx + (q.u - cx) * c - (q.v - cy) * s, v: cy + dy + (q.u - cx) * s + (q.v - cy) * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let D = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-54, -34, 0], [94, -46, 0], [94, 46, 0], [-54, 34, 0], [-30, 0, 40], [30, 0, 44]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const slab = (x0, y0, x1, y1) => { const [a, b] = rings(x0, y0, x1, y1, 3, 1); put(solid(g), { sil: poly(hull(a.map((q) => P(q.u, q.v, 0)).concat(a.map((q) => P(q.u, q.v, 3))))), crease: open(run(b, front).map((q) => P(q.u, q.v, 3))) }); };
  const floe = (xs, k, sgn) => {
    const [x0, x1] = [xs[k] + 0.6, xs[k + 1] - 0.6], [y0, y1] = sgn < 0 ? [[-30, -27, -32, -25][k], -0.6] : [0.6, [28, 32, 26, 30][k]];
    const [a, b] = rings(x0, y0, x1, y1, 3, 1);
    return { x0, x1, sgn, k, a, b, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, s: solid(g) };
  };
  slab(-54, -32, 24, -16.6);
  const floes = [];
  for (let k = 0; k < 4; k++) floes.push(floe(XF, k, -1));
  const ship = mk("g", {}, g), parts = [0, 1, 2, 3].map(() => solid(ship));
  parts[0].sil.classList.add("hi");
  slab(-54, 16.6, 24, 32);
  for (let k = 0; k < 4; k++) floes.push(floe(XN, k, 1));

  const foot = plan(-38, 18, 8), deck = plan(US, BOW, 13), inner = plan(US + 1.6, BOW - 2.4, 11.4);
  const [sr, si] = rings(-35, -10, -12, 10, 3, 1.2), [br, bi] = rings(-18, -11.5, -9, 11.5, 2, 1);
  const fr = circ(4, 24).map((q) => ({ ...q, u: q.u - 28 })), fi = circ(3.2, 24).map((q) => ({ ...q, u: q.u - 28 }));
  const adv = spring(REST);
  let last = NaN;
  function draw(d) {
    if (Math.abs(d - last) < 0.01) return;
    last = d;
    const bx = BOW + d, th = Math.tan(rad(6) * clamp((bx - 26) / 12, 0, 1));
    const T = (q, z) => P(q.u + d, q.v, z + (q.u - US) * th);
    const body = (s, f, zf, t, zt, i) => put(s, { sil: poly(hull(f.map((q) => T(q, zf)).concat(t.map((q) => T(q, zt))))), crease: i ? open(run(i, front).map((q) => T(q, zt))) : "" });
    body(parts[0], foot, 0, deck, 13, inner);
    body(parts[1], sr, 13, sr, 25, si);
    body(parts[2], fr, 25, fr, 36, fi);
    body(parts[3], br, 25, br, 31, bi);
    for (const f of floes) {
      // each floe parts once the bow comes near it: out from the ship's line, turning a little
      const c = clamp((bx - f.x0 + 4) / (f.x1 - f.x0 + 14), 0, 1), a = f.sgn * c * (f.k % 2 ? -0.1 : 0.14);
      const A = turn(f.a, a, f.cx, f.cy, c * 3, f.sgn * c * 16), Bi = turn(f.b, a, f.cx, f.cy, c * 3, f.sgn * c * 16);
      put(f.s, { sil: poly(hull(A.map((q) => P(q.u, q.v, 0)).concat(A.map((q) => P(q.u, q.v, 3))))), crease: open(run(Bi, front).map((q) => P(q.u, q.v, 3))) });
    }
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(adv, dt); draw(adv.x); return m; });
  bag.add(B.unregister);
  let lastP = null;
  function push(p) {
    const w = p && unproj(C, p[0], p[1], 0);
    if (!w || Math.abs(w[1]) > 70 || w[0] < -80 || w[0] > 130) { adv.t = REST; read.textContent = "rest"; }
    else { adv.t = clamp(lerp(0, D, (w[0] + 10) / 100), 0, D); read.textContent = Math.round(adv.t) + " m"; }
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, { move: (p) => { lastP = p; push(p); }, leave: () => { lastP = null; push(null); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { D = v; if (lastP) push(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "icebreaker",
  means: "An icebreaker in a channel through sea ice: the pointer drives it on, the bow rides up and the plate ahead cracks into floes.",
  rules: [1, 3, 5, 8],
  range: [16, 30, 36],
  tour: [[150, 190], [254, 205], [314, 235], null],
  mount,
});
