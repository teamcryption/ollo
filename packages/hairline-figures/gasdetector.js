/**
 * Gas detector: a portable gas detector in its rubber boot, a sensor grille
 * on its top, a display window on the front holding a bar graph of eight
 * bars, two buttons under it and a belt clip on its side. The nearer the
 * pointer comes to the sensor, the higher the bar graph rises, on a spring,
 * and the top lit bar is the bright one. At rest a low reading, two bars and
 * a half, the half bar bright. The slider is the reach of the sensor.
 *
 * The pattern: a continuous read (spring on a level); the hit is the
 * pointer's distance to the sensor's rest point on screen, which never moves.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, seg,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const W = 18, D = 11, H = 74, N = 8, ZB = 38, REST = 2.5;

function mount({ stage, svg, read }, value) {
  let reach = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 3.4);
  fit(C, [[-W, -D, 0], [W + 3, D, 0], [W + 3, -D, 0], [-W, D, 0], [-W, -D, H], [W, D, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  { const [r, i] = rings(-W, -D, W, D, 7, 2); put(solid(g), prism(P, front, r, i, 0, H)); }
  // the sensor grille: four ports on the top
  let ports = "";
  for (const [x, y] of [[-7, -3], [-2, 3], [3, -3], [8, 3]]) {
    const pts = [];
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; pts.push(P(x + 2 * Math.cos(a), y + 2 * Math.sin(a), H)); }
    ports += poly(pts);
  }
  mk("path", { class: "nf lo", d: ports }, g);
  // the front: display window, two buttons, the alarm strip
  const F = (x, z) => P(x, D + 0.1, z);
  mk("path", { class: "nf", d: poly(rrect(-13, ZB - 4, 13, 66, 3, 4).map((q) => F(q.u, q.v))) }, g);
  let btn = seg(F(-12, 70), F(12, 70));
  for (const bx of [-6, 6]) {
    const pts = [];
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; pts.push(F(bx + 3.4 * Math.cos(a), 20 + 3.4 * Math.sin(a))); }
    btn += poly(pts);
  }
  mk("path", { class: "nf lo", d: btn }, g);
  // the belt clip on the near side
  { const [r, i] = rings(W - 1, -4, W + 3, 4, 1.5, 0.6); put(solid(g), prism(P, front, r, i, 26, 62)); }

  const bars = [];
  for (let i = 0; i < N; i++) bars.push({ x: -11 + i * 2.85, h: 5 + i * 2.6, el: mk("path", { class: "nf lo" }, g), last: "" });

  const sp = spring(REST);
  function draw() {
    const L = clamp(sp.x, 0, N), top = Math.ceil(L - 0.05) - 1;
    bars.forEach((b, i) => {
      const h = b.h * clamp(L - i, 0, 1), key = h.toFixed(2) + (i === top);
      if (key === b.last) return;
      b.last = key;
      b.el.setAttribute("d", h < 0.4 ? seg(F(b.x, ZB), F(b.x + 1.9, ZB)) : poly([F(b.x, ZB), F(b.x + 1.9, ZB), F(b.x + 1.9, ZB + h), F(b.x, ZB + h)]));
      b.el.classList.toggle("hi", i === top);
      b.el.classList.toggle("lo", i !== top);
    });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const S0 = P(0, 0, H);
  function aim(p) {
    if (!p) { sp.t = REST; read.textContent = "rest"; B.wake(); return; }
    const d = Math.hypot(p[0] - S0[0], p[1] - S0[1]);
    const L = N * clamp((reach - d) / (reach - 25), 0, 1);
    sp.t = L;
    read.textContent = `${Math.round((L / N) * 500)} ppm`;
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "gasdetector",
  means: "A portable gas detector: the nearer the pointer comes to its sensor, the higher its bar graph rises.",
  rules: [1, 3, 5, 8],
  range: [170, 240, 310],
  tour: [[196, 67], [196, 140], [210, 230], null],
  mount,
});
