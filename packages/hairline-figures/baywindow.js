/**
 * Bay window: a three-sided bay standing out from a clapboard wall, on a
 * panelled base with a deep sill, under a cornice and a hipped roof. The
 * front sash is fixed; the two side sashes hang on the wall side and swing
 * out, the one nearer the pointer wider. At rest the left one stands open,
 * bright. The slider is how quickly they follow.
 *
 * The pattern: two spring angles fed by distance; the hit is the windows'
 * places in the wall, which never move.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, proj, rad, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const WU = 76, WH = 122, BU = 54, FU = 27, BV = 22, SILL = 30, HEAD = 84, MAX = 88, REST = [84, 6];
// the bay faces the viewer, turned a little so that its two sides differ
const T = rad(54), VX = Math.cos(T), VY = Math.sin(T);
const plan = (o) => [[-BU - 1.4 * o, 0], [-FU - 0.4 * o, BV + o], [FU + 0.4 * o, BV + o], [BU + 1.4 * o, 0]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.82), w = (u, v, z) => [u * VY + v * VX, -u * VX + v * VY, z];
  fit(C, [w(-WU, -8, WH), w(WU, -8, WH), w(-WU, 0, 0), w(WU, 0, 0), w(0, BV + 8, 0)], 200, 166);
  const P0 = proj(C), P = (u, v, z) => P0(...w(u, v, z));
  const g = mk("g", {}, svg);
  const round = (pts, r) => poly(fillet(pts, pts.map(() => r)));
  const path = (d, cls) => mk("path", { d, class: cls }, g);
  const slab = (o, z0, z1) => {
    const p = plan(o);
    path(round(hull([...p.map(([u, v]) => P(u, v, z0)), ...p.map(([u, v]) => P(u, v, z1))]), 2), "sil");
    path(open(plan(o - 0.8).map(([u, v]) => P(u, v, z1))), "nf lo");
  };

  // the wall, with its boards
  const wall = [];
  for (const u of [-WU, WU]) for (const v of [-8, 0]) for (const z of [0, WH]) wall.push(P(u, v, z));
  path(round(hull(wall), 3), "sil");
  path(seg(P(-WU + 1.5, -0.8, WH), P(WU - 1.5, -0.8, WH)), "nf");
  let boards = "";
  for (let z = 18; z < WH - 4; z += 17) boards += seg(P(-WU + 1, 0, z), P(WU - 1, 0, z));
  path(boards, "nf lo");

  // base, sill, and the glazed body
  slab(2.5, 0, 5);
  slab(0, 5, SILL - 4);
  const face = (i, a, z, o = 0) => { const p = plan(o), [u0, v0] = p[i], [u1, v1] = p[i + 1]; return P(u0 + (u1 - u0) * a, v0 + (v1 - v0) * a, z); };
  const quad = (i, a, b, z0, z1, r = 1.2) => round([face(i, a, z0), face(i, b, z0), face(i, b, z1), face(i, a, z1)], r);
  path(quad(0, 0.14, 0.86, 9, 22) + quad(1, 0.08, 0.46, 9, 22) + quad(1, 0.54, 0.92, 9, 22) + quad(2, 0.14, 0.86, 9, 22), "nf lo");
  slab(4, SILL - 4, SILL);
  path(round(hull([...plan(0).map(([u, v]) => P(u, v, SILL)), ...plan(0).map(([u, v]) => P(u, v, HEAD))]), 1), "sil");
  path(quad(1, 0.05, 0.95, SILL + 4, HEAD - 4), "nf");
  path(quad(1, 0.1, 0.47, SILL + 7, 64) + quad(1, 0.53, 0.9, SILL + 7, 64) + quad(1, 0.1, 0.47, 67, HEAD - 7) + quad(1, 0.53, 0.9, 67, HEAD - 7), "nf lo");
  // the side openings, with the window seat seen through them
  for (const i of [0, 2]) {
    path(quad(i, 0.1, 0.9, SILL + 3, HEAD - 3), "nf");
    path(seg(face(i, 0.14, SILL + 12), face(i, 0.86, SILL + 12)), "nf lo");
  }

  const sash = [0, 1].map((i) => ({
    i, sil: path("", "sil"), pane: path("", "nf lo"),
    a: spring(REST[i], { k: 100 * value, c: 18 * Math.sqrt(value) }), last: NaN,
  }));
  // cornice and roof come last: they stand above the sashes
  slab(5, HEAD, HEAD + 5);
  const eave = plan(5), crown = [[-30, 0], [30, 0]], e = (k) => P(...eave[k], HEAD + 5), c = (k) => P(...crown[k], 110);
  path(round(hull([e(0), e(1), e(2), e(3), c(0), c(1)]), 1.5), "sil");
  path(seg(e(1), c(0)) + seg(e(2), c(1)), "nf");
  let seams = "";
  for (const t of [0.25, 0.5, 0.75]) {
    const mix = (a, b) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    seams += seg(mix(e(1), e(2)), mix(c(0), c(1)));
  }
  path(seams, "nf lo");

  const LEN = Math.hypot(BU - FU, BV) * 0.8, TILT = Math.atan2(BV, BU - FU);
  function draw(s) {
    const m = s.i ? 1 : -1, t = TILT + rad(s.a.x), hu = BU - (BU - FU) * 0.1, hv = BV * 0.1;
    const at = (d, z, n) => P(m * (hu - d * Math.cos(t) - n * Math.sin(t) * -1), hv + d * Math.sin(t) + n * Math.cos(t), z);
    const z0 = SILL + 3, z1 = HEAD - 3, leaf = [];
    for (const n of [0.4, 2]) for (const d of [0, LEN]) for (const z of [z0, z1]) leaf.push(at(d, z, n));
    s.sil.setAttribute("d", round(hull(leaf), 1.2));
    const q = (a, b, lo, hi) => round([at(a, lo, 2), at(b, lo, 2), at(b, hi, 2), at(a, hi, 2)], 0.8);
    s.pane.setAttribute("d", q(3.5, LEN - 3.5, z0 + 4, 64) + q(3.5, LEN - 3.5, 67, z1 - 4));
  }
  const L = register(stage, (dt) => {
    let m = false;
    for (const s of sash) { if (stepS(s.a, dt)) m = true; if (s.a.x !== s.last) { draw(s); s.last = s.a.x; } }
    return m;
  });
  bag.add(L.unregister);

  const mids = [face(0, 0.4, 57), face(2, 0.6, 57)];
  function aim(p) {
    const on = p && Math.abs(p[0] - 200) < 170 && Math.abs(p[1] - 166) < 140;
    const d = on ? mids.map((q) => Math.abs(q[0] - p[0])) : null, near = on ? (d[0] <= d[1] ? 0 : 1) : 0;
    sash.forEach((s) => {
      s.a.t = on ? clamp(MAX * (1.12 - d[s.i] / 118), 4, MAX) : REST[s.i];
      s.sil.classList.toggle("hi", s.i === near);
    });
    read.textContent = on ? `${Math.round(sash[near].a.t)}°` : "rest";
    L.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { for (const s of sash) { s.a.k = 100 * v; s.a.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "baywindow",
  means: "A three-sided bay window under a hipped roof: the side sash nearer the pointer swings wide, and the other follows less.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[290, 165], [120, 165], [200, 170], null],
  mount,
});
