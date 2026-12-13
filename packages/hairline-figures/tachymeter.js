/**
 * Tacheometer: a surveyor's instrument on a wooden tripod, a levelling base
 * with its three screws, two standards and the telescope between them. The
 * pointer is the staff on the ground: the telescope turns and tilts to sight
 * it, each on its own spring, and the read-out is the stadia distance. At rest
 * it sights a point to the right, tipped down. The slider is how quickly it
 * follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on two angles); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const HEAD = 56, FOOT = 36, TZ = 78, REST = [-0.6, rad(-24)], FAR = 140;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function rings3(P, a, d, segs, n = 20) {
  const ref = Math.abs(d[2]) < 0.8 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  return segs.map(([o, r]) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => a[j] + d[j] * o + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  }));
}
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  const feet = [90, 210, 330].map((d) => [FOOT * Math.cos(rad(d)), FOOT * Math.sin(rad(d)), 0]);
  fit(C, [...feet, [-FOOT, 0, 0], [0, FOOT, 0], [-20, 0, TZ + 16], [20, 0, TZ + 16], [0, 20, TZ + 10], [20, 0, TZ - 12]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the tripod: legs far to near, a shoe dot at each foot
  feet.slice().sort((p, q) => p[0] + p[1] - (q[0] + q[1])).forEach((f) => {
    const top = [f[0] * 0.18, f[1] * 0.18, HEAD - 2], d = [f[0] - top[0], f[1] - top[1], f[2] - top[2]], n = Math.hypot(...d);
    const [a, b] = rings3(P, top, d.map((x) => x / n), [[0, 2.4], [n, 1.3]], 12);
    mk("path", { class: "sil", d: poly(hull(a.concat(b))) }, g);
    place(flatDot(g, C, 1.2, "dot off"), P(f[0], f[1], 0));
  });
  put(solid(g), prism(P, front, circ(11, 40), circ(9.8, 40), HEAD - 3, HEAD));
  put(solid(g), prism(P, front, circ(8, 32), circ(7, 32), HEAD, HEAD + 3));
  for (const d of [30, 150, 270]) place(flatDot(g, C, 1.3, "dot m"), P(9 * Math.cos(rad(d)), 9 * Math.sin(rad(d)), HEAD + 1.5));
  const alid = solid(g);
  const sA = solid(g), tel = mk("g", {}, g), sB = solid(g);
  const body = mk("path", { class: "sil hi" }, tel), eye = mk("path", { class: "sil" }, tel), lens = mk("path", { class: "nf lo" }, tel);
  const STD = rings(-3, -1.6, 3, 1.6, 1.2, 0.6);
  const sh = (r, y) => r.map((q) => ({ ...q, v: q.v + y }));
  const az = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), el = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let key = "", order = null, over = null;

  function draw() {
    const k = az.x.toFixed(4) + "," + el.x.toFixed(4);
    if (k === key) return;
    key = k;
    const a = az.x, e = el.x;
    put(alid, prism(P, front, circ(7.5, 32), circ(6.4, 32), HEAD + 3, HEAD + 6));
    put(sA, prism(P, front, turn(sh(STD[0], -7.5), a), turn(sh(STD[1], -7.5), a), HEAD + 6, TZ + 4));
    put(sB, prism(P, front, turn(sh(STD[0], 7.5), a), turn(sh(STD[1], 7.5), a), HEAD + 6, TZ + 4));
    const d = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)], c = [0, 0, TZ];
    const [t0, t1, t2] = rings3(P, c, d, [[-10, 3.8], [12, 3.8], [16, 4.8]]);
    body.setAttribute("d", poly(hull(t0.concat(t1, t2))));
    lens.setAttribute("d", poly(rings3(P, c, d, [[16, 3.9]])[0]));
    const [e0, e1] = rings3(P, c, d, [[-16, 2.1], [-10, 2.5]], 14);
    eye.setAttribute("d", poly(hull(e0.concat(e1))));
    // the standard on the far side is painted before the telescope, the near one after
    const fA = -Math.sin(a) * -6.5 + Math.cos(a) * -6.5 < 0;
    if (fA !== order) {
      order = fA;
      if (fA) { alid.g.after(sA.g); sA.g.after(tel); tel.after(sB.g); } else { alid.g.after(sB.g); sB.g.after(tel); tel.after(sA.g); }
    }
  }

  const B = register(stage, (dt) => { const m1 = stepS(az, dt), m2 = stepS(el, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      const [x, y] = over, r = Math.max(6, Math.hypot(x, y));
      az.t = az.t + wrap(Math.atan2(y, x) - az.t);
      el.t = clamp(Math.atan2(-TZ, r * 3), rad(-40), rad(-4));
      read.textContent = Math.round(r * 0.6) + " m";
    } else {
      az.t = az.t + wrap(REST[0] - az.t); el.t = REST[1];
      read.textContent = "rest";
    }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > FAR ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { az.k = el.k = 100 * v; az.c = el.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "tachymeter",
  means: "A tacheometer on its tripod: the telescope turns and tilts to sight the pointer, and the stadia distance updates.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 215], [285, 205], [200, 140], null],
  mount,
});
