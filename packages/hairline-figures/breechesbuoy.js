/**
 * Breeches buoy: a cork life ring with canvas breeches hung under it, slung
 * from a pulley block that rides a taut rescue line between two posts, with
 * the whip line just under it. The pointer picks a place along the line: the
 * block travels there on a spring and the buoy swings behind it as it goes.
 * At rest the buoy waits a third of the way out, its ring bright. The slider
 * is how quickly the block runs (a stiffer or softer spring).
 *
 * The pattern: a continuous position (spotlights' spring); the hit is the
 * pointer's place along the line's rest projection, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 56, PH = 64, LZ = 58, RZ = 32, RO = 13, RI = 7.5, XMAX = 38, REST = -18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-PX - 10, -10, -3], [PX + 10, 10, -3], [-PX - 10, 10, -3], [PX + 10, -10, -3], [-PX, 0, PH + 3], [PX, 0, PH + 3], [0, 0, RZ - 27]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const shift = (ring, dx) => ring.map((q) => ({ ...q, u: q.u + dx }));

  function post(x) {
    const [fr, fi] = rings(x - 10, -10, x + 10, 10, 4, 1.2);
    put(solid(g), prism(P, front, fr, fi, -3, 0));
    const [pr, pi] = rings(x - 3.5, -3.5, x + 3.5, 3.5, 1.6, 0.8);
    put(solid(g), prism(P, front, pr, pi, 0, PH));
    const [cr, ci] = rings(x - 5, -5, x + 5, 5, 2, 0.8);
    put(solid(g), prism(P, front, cr, ci, PH, PH + 3));
  }
  post(-PX);
  const whip = mk("path", { class: "nf lo" }, g), line = mk("path", { class: "nf" }, g);
  const backSlings = mk("path", { class: "nf lo" }, g);
  const legs = [solid(g), solid(g)];
  const ring = solid(g), hole = mk("path", { class: "nf lo" }, ring.g);
  ring.sil.classList.add("hi");
  const nearSlings = mk("path", { class: "nf lo" }, g);
  const block = solid(g);
  post(PX);

  const bx = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let lastKey = "";

  function draw() {
    const sw = clamp(-bx.v * 0.06, -7, 7), x = bx.x, cx = x + sw;
    const key = x.toFixed(2) + "," + sw.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    const sag = 3 * (1 - (x / PX) ** 2), bz = LZ - sag;
    line.setAttribute("d", open([P(-PX, 0, LZ), P(x, 0, bz), P(PX, 0, LZ)]));
    whip.setAttribute("d", open([P(-PX, 0, LZ - 6), P(x, 0, bz - 6), P(PX, 0, LZ - 6)]));
    const [kr, ki] = rings(x - 3.5, -2.5, x + 3.5, 2.5, 1.4, 0.6);
    put(block, prism(P, front, kr, ki, bz - 8, bz + 1.5));
    const top = P(x, 0, bz - 8), at = (a) => P(cx + 10 * Math.cos(a), 10 * Math.sin(a), RZ);
    backSlings.setAttribute("d", [-0.75, -0.25, 0.75].map((k) => seg(top, at(k * Math.PI))).join(""));
    nearSlings.setAttribute("d", seg(top, at(0.25 * Math.PI)));
    // the breeches: canvas from the ring's hole down to two short legs, far leg first
    const waist = circ(RI, 24);
    legs.forEach((leg, k) => {
      const sg = k ? 1 : -1, w = waist.filter((q) => q.u * sg >= -0.5).map((q) => P(cx + q.u, q.v, RZ - 3));
      const hem = [[1, -3.5], [7.5, -3.5], [7.5, 3.5], [1, 3.5]].map(([u, v]) => P(cx + sg * u, v, RZ - 26));
      leg.sil.setAttribute("d", poly(hull(w.concat(hem))));
      leg.cr.setAttribute("d", open([[1, 3.5], [7.5, 3.5], [7.5, -3.5]].map(([u, v]) => P(cx + sg * u, v, RZ - 23))));
    });
    put(ring, prism(P, front, shift(circ(RO, 40), cx), shift(circ(RO - 1, 40), cx), RZ - 3.5, RZ));
    hole.setAttribute("d", poly(shift(circ(RI, 32), cx).map((q) => P(q.u, q.v, RZ))));
  }

  const B = register(stage, (dt) => { const m = stepS(bx, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's place along the line as drawn at rest, in a band under it
  const A = P(-PX, 0, LZ), Z = P(PX, 0, LZ), dx = Z[0] - A[0], dy = Z[1] - A[1], L2 = dx * dx + dy * dy;
  function hit([sx, sy]) {
    const t = ((sx - A[0]) * dx + (sy - A[1]) * dy) / L2;
    const off = sy - (A[1] + t * dy);
    if (t < -0.05 || t > 1.05 || off < -30 || off > 110) return null;
    return clamp(lerp(-PX, PX, t), -XMAX, XMAX);
  }
  function set(x) {
    bx.t = x ?? REST;
    read.textContent = x == null ? "rest" : Math.round((x + PX) / 2) + " m";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return {
    set: (v) => { bx.k = 100 * v; bx.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "breechesbuoy",
  means: "A breeches buoy on a rescue line between two posts: the block runs along the line to the pointer and the buoy swings after it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[138, 127], [171, 143], [262, 189], null],
  mount,
});
