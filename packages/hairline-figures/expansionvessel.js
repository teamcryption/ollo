/**
 * Expansion vessel: a round tank on three legs, its two halves bolted at a
 * flange round the diaphragm, a dome on top and a pressure gauge on a stub at
 * the front. The pointer is where the gauge needle points: it swings to the
 * pointer within its sweep on a spring, and the dome bulges as the pressure
 * rises. At rest the needle sits low and bright. The slider is how quickly
 * the needle follows.
 *
 * The pattern: a continuous aim round a fixed dial; the hit is the angle
 * round the gauge's resting centre.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, ringAt, run, seg, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const R = 24, G = [21, 21, 40], GR = 10, REST = 0.18;
const U = [Math.SQRT1_2, -Math.SQRT1_2, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-R, -R, 0], [R, R, 0], [-R, -R, 78], [R, R, 78], [G[0] + 8, G[1] + 8, G[2] - GR], [G[0] + 8, G[1] + 8, G[2] + GR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const legs = [];
  for (let k = 0; k < 3; k++) { const a = 0.5 + (k * Math.PI * 2) / 3; legs.push(seg(P(18 * Math.cos(a), 18 * Math.sin(a), 0), P(18 * Math.cos(a), 18 * Math.sin(a), 12))); }
  mk("path", { class: "nf sil", d: legs.join("") }, g);
  put(solid(g), prism(P, front, circ(R, 56), circ(R - 1.6, 56), 10, 34));
  put(solid(g), prism(P, front, circ(R + 2, 56), circ(R + 0.8, 56), 34, 37));
  put(solid(g), prism(P, front, circ(R, 56), null, 37, 58));
  const dome = mk("path", { class: "sil" }, g);
  const domeCr = mk("path", { class: "nf lo" }, g);
  // the gauge: a stub, a dial facing the viewer, two end ticks, the needle
  const at = (r, a, c = G) => P(c[0] + r * Math.cos(a) * U[0], c[1] + r * Math.cos(a) * U[1], c[2] + r * Math.sin(a));
  mk("path", { class: "nf sil", d: seg(P(16, 16, G[2]), P(G[0], G[1], G[2])) }, g);
  const ring = (r, c) => Array.from({ length: 40 }, (_, i) => at(r, (i / 40) * Math.PI * 2, c));
  const back = [G[0] - 2, G[1] - 2, G[2]];
  mk("path", { class: "sil", d: poly(hull(ring(GR, back).concat(ring(GR, G)))) }, g);
  mk("path", { class: "nf lo", d: poly(ring(GR - 2, G)) }, g);
  for (const a of [1.25 * Math.PI, -0.25 * Math.PI]) place(mk("circle", { r: 1, class: "dot off" }, g), at(GR - 4, a));
  const needle = mk("path", { class: "nf hi" }, g);
  mk("circle", { r: 1.6, class: "dot m", cx: at(0, 0)[0], cy: at(0, 0)[1] }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const f = sp.x;
    if (Math.abs(f - drawn) < 1e-4) return;
    drawn = f;
    const a = 1.25 * Math.PI - f * 1.5 * Math.PI;
    needle.setAttribute("d", seg(at(0, 0), at(GR - 3, a)));
    const d = 5 + 13 * f, top = circ(R, 56), mid = circ(R * 0.72, 40), cap = circ(R * 0.3, 24);
    dome.setAttribute("d", poly(hull(ringAt(P, top, 58).concat(ringAt(P, mid, 58 + d * 0.7), ringAt(P, cap, 58 + d)))));
    domeCr.setAttribute("d", open(ringAt(P, run(circ(R - 1.4, 56), front), 58.5)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const H = at(0, 0);
  function retarget(f) {
    sp.t = f ?? REST;
    read.textContent = f != null ? (f * 4).toFixed(1) + " bar" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - H[0], dy = H[1] - p[1], r = Math.hypot(dx, dy);
      if (r > 150) return retarget(null);
      if (r < 3) return;
      let t = (((225 - (Math.atan2(dy, dx) * 180) / Math.PI) % 360) + 360) % 360;
      if (t > 270) t = t > 315 ? 0 : 270;
      retarget(t / 270);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "expansionvessel",
  means: "An expansion vessel with a gauge: the needle swings to the pointer and the dome bulges as the pressure rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[112, 261], [200, 166], [288, 153], null],
  mount,
});
