/**
 * Concrete skip: a crane bucket, an open drum over a cone that narrows to a
 * discharge spout, banded, with a lifting bail and hook eye on top and a
 * hinged gate under the spout worked by a side lever. The pointer, moving down past the skip,
 * swings the gate open on a spring, up to 95°. At rest the gate hangs a
 * little open, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous angle (spotlights' spring on an angle); the hit
 * reads the pointer against a fixed screen band down the skip.
 */
const {
  Cam, circ, clamp, fit, facing, fillet, hull, open, poly, prism, proj, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 22, ZC = 44, ZT = 64, RS = 9, ZS = 18, ZB = 9, AMAX = 95, REST = 0.25;
const rad = (d) => (d * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[-R, -R, ZB], [R, R, ZB], [R, -R, ZB], [-R, R, ZB], [0, 0, 98], [12, 0, -10], [12, 10, -10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const at = (ring, z) => ring.map((q) => P(q.u, q.v, z));
  put(solid(g), prism(P, front, circ(RS, 32), null, ZB, ZS + 2));
  put(solid(g), { sil: poly(hull(at(circ(RS + 0.5, 40), ZS).concat(at(circ(R, 64), ZC)))), crease: "" });
  const drum = solid(g);
  put(drum, prism(P, front, circ(R, 64), null, ZC, ZT));
  mk("path", { d: poly(at(circ(R - 1.6, 64), ZT)), class: "nf lo" }, g);
  for (const z of [ZC + 6, ZT - 6]) mk("path", { d: open(at(run(circ(R + 0.4, 64), front), z)), class: "nf lo" }, g);
  // the bail: an inverted U across the drum, from lugs on the rim, and the hook eye
  const U = [[-R - 1, ZT], [-R - 1, 90], [R + 1, 90], [R + 1, ZT], [R - 2, ZT], [R - 2, 87], [-R + 2, 87], [-R + 2, ZT]];
  mk("path", { d: poly(fillet(U.map(([y, z]) => P(0, y, z)), [0.5, 4, 4, 0.5, 0.5, 2, 2, 0.5], 3)) }, g);
  mk("path", { d: poly(circ(4.5, 24).map((q) => P(q.u, 0, 94.5 + q.v))) }, g);
  mk("path", { d: poly(circ(2.4, 20).map((q) => P(q.u + 0.3, 0, 94.5 + q.v))), class: "nf lo" }, g);
  const gate = solid(g), lever = mk("path", {}, g);
  gate.sil.classList.add("hi");
  const lpt = (dx, dz, th) => P(-RS + dx * Math.cos(th) + dz * Math.sin(th), RS + 1.5, ZB - dx * Math.sin(th) + dz * Math.cos(th));

  /** The gate's disc, hinged on its far side (x = -RS) under the spout, swung down by th. */
  const face = (r, dz, th) => circ(r, 32).map((q) => {
    const dx = q.u + RS;
    return P(-RS + dx * Math.cos(th) + dz * Math.sin(th), q.v, ZB - dx * Math.sin(th) + dz * Math.cos(th));
  });
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const th = rad(a);
    put(gate, { sil: poly(hull(face(RS + 0.8, 0, th).concat(face(RS + 0.8, -1.6, th)))), crease: "" });
    lever.setAttribute("d", poly(fillet([lpt(1, -1, th), lpt(-1.5, 17, th), lpt(-4.5, 17, th), lpt(-2, -1, th)], [1, 1.2, 1.2, 1], 3)));
  }

  const s = spring(REST * AMAX, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(s.x); return m; });
  bag.add(B.unregister);

  const y0 = P(0, 0, ZT)[1], y1 = P(0, 0, ZB)[1], cx = P(0, 0, 0)[0];
  function hit([sx, sy]) {
    if (Math.abs(sx - cx) > 120) return null;
    return clamp((sy - y0) / (y1 - y0), 0, 1);
  }
  function setT(t) {
    s.t = (t ?? REST) * AMAX;
    read.textContent = t == null ? "rest" : Math.round(t * 100) + "%";
    B.wake();
  }
  setT(null);
  draw(REST * AMAX);
  bag.add(pointer(stage, { move: (p) => setT(hit(p)), leave: () => setT(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "concreteskip",
  means: "A crane's concrete skip: its discharge gate under the spout swings open as the pointer moves down past it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 120], [200, 180], [200, 240], null],
  mount,
});
