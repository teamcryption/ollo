/**
 * Tripod orchard ladder: two rails flaring wide at the foot and meeting
 * under a top cap, rungs between them, and one pole leg hinged at the cap.
 * The pole swings out behind the ladder toward the pointer, further the
 * further back it is. At rest the pole stands out a little, bright.
 * The slider is how quickly it follows.
 *
 * The pattern: a continuous angle on a spring, hit on the ground plane.
 */
const {
  Cam, clamp, fit, hull, lerp, poly, prism, proj, facing, rad, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 104, TOPX = -26, MIN = 30, MAX = 56, REST = 36, LEAN = 14;
const LP = (H + 2) / Math.cos(rad(MIN - LEAN));

function rod(P, a, b, r0, r1 = r0) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((x) => x / n);
  let u = Math.abs(e[2]) < 0.9 ? [e[1], -e[0], 0] : [0, e[2], -e[1]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
  const ring = (c, r) => Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]); return P(q(0), q(1), q(2)); });
  return poly(hull(ring(a, r0).concat(ring(b, r1))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  const foot = (s) => [TOPX - LP * Math.sin(rad(s - LEAN)), 0, H + 2 - LP * Math.cos(rad(s - LEAN))];
  fit(C, [[2, -20, 0], [2, 20, 0], [TOPX, 0, H + 6], foot(MAX), foot(MIN)], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const pole = mk("path", { class: "sil hi" }, g);
  const rail = (z, side) => [TOPX * z / H, side * (18 - 13 * z / H), z];
  mk("path", { class: "sil", d: rod(P, rail(0, -1), rail(H, -1), 2.4, 2) }, g);
  for (let z = 14; z < H - 6; z += 16) mk("path", { class: "nf", d: rod(P, rail(z, -1), rail(z, 1), 1.5) }, g);
  mk("path", { class: "sil", d: rod(P, rail(0, 1), rail(H, 1), 2.4, 2) }, g);
  const [cr, ci] = rings(TOPX - 6, -8, TOPX + 5, 8, 2.5, 1);
  put(solid(g), prism(P, front, cr, ci, H - 3, H + 4));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const s = Math.round(sp.x * 10) / 10;
    if (s === last) return;
    last = s;
    pole.setAttribute("d", rod(P, [TOPX - 2, 0, H + 1], foot(s), 2.4, 2));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(s) {
    sp.t = s ?? REST;
    read.textContent = s == null ? "rest" : Math.round(s) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      aim(Math.abs(y) > 80 || x > 60 || x < -160 ? null : clamp(lerp(MIN, MAX, (-x - 20) / 70), MIN, MAX));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "appleladder",
  means: "A tripod orchard ladder: its single rear pole leg swings out behind the rails toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[169, 147], [111, 153], [200, 250], null],
  mount,
});
