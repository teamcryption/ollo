/**
 * Power trowel: a concrete finishing machine, a round guard ring on the slab
 * with four flat blades turning under it, a gearbox and engine at its middle
 * and a long handle with a cross grip. The pointer near the machine opens
 * the throttle, more the nearer it comes: the blades spin up on a spring and
 * turn while it stays. At rest the blades stand still, one of them bright.
 * The slider is the top speed.
 *
 * The pattern: a continuous rate on a spring, read from the ground plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 46, ZB = 3, ZR = 10, TH = 0.45, REST = 0.35;
const BL = rrect(7, -7, 41, 7, 2.5, 3), BI = rrect(9.5, -4.8, 38.5, 4.8, 1.5, 3);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [-74, -14, 72], [-74, 14, 72]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const arc = (a0) => Array.from({ length: 33 }, (_, i) => { const t = a0 + (i / 32) * Math.PI; return { u: R * Math.cos(t), v: R * Math.sin(t) }; });
  const near = arc(-Math.PI / 4), far = arc((3 * Math.PI) / 4);
  const band = (s) => poly(s.map((q) => P(q.u, q.v, ZR)).concat(s.slice().reverse().map((q) => P(q.u, q.v, ZB))));
  mk("path", { d: band(far), class: "sil" }, g);
  const bg = mk("g", {}, g);
  const blades = [0, 1, 2, 3].map(() => solid(bg));
  put(solid(g), prism(P, front, circ(7, 24), circ(5.5, 24), 0, ZR + 2));
  // the handle, rising to the operator, with its cross grip
  const tube = (a, b, r) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), dn = d.map((x) => x / L);
    const ref = Math.abs(dn[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1];
    let u = [dn[1] * ref[2] - dn[2] * ref[1], dn[2] * ref[0] - dn[0] * ref[2], dn[0] * ref[1] - dn[1] * ref[0]];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [u[1] * dn[2] - u[2] * dn[1], u[2] * dn[0] - u[0] * dn[2], u[0] * dn[1] - u[1] * dn[0]];
    const rg = (c) => Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * Math.PI * 2, k = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]); return P(k(0), k(1), k(2)); });
    mk("path", { d: poly(hull(rg(a).concat(rg(b)))), class: "sil" }, g);
  };
  tube([-74, -14, 70], [-74, 14, 70], 2.2);
  tube([-8, 0, 26], [-74, 0, 70], 2.4);
  mk("path", { d: band(near), class: "sil" }, g);
  const [gr, gi] = rings(-15, -13, 15, 13, 5, 1.6);
  put(solid(g), prism(P, front, gr, gi, ZR, 26));
  const [er, ei] = rings(-12, -10, 11, 10, 4, 1.4);
  put(solid(g), prism(P, front, er, ei, 26, 42));
  const [fr, fi] = rings(-6, -4, 2, 4, 2, 1);
  put(solid(g), prism(P, front, fr, fi, 42, 46));

  const rate = spring(0);
  let th = REST, last = NaN, act = null;
  function draw() {
    if (th === last) return;
    last = th;
    blades.forEach((b, k) => {
      const a = th + (k * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a);
      const rot = (rg, z) => rg.map((q) => P(q.u * c - q.v * s, q.u * s + q.v * c, z));
      put(b, { sil: poly(hull(rot(BL, 0).concat(rot(BL, 1.6)))), crease: poly(rot(BI, 1.6)) });
    });
  }
  function light(on) {
    if (on === act) return;
    act = on;
    blades.forEach((b, k) => b.sil.classList.toggle("hi", on || k === 0));
  }
  light(false);

  const B = register(stage, (dt) => {
    const mv = stepS(rate, dt);
    if (rate.x > 0.5) th = (th + (rate.x / 60) * 2 * Math.PI * TH * dt) % (2 * Math.PI);
    draw();
    return mv || rate.x > 0.5;
  });
  bag.add(B.unregister);

  let lastP = null;
  function throttle(p) {
    lastP = p;
    let t = 0;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r < R + 50) t = Math.round(top * clamp(1.15 - r / (R + 50), 0.3, 1));
    }
    rate.t = t;
    light(t > 0);
    read.textContent = t > 0 ? t + " rpm" : "rest";
    B.wake();
  }
  throttle(null);
  bag.add(pointer(stage, { move: throttle, leave: () => throttle(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; throttle(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "powertrowel",
  means: "A power trowel on a slab: the pointer near it opens the throttle, and the blades under the guard ring spin up, faster the nearer.",
  rules: [1, 3, 5, 7],
  range: [60, 120, 160],
  tour: [[200, 241], [143, 183], [257, 240], null],
  mount,
});
