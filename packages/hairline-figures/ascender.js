/**
 * Ascender: a rope ascender clamped on a rope that rises out of a coil on the
 * ground, a handle with a finger hole, a cam at the rope and a sling eye at its
 * foot. The pointer is a height on the rope: the ascender slides up or down
 * the rope toward it on a spring. At rest it sits low on the rope, bright. The
 * slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous position on a spring; the hit reads the rope's
 * fixed screen line, never the ascender.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOPR = 128, ZMIN = 10, ZMAX = 36, REST = 20, T = 5, K = 1.45;
const PROF = [[-5, 8], [-5, 48], [1, 54], [11, 52], [24, 30], [26, 7], [20, 0], [3, 0]];
const PR = [3, 4, 4, 5, 8, 5, 3, 3];
const HOLE = [[9, 9], [19, 9], [19, 24], [13, 33], [9, 29]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-20, -20, 0], [20, 20, 0], [20, -20, 0], [-20, 20, 0], [0, 0, TOPR], [38, -6, ZMAX + 78]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // a coil of spare rope on the ground, the rope rising out of it
  const coil = solid(g);
  put(coil, prism(P, front, circ(20, 48), circ(18.6, 48), 0, 7));
  mk("path", { class: "nf lo", d: poly(circ(9, 32).map((q) => P(q.u, q.v, 7))) + poly(circ(14, 40).map((q) => P(q.u, q.v, 7))) }, coil.g);
  put(solid(g), prism(P, front, circ(2.6, 20), circ(1.6, 20), 7, TOPR));
  const grp = mk("g", {}, g);
  const sil = mk("path", { class: "sil hi" }, grp), face = mk("path", { class: "nf lo" }, grp);
  const sc = (a) => a.map(([x, z]) => [x * K, z * K]);
  const prof = fillet(sc(PROF), PR.map((r) => r * K), 4), hole = fillet(sc(HOLE), [4, 4, 4, 4, 4], 4);
  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw(z) {
    if (z === last) return;
    last = z;
    const at = (pts, y) => pts.map(([x, zz]) => P(x, y, z + zz));
    const near = at(prof, T), far = at(prof, -T);
    sil.setAttribute("d", poly(hull(near.concat(far))));
    const cam = circ(4.5 * K, 16).map((q) => P(3 * K + q.u, T, z + 42 * K + q.v));
    const eye = circ(2.6 * K, 14).map((q) => P(19 * K + q.u, T, z + 4.5 * K + q.v * 0.9));
    face.setAttribute("d", poly(near) + poly(at(hole, T)) + poly(cam) + poly(eye));
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(h.x); return m; });
  bag.add(B.unregister);

  const [ax, ay0] = P(0, 0, 0), ay1 = P(0, 0, 1)[1];
  let over = false;
  function aim(t) {
    h.t = t;
    read.textContent = over ? Math.round(t) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const z = (ay0 - sy) / (ay0 - ay1);
      over = Math.abs(sx - ax) < 80 && z > -10 && z < TOPR + 10;
      aim(over ? clamp(Math.round(z - 38), ZMIN, ZMAX) : REST);
    },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST);
  draw(REST);
  return {
    set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ascender",
  means: "A rope ascender on a rope rising from a coil: it slides up or down the rope to the height under the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[197, 200], [197, 76], [197, 140], null],
  mount,
});
