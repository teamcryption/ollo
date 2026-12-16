/**
 * Tabernacle: a mast standing in a tabernacle on a deck plate, two cheeks
 * around its heel and a pivot bolt through them, and a crutch out on the deck
 * where the lowered mast rests. The pointer is where the mast should lie:
 * it hinges down out of the tabernacle toward it, on a spring. At rest it
 * stands with a slight lean, bright. The slider is the lowest it may go.
 *
 * The pattern: a continuous fold (a spring on an angle); the hit solves the
 * pointer in the mast's fixed plane of swing, never the mast.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, run, rad, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const PZ = 24, ML = 96, HEEL = 14, MW = 3.6, REST = 18, CX = 84;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.75);
  const VW = [Math.sin(C.az) * Math.sqrt(1 - C.k * C.k), Math.cos(C.az) * Math.sqrt(1 - C.k * C.k), C.k];
  fit(C, [[-22, -24, -3], [102, 24, -3], [102, -24, -3], [-22, 24, -3], [0, 0, PZ + ML], [ML, 0, PZ + MW]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [dr, di] = rings(-22, -24, 102, 24, 7, 2);
  put(solid(g), prism(P, front, dr, di, -3, 0));
  const cheek = (y0, y1) => { const [r, i] = rings(-7, y0, 7, y1, 1.2, 0.5); put(solid(g), prism(P, front, r, i, 0, PZ + 8)); };
  cheek(-MW - 3, -MW - 0.5);
  // the crutch the lowered mast rests on
  put(solid(g), prism(P, front, disc(CX, 0, 2.4), disc(CX, 0, 1.2), 0, PZ - MW - 3));
  const [kr, ki] = rings(CX - 3.4, -3.4, CX + 3.4, 3.4, 1.4, 0.6);
  put(solid(g), prism(P, front, kr, ki, PZ - MW - 3, PZ - MW));
  const mast = solid(g);
  mast.sil.classList.add("hi");
  cheek(MW + 0.5, MW + 3);
  place(flatDot(g, C, 1.6, "dot off"), P(0, MW + 3, PZ));
  const R = rings(-HEEL, -MW, ML, MW, 2.4, 1);
  const sp = spring(REST, { k: 100, c: 18 });
  let last = NaN;

  /** The mast, swung down from upright by a degrees about the pivot. */
  function draw() {
    const a = rad(sp.x);
    if (a === last) return;
    last = a;
    const U = [Math.sin(a), 0, Math.cos(a)], N = [Math.cos(a), 0, -Math.sin(a)];
    const at = (q, w) => P(U[0] * q.u + N[0] * w, q.v, PZ + U[2] * q.u + N[2] * w);
    const wt = dot3(N, VW) >= 0 ? MW : -MW;
    const keep = (q) => U[0] * q.nu * VW[0] + q.nv * VW[1] + U[2] * q.nu * VW[2] > 0;
    mast.sil.setAttribute("d", poly(hull(R[0].map((q) => at(q, -MW)).concat(R[0].map((q) => at(q, MW))))));
    mast.cr.setAttribute("d", open(run(R[1], keep).map((q) => at(q, wt))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const o0 = P(0, 0, 0), ex = P(1, 0, 0), ezp = P(0, 0, 1), piv = P(0, 0, PZ);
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
      over = Math.hypot(a, b) > 150 || a < -40 ? null : clamp((Math.atan2(a, b) * 180) / Math.PI, 0, 90);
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
  name: "tabernacle",
  means: "A mast in its tabernacle: it hinges down out of the cheeks toward the pointer, and rests on the crutch when lowered all the way.",
  rules: [1, 3, 5, 8],
  range: [40, 75, 90],
  tour: [[212, 125], [260, 190], [299, 260], null],
  mount,
});
