/**
 * Soxhlet: a glass extractor on a clamp stand, a round flask at the foot,
 * the extractor chamber with its paper thimble and siphon arm, and a bulbed
 * condenser with two hose nubs on top. The pointer is the solvent: it fills
 * the chamber to the pointer's height, on a spring, and once it passes the
 * top of the siphon arm the chamber empties and the arm takes the bright.
 * At rest the chamber is a third full. The slider is how quickly it fills.
 *
 * The pattern: a continuous level read from screen height against the fixed
 * column, never against the moving surface.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, rings, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z0 = 58, ZS = 102, REST = 72, ML = 150, RC = 13, ROD = [12, -44];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-30, -54, 0], [30, 30, 0], [30, -54, 0], [-30, 30, 0], [0, 0, 186], [ROD[0], ROD[1], 186]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const sphere = (cz, R) => {
    const pts = [];
    for (let i = 1; i < 12; i++) {
      const ph = (i / 12) * Math.PI, z = cz + R * Math.cos(ph), rq = R * Math.sin(ph);
      for (let j = 0; j < 32; j++) { const t = (j / 32) * Math.PI * 2; pts.push(P(rq * Math.cos(t), rq * Math.sin(t), z)); }
    }
    return poly(hull(pts.concat([P(0, 0, cz + R), P(0, 0, cz - R)])));
  };
  const ringD = (r, z, keep) => circ(r, 48).filter(keep || (() => true)).map((q) => P(q.u, q.v, z));
  /** A horizontal bar from a to b (same z), r thick, as a hull. */
  const bar = (a, b, r) => {
    const pts = [];
    for (const [x, y, z] of [a, b]) for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; pts.push(P(x + r * Math.cos(t) * 0.7, y + r * Math.cos(t) * 0.7, z + r * Math.sin(t))); }
    return poly(hull(pts));
  };

  // the stand: base plate, rod, two clamp arms reaching the glass from behind
  const [br, bi] = rings(-30, -54, 30, 30, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  const [rr, ri] = rings(ROD[0] - 2.5, ROD[1] - 2.5, ROD[0] + 2.5, ROD[1] + 2.5, 2.5, 0.8);
  put(solid(g), prism(P, front, rr, ri, 5, 186));
  for (const z of [96, 150]) mk("path", { class: "sil", d: bar([ROD[0], ROD[1], z], [0, -8, z], 2.2) }, g);
  // the flask and its neck, with the solvent left in it
  mk("path", { class: "sil", d: sphere(29, 24) }, g);
  mk("path", { class: "nf lo", d: poly(ringD(21.5, 18)) }, g);
  put(solid(g), prism(P, front, circ(6, 24), circ(5, 24), 48, Z0 - 2));
  // the chamber, the solvent behind the thimble, the thimble, the solvent in front
  put(solid(g), prism(P, front, circ(RC, 48), circ(RC - 1, 48), Z0 - 4, 118));
  const levBack = mk("path", { class: "nf hi" }, g);
  put(solid(g), prism(P, front, circ(8, 32), circ(7, 32), Z0 + 2, 106));
  const levFront = mk("path", { class: "nf hi" }, g);
  // the siphon arm, out to the left and back into the neck
  const L = [-1 / Math.SQRT2, 1 / Math.SQRT2], at = (r, z) => P(L[0] * r, L[1] * r, z);
  const arm = (o) => [at(RC - 1, Z0 + o), at(18 + o, Z0 + o), at(18 + o, ZS + 4 + o), at(24 - o, ZS + 4 + o), at(24 - o, 50 + o), at(5, 50 + o)];
  const outer = arm(-1.6), inner = arm(1.6).reverse();
  const siphon = mk("path", { class: "sil", d: poly(fillet(outer.concat(inner), [0, 1.5, 3, 3, 3, 0, 0, 2, 3, 3, 1.5, 0])) }, g);
  // the condenser: neck, jacket, its bulbs, two hose nubs on the right
  put(solid(g), prism(P, front, circ(6, 24), circ(5, 24), 118, 124));
  put(solid(g), prism(P, front, circ(10, 40), circ(9, 40), 124, 180));
  mk("path", { class: "nf lo", d: [138, 151, 164].map((z) => poly(ringD(6, z))).join("") }, g);
  for (const z of [132, 170]) mk("path", { class: "sil", d: bar([7, -7, z], [16, -16, z], 2.2) }, g);

  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = -1, want = REST, siph = false;
  const cx = P(0, 0, 0)[0], yAt = (z) => P(0, 0, z)[1];
  function draw() {
    const z = Math.round(h.x * 20) / 20;
    if (z === last) return;
    last = z;
    const ring = circ(RC - 1.2, 48);
    levBack.setAttribute("d", open(run(ring, (q) => !front(q)).map((q) => P(q.u, q.v, z))));
    const fr = run(ring, front), a = fr[0], b = fr[fr.length - 1];
    levFront.setAttribute("d", open([P(a.u, a.v, Z0)].concat(fr.map((q) => P(q.u, q.v, z)), [P(b.u, b.v, Z0)])));
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);
  function retarget(z) {
    siph = z !== null && z >= ZS;
    h.t = z === null ? REST : siph ? Z0 : clamp(z, Z0, ZS);
    levBack.classList.toggle("hi", !siph); levFront.classList.toggle("hi", !siph);
    siphon.classList.toggle("hi", siph);
    read.textContent = z === null ? "rest" : `${Math.round(((h.t - Z0) / (ZS - Z0)) * ML)} ml`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      if (Math.abs(p[0] - cx) > 70 || p[1] > yAt(40) || p[1] < yAt(130)) return retarget(null);
      retarget(lerp(Z0, ZS, (yAt(Z0) - p[1]) / (yAt(Z0) - yAt(ZS))));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "soxhlet",
  means: "A Soxhlet extractor on a clamp stand: solvent fills the chamber to the pointer's height, then siphons back down.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[187, 175], [187, 150], [187, 128], null],
  mount,
});
