/**
 * Shoulder wheel: a rehab wheel on a wall board, a rim on four spokes round a
 * hub and a handle standing out from the rim. The pointer, circling the
 * wheel, is where the handle should be: the wheel turns round toward it on a
 * spring and the read-out gives the handle's angle. At rest the handle sits
 * up and to one side, the hub bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (officechairs), read on the wheel's own plane.
 */
const {
  Cam, circ, fit, hull, poly, proj, rrect, seg, spring, stepS,
  disposer, mk, pointer, register, solid, put,
} = HL;

const R = 40, ZC = 62, REST = 1.1, rad = Math.PI / 180;
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-52, -8, ZC - 54], [52, -8, ZC + 54], [-52, 18, ZC], [52, 18, ZC], [0, 18, ZC + R + 3], [0, 18, ZC - R - 3]], 200, 166);
  const P = proj(C);
  const SG = Math.sign(area(rrect(0, 0, 10, 10, 2, 4).map((q) => P(q.u, q.v, 0))));
  function slab(s, map, ring, inner, w0, w1) {
    const A = ring.map((q) => P(...map(q.u, q.v, w0))), B = ring.map((q) => P(...map(q.u, q.v, w1)));
    const wf = area(B) * SG > 0 ? w1 : w0;
    put(s, { sil: poly(hull(A.concat(B))), crease: inner ? poly(inner.map((q) => P(...map(q.u, q.v, wf)))) : "" });
  }
  const wall = (u, v, w) => [u, w, ZC + v];
  const g = mk("g", {}, svg);
  slab(solid(g), wall, rrect(-50, -52, 50, 52, 6, 5), rrect(-45, -47, 45, 47, 3, 4), -8, -4);
  slab(solid(g), wall, circ(R, 64), circ(R - 4, 64), 0, 3);
  const spokes = mk("path", { class: "nf lo" }, g);
  const hub = solid(g);
  slab(hub, wall, circ(6, 24), circ(4, 24), 0, 6);
  const handle = solid(g);
  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = Math.round(a.x * 500) / 500;
    if (t === last) return;
    last = t;
    let d = "";
    for (let k = 0; k < 4; k++) { const b = t + k * Math.PI / 2; d += seg(P(6 * Math.cos(b), 3, ZC + 6 * Math.sin(b)), P((R - 3) * Math.cos(b), 3, ZC + (R - 3) * Math.sin(b))); }
    spokes.setAttribute("d", d);
    const hx = (R - 2) * Math.cos(t), hz = (R - 2) * Math.sin(t);
    slab(handle, (u, v, w) => [hx + u, w, ZC + hz + v], circ(3, 24), circ(2, 24), 3, 18);
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  // the pointer read on the wheel's plane: solve P(x, 3, z) for x and z
  const O = P(0, 3, ZC), ex = P(1, 3, ZC), ez = P(0, 3, ZC + 1);
  const X = [ex[0] - O[0], ex[1] - O[1]], Z = [ez[0] - O[0], ez[1] - O[1]], det = X[0] * Z[1] - X[1] * Z[0];
  let tgt = null;
  function retarget() {
    a.t = a.t + wrap((tgt ?? REST) - a.t);
    hub.sil.classList.toggle("hi", tgt === null);
    handle.sil.classList.toggle("hi", tgt !== null);
    read.textContent = tgt === null ? "rest" : ((Math.round(tgt / rad) + 360) % 360) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const dx = sx - O[0], dy = sy - O[1], u = (dx * Z[1] - dy * Z[0]) / det, v = (X[0] * dy - X[1] * dx) / det, r = Math.hypot(u, v);
      tgt = r > R * 1.7 ? null : r < 7 ? tgt : Math.atan2(v, u);
      retarget();
    },
    leave: () => { tgt = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "shoulderwheel",
  means: "A shoulder wheel on a wall board: the wheel turns round so its handle points toward the pointer, read out in degrees.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[217, 115], [148, 128], [203, 88], null],
  mount,
});
