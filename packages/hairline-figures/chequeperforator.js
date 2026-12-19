/**
 * Cheque perforator: a base plate, a head block at the back, a long punch
 * lever hinged on the head with a knob at its end, a plunger under the lever
 * and a cheque lying under the plunger with a row of pin marks across it. The
 * pointer's height over the lever is how far the lever comes down, on a
 * spring; the plunger follows it and the pins it has driven light up, which
 * the read-out counts. At rest the lever stands raised, bright. The slider is
 * how quickly the lever follows (a stiffer or softer spring).
 *
 * The pattern: a continuous level (terrain's spring, on one angle); the hit
 * reads the lever's travel between its fixed ends, which never move.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, spring, stepS, clamp, rad,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const PX = 14, PZ = 34, L = 64, UP = 40, DOWN = -1, RESTA = 33, NX = 36, N = 9;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[0, -22, 0], [86, 22, 0], [86, -22, 0], [0, 22, 0], [PX + L * Math.cos(rad(UP)), 0, PZ + L * Math.sin(rad(UP)) + 6]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, -22, 86, 22, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, 6));
  const [hr, hi] = rings(4, -15, 26, 15, 4, 1.5);
  put(solid(g), prism(P, front, hr, hi, 6, PZ - 3));
  // the cheque under the plunger, and its row of pins across it
  const [cr, ci] = rings(28, -18, 80, 18, 1.5, 0.8);
  put(solid(g), prism(P, front, cr, ci, 6, 6.8));
  const pins = [];
  for (let i = 0; i < N; i++) { const d = flatDot(g, C, 1.2, "dot off"); place(d, P(NX, -12 + i * 3, 6.9)); pins.push(d); }
  // the hinge cheeks on the head, then the plunger, the lever, the knob
  put(solid(g), prism(P, front, rings(PX - 4, -6, PX + 4, -3, 1.2, 0.5)[0], null, PZ - 3, PZ + 3));
  const plunger = solid(g), lever = solid(g), knob = solid(g);
  put(solid(g), prism(P, front, rings(PX - 4, 3, PX + 4, 6, 1.2, 0.5)[0], null, PZ - 3, PZ + 3));

  const sp = spring(RESTA, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, lit = -1;
  const rod = (x, z, r) => ringAt(P, disc(x, 0, r), z - r).concat(ringAt(P, disc(x, 0, r), z + r));
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-3) return;
    drawn = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a)), tx = PX + L * c, tz = PZ + L * s;
    lever.sil.setAttribute("d", poly(hull(rod(PX, PZ, 2.6).concat(rod(tx, tz, 2.2)))));
    knob.sil.setAttribute("d", poly(hull(ringAt(P, disc(tx, 0, 5.5, 28), tz - 3).concat(ringAt(P, disc(tx, 0, 5.5, 28), tz + 4)))));
    knob.cr.setAttribute("d", poly(ringAt(P, disc(tx, 0, 4.2, 28), tz + 4)));
    const lz = PZ + (NX - PX) * Math.tan(rad(a)), f = clamp((UP - a) / (UP - DOWN), 0, 1);
    put(plunger, prism(P, front, disc(NX, 0, 2.6), null, 7 + 9 * (1 - f), lz));
    const n = Math.round(f * N);
    if (n !== lit) { lit = n; pins.forEach((d, i) => d.setAttribute("class", Math.abs(i - 4) * 2 < n ? "dot m" : "dot off")); }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const yHi = P(PX + L * Math.cos(rad(UP)), 0, PZ + L * Math.sin(rad(UP)))[1];
  const yLo = P(PX + L * Math.cos(rad(DOWN)), 0, PZ + L * Math.sin(rad(DOWN)))[1];
  const x0 = P(0, 22, 0)[0] - 20, x1 = P(86, -22, 0)[0] + 20;
  function press(f) {
    sp.t = f == null ? RESTA : UP - f * (UP - DOWN);
    lever.sil.classList.toggle("hi", true);
    knob.sil.classList.toggle("hi", true);
    read.textContent = f == null ? "rest" : String(Math.round(f * N)).padStart(2, "0");
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => press(sx > x0 && sx < x1 && sy > yHi - 40 && sy < yLo + 70 ? clamp((sy - yHi) / (yLo - yHi), 0, 1) : null),
    leave: () => press(null),
  }));
  bag.add(() => svg.replaceChildren());
  press(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "chequeperforator",
  means: "A cheque perforator: its punch lever comes down to the pointer's height, and the read-out counts the pins driven through.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[241, 115], [241, 165], [241, 205], null],
  mount,
});
