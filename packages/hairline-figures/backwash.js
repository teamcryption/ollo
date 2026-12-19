/**
 * Backwash: a salon backwash basin, an oval bowl on a pivoting neck over a
 * round pedestal, with the neck rest cut into its front rim, a drain in the
 * bottom and a tap standing behind. The pointer tilts the bowl toward it:
 * the farther out it holds, the deeper the lean, up to a clamp. At rest the
 * bowl leans a little toward the chair, its neck rest bright. The slider is
 * the deepest tilt.
 *
 * The pattern: a continuous aim on two springs; the hit is on the ground plane.
 */
const { Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, put, solid, spring, stepS, unproj, disposer, mk, pointer, register } = HL;

const R2 = Math.SQRT1_2, Z0 = 44, A = 31, BB = 24, REST = [0.07, 0.07];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// a world point from the basin's own axes: u along the screen, v toward the viewer
const W = (u, v, z) => [(u + v) * R2, (v - u) * R2, z];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxT = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [W(-A, 0, 0), W(A, 0, 0), W(0, 26, 0), W(-A, 0, 76), W(A, 0, 76), W(0, -BB - 4, 78), W(0, BB, 48)], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, 22), disc(0, 0, 19), 0, 3));
  put(solid(g), prism(P, front, disc(0, 0, 7, 24), disc(0, 0, 5.5, 24), 3, Z0));

  const post = mk("path", { class: "sil" }, g), bowl = mk("path", { class: "sil" }, g);
  const rim = mk("path", { class: "nf" }, g), inner = mk("path", { class: "nf lo" }, g), drain = mk("path", { class: "nf lo" }, g);
  const arm = mk("path", { class: "sil" }, g), neck = mk("path", { class: "nf hi" }, g);
  const ax = spring(REST[0]), ay = spring(REST[1]);

  const ell = (a, b, z, n = 40, t0 = 0, t1 = Math.PI * 2) => {
    const pts = [];
    for (let i = 0; i < n; i++) { const t = t0 + ((t1 - t0) * i) / (n - 1 || 1); pts.push([a * Math.cos(t), b * Math.sin(t), z]); }
    return pts;
  };
  let last = "";
  function draw() {
    const key = ax.x.toFixed(4) + "," + ay.x.toFixed(4);
    if (key === last) return;
    last = key;
    const ca = Math.cos(ax.x), sa = Math.sin(ax.x), cb = Math.cos(ay.x), sb = Math.sin(ay.x);
    // tilt about the pivot: a leans along u, b along v; the side toward the pointer drops
    const T = ([u, v, z]) => {
      const dz = z - Z0, u1 = u * ca - dz * sa, z1 = u * sa + dz * ca, v1 = v * cb - z1 * sb, z2 = v * sb + z1 * cb;
      return P(...W(u1, v1, Z0 + z2));
    };
    const ring = (pts) => pts.map(T);
    const lv = [[12, 10, Z0], [22, 17, Z0 + 5], [28, 22, Z0 + 10], [A, BB, Z0 + 15]];
    bowl.setAttribute("d", poly(hull(lv.flatMap(([a, b, z]) => ring(ell(a, b, z, 36))))));
    rim.setAttribute("d", poly(ring(ell(A, BB, Z0 + 15))));
    inner.setAttribute("d", poly(ring(ell(A - 3, BB - 3, Z0 + 15))));
    drain.setAttribute("d", poly(ring(ell(3, 3, Z0 + 3, 16))));
    // the neck rest: a dip cut into the near rim
    const nk = ell(A - 1.5, BB - 1.5, Z0 + 15, 13, Math.PI * 0.38, Math.PI * 0.62).map(([u, v, z], i) => [u, v, z - 5 * Math.sin((Math.PI * i) / 12)]);
    neck.setAttribute("d", open(ring(nk)));
    const tp = [[0, -BB - 2.5, Z0 + 12], [0, -BB - 2.5, Z0 + 24]];
    post.setAttribute("d", poly(hull(tp.flatMap(([u, v, z]) => ring(ell(2.6, 2.6, z, 12).map(([a, b, zz]) => [u + a, v + b, zz]))))));
    const ap = [[0, -BB - 2.5, Z0 + 24], [0, -BB + 9, Z0 + 21]];
    arm.setAttribute("d", poly(hull(ap.flatMap(([u, v, z]) => ring(ell(1.8, 1.8, z, 12).map(([a, b, zz]) => [u + a, v + b, zz]))))));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(ax, dt) | stepS(ay, dt); draw(); return !!m; });
  bag.add(B.unregister);

  // the hit: the pointer on the ground plane, read in the basin's axes
  function setAt(p) {
    let on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], Z0), u = (x - y) * R2, v = (x + y) * R2, d = Math.hypot(u, v);
      if (d < 70) {
        on = true;
        const t = (maxT * Math.PI) / 180 * clamp(d / 40, 0.25, 1), k = d > 0.01 ? 1 / d : 0;
        ax.t = t * u * k; ay.t = t * v * k;
      }
    }
    if (!on) { ax.t = REST[0]; ay.t = REST[1]; }
    read.textContent = on ? Math.round((Math.hypot(ax.t, ay.t) * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  setAt(null);
  bag.add(pointer(stage, { move: setAt, leave: () => setAt(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxT = v; }, destroy: bag.dispose };
}

hairline({
  name: "backwash",
  means: "A salon backwash basin on its pedestal: the bowl tilts toward the pointer, deeper the farther out it holds.",
  rules: [1, 3, 5, 8],
  range: [8, 16, 24],
  tour: [[282, 120], [130, 150], [240, 250], null],
  mount,
});
