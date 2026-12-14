/**
 * Westphal balance: a column on a footed base with a knife-edge head, the
 * beam balanced on it, a counterweight on the short arm and a glass plummet
 * hung from the long arm into a jar of liquid on the base. The pointer is how
 * dense the liquid reads: the lower it goes beside the jar, the further the
 * beam tips and the deeper the plummet sinks, and the read-out gives g/cm³.
 * At rest the beam tips a little, bright. The slider is how quickly it swings.
 *
 * The pattern: a continuous value from the pointer's height (terrain's
 * spring); the hit is a fixed band of the screen, taken at rest.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const PZ = 104, BL = -30, BR = 52, HX = 46, WIRE = 40, JR = 14, JZ = 54, LZ = 44, A0 = -6, A1 = 22, REST = 6;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-34, -24, 0], [64, 24, 0], [64, -24, 0], [-34, 24, 0], [BL, 0, PZ + 14], [BR, 0, PZ + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2.5, b = 1.2) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const cyl = (s, x, y, r, z0, z1, b = 1.2) => put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));

  for (const [x, y] of [[-26, -18], [-26, 18]]) cyl(solid(g), x, y, 3.5, 0, 3, 1);
  box(-34, -24, 64, 24, 3, 9, 6, 2);
  cyl(solid(g), 60, 0, 3.5, 0, 3, 1);
  box(-6, -6, 6, 6, 9, PZ - 6, 3, 1.4);
  box(-8, -7, 8, 7, PZ - 8, PZ - 2, 3, 1.4);
  // the jar: glass, open, with the liquid's surface inside it
  mk("path", { class: "nf sil", d: poly(hull(ringAt(P, disc(HX, 0, JR, 44), 9).concat(ringAt(P, disc(HX, 0, JR, 44), JZ)))) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(HX, 0, JR - 1.5, 44), LZ)) }, g);
  mk("path", { class: "nf", d: poly(ringAt(P, disc(HX, 0, JR, 44), JZ)) }, g);
  const wire = mk("path", { class: "nf lo" }, g), bob = solid(g), stem = solid(g);
  const weight = solid(g), beam = mk("path", { class: "sil hi" }, g), hook = mk("path", { class: "nf" }, g);
  const fork = solid(g);
  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function rod(p0, p1, r) {
    const pts = [];
    for (const [x, z] of [p0, p1]) for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; pts.push(P(x, r * Math.cos(t), z + r * Math.sin(t))); }
    return poly(hull(pts));
  }
  function draw() {
    if (a.x === last) return;
    last = a.x;
    const t = (a.x * Math.PI) / 180, at = (s) => [s * Math.cos(t), PZ - s * Math.sin(t)];
    const [hx, hz] = at(HX), top = hz - WIRE;
    wire.setAttribute("d", open([P(hx, 0, hz), P(hx, 0, top + 2)]));
    cyl(stem, hx, 0, 1.4, top, top + 3, 0.5);
    cyl(bob, hx, 0, 4, top - 20, top, 1);
    const [wx, wz] = at(BL + 4);
    cyl(weight, wx, 0, 6, wz - 5, wz + 5, 1.4);
    beam.setAttribute("d", rod(at(BL), at(BR), 2.6));
    hook.setAttribute("d", open([P(hx, 0, hz - 2.6), P(hx + 1.5, 0, hz - 5), P(hx, 0, hz - 6.5)]));
    cyl(fork, 0, 0, 3, PZ + 2, PZ + 6, 1);
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  const yHi = P(HX, 0, PZ)[1], yLo = P(HX, 0, 20)[1], xm = P(HX, 0, 40)[0];
  function aim(p) {
    const on = p && Math.abs(p[0] - xm) < 90 && p[1] > yHi - 40 && p[1] < yLo + 40;
    const u = on ? clamp((p[1] - yHi) / (yLo - yHi), 0, 1) : null;
    a.t = u === null ? REST : A0 + u * (A1 - A0);
    read.textContent = u === null ? "rest" : (0.7 + u * 0.6).toFixed(3);
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "westphal",
  means: "A Westphal balance: the beam tips on its knife edge and the glass plummet sinks deeper into the jar toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[241, 224], [241, 150], [241, 110], null],
  mount,
});
