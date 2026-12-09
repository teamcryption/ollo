/**
 * Wall bars: a tall ladder of round rungs between two flat rails on a floor
 * plate, with a pull-up bracket hooked over one rung: two arms out from the
 * wall, a diagonal strut under each, and a bar across their ends. The pointer
 * picks the rung nearest it on screen and the bracket slides there. At rest
 * the bracket sits high, bright. The slider is how far the bracket reaches.
 *
 * The pattern: one of many in a single column; the pick is the rung whose
 * resting line on screen is nearest the pointer.
 */
const {
  Cam, facing, fit, hull, poly, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 11, Z0 = 20, DZ = 8.6, X0 = 4, X1 = 40, TOP = Z0 + (N - 1) * DZ + 10, FAV = 7;
const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
function tube(P, a, b, r, n = 16) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), L = Math.hypot(...d), e = d.map((x) => x / L);
  let u = cr(e, Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]); const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = cr(e, u), pts = [];
  for (const c of [a, b]) for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, p = r * Math.cos(t), q = r * Math.sin(t);
    pts.push(P(c[0] + p * u[0] + q * v[0], c[1] + p * u[1] + q * v[1], c[2] + p * u[2] + q * v[2]));
  }
  return poly(hull(pts));
}
const zr = (k) => Z0 + k * DZ;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let out = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-8, -6, -3], [48, 40, -3], [48, -6, -3], [-8, 40, -3], [0, 0, TOP], [44, 0, TOP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blk = (s, x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  blk(solid(g), -8, -6, 48, 40, -3, 0, 6, 2);
  blk(solid(g), 0, -3, X0, 3, 0, TOP, 1.6, 0.7);
  const rungs = Array.from({ length: N }, (_, k) => mk("path", { class: "sil", d: tube(P, [X0, 0, zr(k)], [X1, 0, zr(k)], 1.5) }, g));
  blk(solid(g), X1, -3, X1 + 4, 3, 0, TOP, 1.6, 0.7);

  // the bracket, far side to near, then the bar across the arm ends
  const br = mk("g", {}, g);
  const parts = { s0: mk("path", { class: "sil" }, br), a0: solid(br), s1: mk("path", { class: "sil" }, br), a1: solid(br), bar: mk("path", { class: "sil" }, br) };
  const z = tween(zr(FAV));
  let last = "";
  function draw(zb) {
    const key = zb.toFixed(2) + "," + out;
    if (key === last) return;
    last = key;
    const R = out;
    parts.s0.setAttribute("d", tube(P, [8.5, R - 6, zb + 1], [8.5, 2.5, zb - 2 * DZ], 1.2, 12));
    blk(parts.a0, 7, -3, 10, R, zb + 1.5, zb + 4.5, 1.2, 0.5);
    parts.s1.setAttribute("d", tube(P, [35.5, R - 6, zb + 1], [35.5, 2.5, zb - 2 * DZ], 1.2, 12));
    blk(parts.a1, 34, -3, 37, R, zb + 1.5, zb + 4.5, 1.2, 0.5);
    parts.bar.setAttribute("d", tube(P, [2, R + 2, zb + 3], [42, R + 2, zb + 3], 2.2, 20));
  }
  const B = register(stage, (_dt, now) => { draw(tval(z, now)); return !tdone(z, now); });
  bag.add(B.unregister);

  // each rung's resting line on screen: its y at a given screen x
  const ends = Array.from({ length: N }, (_, k) => [P(X0, 0, zr(k)), P(X1, 0, zr(k))]);
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    ends.forEach(([a, b], k) => {
      if (sx < a[0] - 30 || sx > b[0] + 30) return;
      const t = (sx - a[0]) / (b[0] - a[0]), d = Math.abs(a[1] + t * (b[1] - a[1]) - sy);
      if (d < bd) { bd = d; best = k; }
    });
    return bd < 26 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    tset(z, zr(a < 0 ? FAV : a), performance.now(), 0);
    for (const el of [parts.s0, parts.a0.sil, parts.s1, parts.a1.sil, parts.bar]) el.classList.toggle("hi", a < 0);
    rungs.forEach((r, k) => r.classList.toggle("hi", k === a));
    read.textContent = a < 0 ? "rest" : "rung " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { out = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "wallbars",
  means: "Wall bars with a pull-up bracket: the bracket slides to the rung nearest the pointer and hooks on there.",
  rules: [1, 5, 6, 8],
  range: [18, 26, 32],
  tour: [[229, 186], [262, 76], [195, 219], null],
  mount,
});
