/**
 * Hand boiler: a glass toy of two bulbs, the lower one on a small foot,
 * joined by a tube that rises in tight zigzag bends to the upper bulb. Hold
 * the lower bulb and the warmth drives the liquid up the tube into the top.
 * The pointer is the warm hand: the nearer it comes to the lower bulb, the
 * more liquid climbs, on a spring, the lower level falling as the upper one
 * rises. At rest a little liquid sits in the top bulb, its level bright. The
 * slider is how much can climb, in percent.
 *
 * The pattern: a continuous falloff (terrain's spring, on one level); the hit
 * is against the lower bulb's rest centre on screen, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R0 = 30, Z0 = 33, R1 = 23, Z1 = 128, REST = 12, Q = Math.SQRT1_2;
const E = (r, z) => [r * Q, -r * Q, z];

function mount({ stage, svg, read }, value) {
  let max = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.02);
  fit(C, [[0, 0, 0], E(-R0, Z0), E(R0, Z0), [R0 * Q, R0 * Q, Z0], [-R0 * Q, -R0 * Q, Z0], [0, 0, Z1 + R1], E(-R1, Z1), E(R1, Z1)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ball = (cz, r, cls) => {
    const pts = [];
    for (let i = -6; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); pts.push(...circ(r * Math.cos(t), 40).map((q) => P(q.u, q.v, cz + r * Math.sin(t)))); }
    return mk("path", { class: cls, d: poly(hull(pts)) }, g);
  };
  const level = (el, cz, r, f) => {
    const z = cz - r + 2 * r * clamp(f, 0.04, 0.96), rr = Math.sqrt(r * r - (z - cz) * (z - cz));
    el.setAttribute("d", open(run(circ(rr, 48), front).map((q) => P(q.u, q.v, z))));
  };

  put(solid(g), prism(P, front, circ(13, 40), circ(11.6, 40), 0, 3.4));
  ball(Z0, R0, "sil");
  const low = mk("path", { class: "nf lo" }, g);
  // the tube, bent in zigzags on its way up, and its neck into each bulb
  const tube = [[0, 0, Z0 + R0 - 2], [0, 0, Z0 + R0 + 6], E(15, 76), E(-15, 84), E(15, 92), E(-15, 100), [0, 0, 104], [0, 0, Z1 - R1 + 2]];
  mk("path", { class: "nf sil", d: open(tube.map((p) => P(...p))) }, g);
  put(solid(g), prism(P, front, circ(3.4, 20), null, Z0 + R0 - 3, Z0 + R0 + 3));
  ball(Z1, R1, "sil");
  const up = mk("path", { class: "nf hi" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const v = clamp(sp.x, 0, 100);
    if (v === last) return;
    last = v;
    level(up, Z1, R1, v / 100);
    level(low, Z0, R0, 0.82 - 0.66 * (v / 100));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const c0 = P(0, 0, Z0);
  function aim(p) {
    let t = REST, on = false;
    if (p) {
      const dd = Math.hypot(p[0] - c0[0], p[1] - c0[1]);
      if (dd < 160) { on = true; t = lerp(REST + 6, max, clamp(1 - (dd - 30) / 120, 0, 1)); }
    }
    sp.t = t;
    read.textContent = on ? Math.round(t) + "%" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "handboiler",
  means: "A hand boiler: as the pointer, the warm hand, nears the lower bulb, liquid climbs the zigzag tube into the top bulb.",
  rules: [1, 3, 5, 8],
  range: [60, 80, 95],
  tour: [[200, 234], [262, 160], [140, 110], null],
  mount,
});
