/**
 * Motometer: the round thermometer that stood on a vintage car's radiator
 * cap. A fluted cap screws onto the neck, a stem lifts a glass-fronted round
 * gauge with a swept wing either side, and in the gauge's face a tube with a
 * bulb holds the column, a scale of ticks beside it. The pointer's height is
 * the engine's heat: the column rises on a spring as the pointer moves up and
 * falls as it moves down. The column is the one bright mark, low at rest.
 * The slider is how quickly the column follows.
 *
 * The pattern: a continuous level (terrain's spring, on one number); the hit
 * is the pointer's own height on the stage, which no geometry moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 46, R = 24, T = 7, PHI = (37 * Math.PI) / 180, W0 = -12, W1 = 16, REST = 0.22;
const N = [Math.cos(PHI), Math.sin(PHI)], E = [Math.sin(PHI), -Math.cos(PHI)];
// a point in the gauge's face plane: s across, w up from the centre, off toward the viewer
const F = (s, w, off) => [N[0] * off + E[0] * s, N[1] * off + E[1] * s, ZC + w];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [F(-56, 16, 0), F(56, 16, 0), F(0, R + 5, 0), [13, 13, 0], [-13, -13, 0], [13, -13, 0], [-13, 13, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const Q = (s, w, off) => P(...F(s, w, off));
  const ring = (r, off, cs = 0, cw = 0, n = 48) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return Q(cs + r * Math.cos(t), cw + r * Math.sin(t), off); });
  const g = mk("g", {}, svg);

  // the fluted cap and the stem
  put(solid(g), prism(P, front, circ(13, 48), circ(11.6, 48), 0, 7));
  mk("path", { class: "nf lo", d: circ(13, 24).filter(front).map((q) => seg(P(q.u, q.v, 1.2), P(q.u, q.v, 5.8))).join("") }, g);
  put(solid(g), prism(P, front, circ(9, 40), circ(7.8, 40), 7, 9.5));
  put(solid(g), prism(P, front, circ(3.6, 24), null, 9.5, ZC - R + 3));
  // the knob on top, then the wings, both behind the gauge
  mk("path", { class: "sil", d: poly(hull(ring(3.2, -1.5, 0, R + 3, 20).concat(ring(3.2, 1.5, 0, R + 3, 20)))) }, g);
  const wing = (k) => fillet([[22, 8], [50, 18], [56, 13], [48, 5], [22, -6]].map(([s, w]) => [k * s, w]), [3, 2.5, 2.5, 3, 3], 4);
  for (const k of [-1, 1]) {
    const pts = wing(k);
    mk("path", { class: "sil", d: poly(pts.map(([s, w]) => Q(s, w, -1))) }, g);
    mk("path", { class: "nf lo", d: seg(Q(k * 26, 4, -1), Q(k * 48, 13, -1)) + seg(Q(k * 26, -1, -1), Q(k * 44, 7, -1)) }, g);
  }
  // the gauge: a short drum seen a little from the side, the glass ring on its face
  mk("path", { class: "sil", d: poly(hull(ring(R, -T / 2).concat(ring(R, T / 2)))) }, g);
  mk("path", { class: "nf lo", d: poly(ring(R, T / 2)) + poly(ring(R - 3.5, T / 2)) }, g);
  const ticks = [];
  for (let w = W0 + 2; w <= W1 - 1; w += 3.2) {
    const big = Math.round((w - W0 - 2) / 3.2) % 2 === 0;
    for (const k of [-1, 1]) ticks.push(seg(Q(k * 4.4, w, T / 2), Q(k * (big ? 8 : 6.5), w, T / 2)));
  }
  mk("path", { class: "nf lo", d: ticks.join("") }, g);
  const tube = [];
  for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI; tube.push(Q(2.4 * Math.cos(t), W1 + 2.4 * Math.sin(t), T / 2)); }
  tube.push(Q(-2.4, W0, T / 2), Q(2.4, W0, T / 2));
  mk("path", { class: "nf lo", d: poly(tube) }, g);
  const column = mk("path", { class: "nf hi" }, g);
  mk("path", { class: "lo", d: poly(ring(4.4, T / 2, 0, W0 - 3.2, 24)) }, g);
  const bulb = Q(0, W0 - 3.2, T / 2);
  mk("circle", { class: "dot", r: 2, cx: bulb[0], cy: bulb[1] }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;
  function draw() {
    const lv = clamp(sp.x, 0, 1);
    if (Math.abs(lv - drawn) < 1e-4) return;
    drawn = lv;
    const top = W0 + 1 + lv * (W1 - W0 - 1), cap = [];
    for (let i = 0; i <= 6; i++) { const t = (i / 6) * Math.PI; cap.push(Q(1.3 * Math.cos(t), top + 1.3 * Math.sin(t), T / 2)); }
    column.setAttribute("d", poly([Q(-1.3, W0 - 1, T / 2), Q(1.3, W0 - 1, T / 2), ...cap]));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over == null ? REST : over;
    read.textContent = over == null ? "rest" : Math.round(30 + over * 70) + "°C";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = clamp((262 - p[1]) / 190, 0, 1); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "motometer",
  means: "A radiator-cap thermometer from a vintage car: the column in its round gauge rises as the pointer moves up.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 230], [210, 120], [190, 80], null],
  mount,
});
