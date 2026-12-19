/**
 * School desk: a flip-top desk on four legs, a box under the lid, and a fixed
 * strip along the back with an inkwell and a pencil groove. The pointer is
 * where the lid should point: it lifts on its back hinge toward it, on a
 * spring, and shows the well inside. At rest the lid stands ajar, bright.
 * The slider is the widest the lid may open.
 *
 * The pattern: a continuous fold (a spring on an angle); the hit solves the
 * pointer in the lid's fixed plane of swing, never the lid.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, rad, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const DX = 40, DY = 58, LZ = 40, TZ = 54, HX = 11, LD = 31, T = 2.5, REST = 16;
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.75);
  const VW = [Math.sin(C.az) * Math.sqrt(1 - C.k * C.k), Math.cos(C.az) * Math.sqrt(1 - C.k * C.k), C.k];
  fit(C, [[0, 0, 0], [DX, DY, 0], [DX, 0, 0], [0, DY, 0], [HX, 0, TZ + LD], [HX, DY, TZ + LD], [DX + 2, DY, TZ + T]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  for (const [x, y] of [[3, 3], [DX - 7, 3], [3, DY - 7], [DX - 7, DY - 7]]) {
    const [r, i] = rings(x, y, x + 4, y + 4, 1.4, 0.6);
    put(solid(g), prism(P, front, r, i, 0, LZ));
  }
  const [br, bi] = rings(0, 0, DX, DY, 4, 1.5);
  put(solid(g), prism(P, front, br, bi, LZ, TZ));
  // the strip behind the hinge: an inkwell and a pencil groove
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(2.6, 20).map((q) => ({ ...q, u: q.u + 5.5, v: q.v + 47 })), TZ)) }, g);
  place(flatDot(g, C, 1.1, "dot off"), P(5.5, 47, TZ));
  mk("path", { class: "nf lo", d: seg(P(5.5, 9, TZ), P(5.5, 37, TZ)) }, g);
  // the well, seen when the lid lifts
  mk("path", { class: "nf lo", d: poly(ringAt(P, rings(HX + 2, 2.5, DX - 2.5, DY - 2.5, 2, 0)[0], TZ)) }, g);
  const lid = solid(g);
  lid.sil.classList.add("hi");
  const R = rings(0, -1, LD, DY + 1, 3, 1.2);
  const sp = spring(REST, { k: 100, c: 18 });
  let last = NaN;

  /** The lid, lifted a degrees on its hinge at x = HX. */
  function draw() {
    const a = rad(sp.x);
    if (a === last) return;
    last = a;
    const U = [Math.cos(a), 0, Math.sin(a)], N = [-Math.sin(a), 0, Math.cos(a)];
    const at = (q, w) => P(HX + U[0] * q.u + N[0] * w, q.v, TZ + U[2] * q.u + N[2] * w);
    const wt = dot3(N, VW) >= 0 ? T : 0;
    const keep = (q) => U[0] * q.nu * VW[0] + q.nv * VW[1] + U[2] * q.nu * VW[2] > 0;
    lid.sil.setAttribute("d", poly(hull(R[0].map((q) => at(q, 0)).concat(R[0].map((q) => at(q, T))))));
    lid.cr.setAttribute("d", open(run(R[1], keep).map((q) => at(q, wt))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const o0 = P(0, 0, 0), ex = P(1, 0, 0), ezp = P(0, 0, 1), piv = P(HX, DY / 2, TZ);
  const E = [ex[0] - o0[0], ex[1] - o0[1]], Z = [ezp[0] - o0[0], ezp[1] - o0[1]], det = E[0] * Z[1] - E[1] * Z[0];
  let over = null;
  function retarget() {
    sp.t = over === null ? REST : Math.min(over, max);
    read.textContent = over === null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - piv[0], dy = p[1] - piv[1];
      const a = (dx * Z[1] - dy * Z[0]) / det, b = (E[0] * dy - E[1] * dx) / det;
      over = Math.hypot(a, b) > 110 || a < -30 || b < -30 ? null : clamp((Math.atan2(b, a) * 180) / Math.PI, 2, 90);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "schooldesk",
  means: "A flip-top school desk: the lid lifts on its back hinge toward the pointer and shows the well inside.",
  rules: [1, 3, 5, 8],
  range: [40, 75, 90],
  tour: [[219, 57], [300, 110], [260, 160], null],
  mount,
});
