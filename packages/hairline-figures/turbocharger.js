/**
 * Turbocharger: the compressor's snail housing, its outlet running off at the
 * side, and the impeller showing in the inlet bore. The nearer the pointer
 * comes to the inlet, the further the impeller spins up on its spring. At rest
 * it stands still with one blade bright.
 *
 * The pattern: one continuous value (a spring on the impeller's angle); the hit
 * is on the housing's top plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, unproj, open, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TAU = Math.PI * 2, H = 18, LIP = 24, NB = 7, REST = 0.4;
const ringOf = (pts) => pts.map(([u, v]) => { const n = Math.hypot(u, v) || 1; return { u, v, nu: u / n, nv: v / n }; });
const snail = (off) => ringOf(Array.from({ length: 64 }, (_, i) => { const a = -(i / 64) * TAU, r = 28 + 10 * (i / 64) - off; return [r * Math.cos(a), r * Math.sin(a)]; }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-30, -30, 0], [30, 30, 0], [-30, 30, 0], [39, -46, 0], [39, -46, 16], [-30, -30, LIP + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [or, oi] = rings(26, -46, 38, -6, 5, 1.2);
  put(solid(g), prism(P, front, or, oi, 3, 15));
  put(solid(g), prism(P, front, snail(0), snail(1.6), 0, H));
  const lip = solid(g);
  put(lip, prism(P, front, circ(18, 64), circ(16.4, 64), H, LIP));
  mk("path", { class: "nf lo", d: open(circ(14.6, 48).map((q) => P(q.u, q.v, LIP)).concat([P(14.6, 0, LIP)])) }, g);
  const blades = mk("path", { class: "nf sil" }, g), first = mk("path", { class: "nf sil hi" }, g);
  put(solid(g), prism(P, front, circ(3.4, 20), circ(2.4, 20), LIP - 2, LIP + 2.5));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function blade(a) {
    const pts = [];
    for (let j = 0; j <= 8; j++) { const r = 3.6 + (j / 8) * 10.6, t = a + 0.9 * (j / 8); pts.push(P(r * Math.cos(t), r * Math.sin(t), LIP)); }
    return open(pts);
  }
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    let d = "";
    for (let k = 1; k < NB; k++) d += blade(sp.x + (k * TAU) / NB);
    blades.setAttribute("d", d);
    first.setAttribute("d", blade(sp.x));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let q = -1;
  function retarget() {
    sp.t = REST + (q < 0 ? 0 : q * 1.5 * TAU);
    blades.classList.toggle("hi", q >= 0);
    read.textContent = q < 0 ? "rest" : Math.round(20 + q * 160) + "k rpm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H), d = Math.hypot(x, y);
      q = d > 50 ? -1 : clamp(1.1 - d / 44, 0, 1);
      retarget();
    },
    leave: () => { q = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "turbocharger",
  means: "A turbocharger's snail housing: the nearer the pointer comes to the inlet, the further the impeller spins up.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 150], [250, 180], [150, 200], null],
  mount,
});
