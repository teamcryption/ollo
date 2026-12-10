/**
 * Toll coin basket: an exact-change post with a funnel basket on top and a
 * barrier arm hinged on its side. The pointer's place along the arm is how
 * much has been paid: nearer the basket, the funnel tips to drop the coins
 * and the arm swings up, both on one spring. At rest the arm is just off the
 * stop, bright. The slider is how quickly they follow.
 *
 * The pattern: a continuous lift (spotlights' spring, on two angles); the hit
 * is on a fixed plane through the arm's hinge.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 50, AZ = 34, AX = 15, LEN = 76, A1 = 70, REST = 0.08;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-12, -12, 0], [AX + LEN, 12, 0], [AX + LEN, -12, AZ], [-12, 12, 0], [0, 0, PZ + 18], [AX + LEN * 0.34, 0, AZ + LEN * 0.94]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  // a ring of radius r round the axis d, centred at c
  function disc(c, d, r, n = 32) {
    let u = Math.abs(d[1]) > 0.9 ? [d[1], -d[0], 0] : [-d[2], 0, d[0]];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(a) * u[j] + Math.sin(a) * v[j]))); });
  }

  box(-12, -12, 12, 12, 0, 6, 3, 1.2);
  box(-9, -9, 9, 9, 6, PZ - 2, 3, 1.2);
  const neck = solid(g), funnel = solid(g);
  box(9, -5, AX + 2, 5, AZ - 6, AZ + 6, 2, 0.8);
  const arm = solid(g), tip = mk("path", { class: "nf lo" }, arm.g);
  arm.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = Math.round(sp.x * 1000) / 1000;
    if (t === last) return;
    last = t;
    const b = (t * 32 * Math.PI) / 180, d = [Math.sin(b), 0, Math.cos(b)], c0 = [0, 0, PZ];
    const at = (k) => c0.map((x, j) => x + d[j] * k);
    const n0 = disc([0, 0, PZ - 3], [0, 0, 1], 3.5), n1 = disc(at(3), d, 3.5);
    neck.sil.setAttribute("d", poly(hull(n0.concat(n1))));
    const lo = disc(at(3), d, 4), hi = disc(at(17), d, 15);
    funnel.sil.setAttribute("d", poly(hull(lo.concat(hi))));
    funnel.cr.setAttribute("d", poly(disc(at(17), d, 13.6)));
    const a = (lerpA(t) * Math.PI) / 180, e = [Math.cos(a), 0, Math.sin(a)], h = [AX, 0, AZ];
    const end = h.map((x, j) => x + e[j] * LEN);
    arm.sil.setAttribute("d", poly(hull(disc(h, e, 3).concat(disc(end, e, 3)))));
    tip.setAttribute("d", poly(disc(end, e, 2)));
  }
  const lerpA = (t) => 3 + (A1 - 3) * t;
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t ?? REST;
    read.textContent = t == null ? "rest" : Math.round(lerpA(t)) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, AZ);
      aim(x < -20 || x > AX + LEN + 16 || Math.abs(y) > 46 ? null : clamp((AX + LEN - x) / LEN, 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "tollbasket",
  means: "A toll coin basket: the nearer the pointer to the post, the more the funnel tips and the barrier arm swings up.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[287, 221], [201, 178], [132, 143], null],
  mount,
});
