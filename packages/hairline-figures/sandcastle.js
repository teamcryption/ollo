/**
 * Sandcastle: two square tiers and a round tower on a patch of sand, a door
 * in the front, a little flag on a stick at the top. The pointer over the
 * castle runs the flag up its stick; at rest it flies at half mast, bright.
 * The slider is how high it goes.
 */
const { Cam, fit, facing, prism, proj, rings, circ, spring, stepS, disposer, mk, pointer, put, register, solid, open, poly } = HL;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const T = 44, POLE = 24, REST = 12;
function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[0, 0, 0], [90, 90, 0], [90, 0, 0], [0, 90, 0], [45, 45, T + POLE + 2]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  box(0, 0, 90, 90, 14, 2, 0, 2);
  box(18, 18, 72, 72, 3, 1.4, 2, 16);
  // the door, an arch in the near face (y = 72)
  const arch = [];
  for (let k = 0; k <= 12; k++) { const a = Math.PI * (k / 12); arch.push(P(45 + 5 * Math.cos(a), 72, 11 + 5 * Math.sin(a))); }
  mk("path", { class: "nf sil", d: open([P(50, 72, 2), ...arch, P(40, 72, 2)]) }, g);
  box(28, 28, 62, 62, 2.5, 1.2, 16, 30);
  // crenels round the top tier
  for (const [x, y] of [[28, 28], [62, 28], [28, 62], [62, 62], [45, 62], [62, 45]]) box(x - 3, y - 3, x + 3, y + 3, 1, 0.6, 30, 34);
  put(solid(g), prism(P, front, disc(45, 45, 8), disc(45, 45, 6.8), 30, T));
  mk("path", { class: "nf sil", d: open([P(45, 45, T), P(45, 45, T + POLE)]) }, g);
  const flag = mk("path", { class: "hi" }, g);
  const h = spring(REST);
  function draw(z) { const t = T + z; flag.setAttribute("d", poly([P(45, 45, t), P(45, 45, t - 7), P(45 + 12, 45 - 1, t - 3.5)])); }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(h.x); return m; });
  bag.add(B.unregister);
  const mid = P(45, 45, 20);
  let on = null;
  function set(v) { if (v === on) return; on = v; h.t = v ? REST + lift : REST; read.textContent = v ? "flag up" : "rest"; B.wake(); }
  set(false);
  bag.add(pointer(stage, { move: ([x, y]) => set(Math.hypot(x - mid[0], y - mid[1]) < 100), leave: () => set(false) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; if (on) { h.t = REST + v; B.wake(); } }, destroy: bag.dispose };
}
hairline({
  name: "sandcastle",
  means: "A sandcastle: the pointer over it runs the little flag up its stick to the top, and at rest it flies at half mast.",
  rules: [1, 3, 5, 6],
  range: [4, 10, 11],
  tour: [[200, 150], [220, 175], [180, 140], null],
  mount,
});
