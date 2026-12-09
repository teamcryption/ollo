/**
 * Radial drill: a heavy base plate with a box table on it, a round column at
 * the back corner, and a long arm swinging from a collar on the column with
 * the drill head riding along it and the spindle hanging below. The pointer
 * is where to drill: the arm swings toward it, the head runs out to it, and
 * the spindle lowers the nearer the pointer sits to the head's mark. At rest
 * the arm stands swung aside, the spindle up and bright. The slider is how
 * stiffly the arm follows.
 *
 * The pattern: a continuous aim (springs on angle, reach and drop); the hit is
 * on the base plate's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZA = 66, A0 = rad(-8), A1 = rad(82), REST = { a: rad(68), h: 40, d: 6 }, H0 = 26, H1 = 54;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function rod(P, a, b, r, n = 32) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), w = d.map((v) => v / L);
  const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  let u = cr(w, Math.abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]);
  const lu = Math.hypot(...u); u = u.map((v) => v / lu);
  const v = cr(w, u);
  const ring = (c, rr) => {
    const o = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, cs = Math.cos(t) * rr, sn = Math.sin(t) * rr; o.push(P(c[0] + u[0] * cs + v[0] * sn, c[1] + u[1] * cs + v[1] * sn, c[2] + u[2] * cs + v[2] * sn)); }
    return o;
  };
  const near = (p) => 0.612 * (p[0] + p[1]) + 0.5 * p[2], cap = near(b) >= near(a) ? b : a;
  return { sil: poly(hull(ring(a, r).concat(ring(b, r)))), crease: poly(ring(cap, r - Math.min(1.2, r * 0.25))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-16, -16, 0], [66, 60, 0], [66, -16, 0], [-16, 60, 0], [0, 0, 84], [(H1 + 16) * Math.cos(A0), (H1 + 16) * Math.sin(A0), ZA], [(H1 + 16) * Math.cos(A1), (H1 + 16) * Math.sin(A1), ZA]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  box(-16, -16, 66, 60, 4, 1.4, 0, 6);
  put(solid(g), prism(P, front, circ(9, 40), circ(7.8, 40), 6, 10));
  put(solid(g), prism(P, front, circ(6, 32), null, 10, 84));
  box(24, 6, 56, 38, 3, 1.2, 6, 24);
  const collar = solid(g), arm = solid(g), head = solid(g), arm2 = solid(g), quill = solid(g), spindle = solid(g);

  const sp = { a: spring(REST.a), h: spring(REST.h), d: spring(REST.d) };
  const set = (v) => { for (const k in sp) { sp[k].k = 100 * v; sp[k].c = 18 * Math.sqrt(v); } };
  set(value);
  let drawn = "";
  function draw() {
    const a = sp.a.x, h = sp.h.x, d = sp.d.x, key = [a, h, d].map((v) => v.toFixed(4)).join();
    if (key === drawn) return;
    drawn = key;
    const c = Math.cos(a), s = Math.sin(a), hx = h * c, hy = h * s;
    put(collar, rod(P, [0, 0, ZA - 7], [0, 0, ZA + 7], 9, 40));
    put(arm, rod(P, [6 * c, 6 * s, ZA], [h * c, h * s, ZA], 4.5, 28));
    put(arm2, rod(P, [(h + 7.2) * c, (h + 7.2) * s, ZA], [(H1 + 12) * c, (H1 + 12) * s, ZA], 4.5, 28));
    const turn = (x, y) => [x * c - y * s + hx, x * s + y * c + hy];
    const hr = rings(-7, -7, 7, 7, 3, 1.2).map((ring) => ring.map((q) => { const [u, v] = turn(q.u, q.v); return { u, v, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }; }));
    put(head, prism(P, front, hr[0], hr[1], ZA - 9, ZA + 8));
    put(quill, prism(P, front, disc(hx, hy, 2.8, 20), disc(hx, hy, 2, 20), ZA - 15, ZA - 9));
    put(spindle, prism(P, front, disc(hx, hy, 1.3, 16), null, ZA - 15 - d, ZA - 15));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const k in sp) if (stepS(sp[k], dt)) m = true;
    draw();
    return m;
  });
  bag.add(B.unregister);

  function retarget(over) {
    if (over) {
      const [x, y] = over, a = clamp(Math.atan2(y, x), A0, A1), h = clamp(Math.hypot(x, y), H0, H1);
      const miss = Math.hypot(x - h * Math.cos(a), y - h * Math.sin(a));
      sp.a.t = a; sp.h.t = h; sp.d.t = lerp(4, 22, clamp(1 - miss / 30, 0, 1));
    } else { sp.a.t = REST.a; sp.h.t = REST.h; sp.d.t = REST.d; }
    head.sil.classList.toggle("hi", !!over);
    spindle.sil.classList.toggle("hi", true);
    read.textContent = over ? Math.round((sp.a.t * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 6);
      retarget(x < -30 || x > 80 || y < -30 || y > 75 || Math.hypot(x, y) < 8 ? null : [x, y]);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget(null);
  return { set, destroy: bag.dispose };
}

hairline({
  name: "radialdrill",
  means: "A radial arm drill: the arm swings toward the pointer, the head runs out to it and the spindle lowers.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[294, 222], [222, 231], [121, 234], null],
  mount,
});
