/**
 * Laser eye surgery: a patient couch with a headrest, a sheet and the head,
 * and beside it a tall column whose arm carries the laser head. The pointer
 * is where the laser should be: the arm swings round the column to face it,
 * on a spring. At rest the arm waits to one side, the head bright. The slider
 * is how quickly the arm follows.
 *
 * The pattern: a continuous aim round one pivot; the hit is on a fixed plane
 * at the head's height, which never moves.
 */
const { Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const VW = [0.612, 0.612, 0.5];
function tube(P, a, b, r0, r1, n = 22) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, e = d.map((x) => x / L);
  const f = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
    return P(c[0] + r * (cs * u[0] + sn * v[0]), c[1] + r * (cs * u[1] + sn * v[1]), c[2] + r * (cs * u[2] + sn * v[2]));
  });
  const dot = e[0] * VW[0] + e[1] * VW[1] + e[2] * VW[2];
  return { sil: poly(hull(ring(a, r0).concat(ring(b, r1)))), crease: Math.abs(dot) < 0.1 ? "" : poly(dot > 0 ? ring(b, r1 * 0.8) : ring(a, r0 * 0.8)) };
}
const disc = (x, y, r) => circ(r, 32).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const CX = -66, CY = -36, ARM = 42, REST = 2, LO = -35, HI = 95, ZH = 64;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  const ext = [[-56, -16, 0], [42, 16, 0], [-56, 16, 0], [42, -16, 0], [CX - 13, CY - 13, 0], [CX, CY, 90]];
  for (let a = LO; a <= HI; a += 10) { const r = (a * Math.PI) / 180; ext.push([CX + (ARM + 9) * Math.cos(r), CY + (ARM + 9) * Math.sin(r), 90], [CX + ARM * Math.cos(r), CY + ARM * Math.sin(r), 54]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // column, far corner first
  put(solid(g), prism(P, front, disc(CX, CY, 13), disc(CX, CY, 11.4), 0, 3));
  put(solid(g), prism(P, front, disc(CX, CY, 5), null, 3, 84));
  // the couch
  const R = (a, b, c, d, r, i) => rings(a, b, c, d, r, i);
  let [o, i] = R(-32, -14, 32, 14, 5, 1.6); put(solid(g), prism(P, front, o, i, 0, 3));
  [o, i] = R(-16, -8, 16, 8, 4, 1.2); put(solid(g), prism(P, front, o, null, 3, 20));
  [o, i] = R(-56, -16, 42, 16, 6, 1.8); put(solid(g), prism(P, front, o, i, 20, 28));
  [o, i] = R(-53, -11, -36, 11, 4, 1.3); put(solid(g), prism(P, front, o, i, 28, 31));
  [o, i] = R(-31, -13, 38, 13, 8, 2); put(solid(g), prism(P, front, o, i, 28, 34));
  put(solid(g), prism(P, front, disc(-44, 0, 7), disc(-44, 0, 5.8), 31, 39));
  // the swinging arm: lens, head, arm
  const lens = solid(g), head = solid(g), arm = solid(g);
  const [ar, ai] = rings(-5, -4.5, ARM + 6, 4.5, 4.5, 1.3), [hr, hi] = rings(-8, -7.5, 8, 7.5, 5, 1.5);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 0.02) return;
    drawn = a;
    const r = (a * Math.PI) / 180, hx = CX + ARM * Math.cos(r), hy = CY + ARM * Math.sin(r);
    put(lens, tube(P, [hx, hy, 62], [hx, hy, 54], 4.5, 3));
    put(head, prism(P, front, turn(hr, r, hx, hy), turn(hi, r, hx, hy), 61, 81));
    put(arm, prism(P, front, turn(ar, r, CX, CY), turn(ai, r, CX, CY), 81, 88));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  head.sil.classList.add("hi");

  function retarget(p) {
    let over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], ZH), d = Math.hypot(x - CX, y - CY);
      if (d < 110) { over = true; if (d > 6) sp.t = clamp((Math.atan2(y - CY, x - CX) * 180) / Math.PI, LO, HI); }
    }
    if (!over) sp.t = REST;
    read.textContent = over ? Math.round(sp.t - LO) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "eyesurgery",
  means: "A laser eye surgery couch: the laser head's arm swings round its column to where the pointer is, out over the patient.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[249, 60], [205, 88], [156, 116], null],
  mount,
});
