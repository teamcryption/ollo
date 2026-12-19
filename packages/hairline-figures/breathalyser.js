/**
 * Breathalyser: a handheld tester standing on its base, a mouthpiece rising
 * from its shoulder and a gauge window on its face, a row of six lamps in it.
 * The nearer the pointer comes to the mouthpiece, the higher the reading
 * climbs: lamps light one by one, left to right. At rest one lamp is lit.
 * The slider is the reach of the breath (how far from the mouthpiece it reads).
 *
 * The pattern: a continuous level on a spring, picked by screen distance to a
 * part that never moves.
 */
const {
  Cam, clamp, fit, facing, fillet, flatDot, hull, place, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 52, MX0 = 17, MX = 40, MZ = 42, N = 6, REST = 0.12;
const ringX = (P, x, r, n = 24) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), MZ + r * Math.sin(t)); });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 3.4);
  fit(C, [[-18, -11, 0], [18, 11, 0], [18, -11, 0], [-18, 11, 0], [MX, 0, MZ + 5], [MX, 0, MZ - 5], [-18, -11, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-18, -11, 18, 11, 7, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, H));
  // the collar and the mouthpiece, a tube out of the right shoulder
  mk("path", { class: "sil", d: poly(hull(ringX(P, MX0, 6).concat(ringX(P, MX0 + 4, 6)))) }, g);
  mk("path", { class: "sil", d: poly(hull(ringX(P, MX0 + 4, 4).concat(ringX(P, MX, 4)))) }, g);
  mk("path", { class: "nf lo", d: poly(ringX(P, MX, 2.4)) }, g);
  // the gauge window on the +y face, its lamps inside
  const win = mk("path", { class: "nf lo" }, g);
  win.setAttribute("d", poly(fillet([[-13, 24], [13, 24], [13, 42], [-13, 42]].map(([x, z]) => P(x, 11, z)), [2.5, 2.5, 2.5, 2.5])));
  const lamps = Array.from({ length: N }, (_, k) => { const d = flatDot(g, C, 1.3, "dot off"); place(d, P(-10 + k * 4, 11, 33)); return d; });
  // a button under the window
  mk("path", { class: "nf lo", d: poly(fillet([[-5, 10], [5, 10], [5, 16], [-5, 16]].map(([x, z]) => P(x, 11, z)), [2, 2, 2, 2])) }, g);

  const lv = spring(REST);
  const tip = P(MX, 0, MZ);
  let over = false, last = -1;

  function draw() {
    const lit = Math.max(1, Math.ceil(clamp(lv.x, 0, 1) * N - 0.01));
    if (lit === last) return;
    last = lit;
    lamps.forEach((d, k) => d.setAttribute("class", k < lit ? "dot" : "dot off"));
  }
  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const d = p ? Math.hypot(p[0] - tip[0], p[1] - tip[1]) : Infinity;
    over = d < reach;
    lv.t = over ? clamp(0.15 + 0.85 * (1 - d / reach), 0.15, 1) : REST;
    win.classList.toggle("hi", over);
    win.classList.toggle("lo", !over);
    read.textContent = over ? (lv.t * 1.2).toFixed(2) + "‰" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "breathalyser",
  means: "A handheld breath tester: the nearer the pointer comes to its mouthpiece, the more lamps of the reading light up.",
  rules: [1, 3, 5, 8],
  range: [80, 130, 200],
  tour: [[180, 110], [240, 150], [283, 167], null],
  mount,
});
