/**
 * Electrophorus: a resin cake in a shallow metal pan, and on it a brass disc
 * with an upright glass handle. The pointer's height is how far the disc is
 * lifted: it rises off the cake by its handle on a spring, and two dashed
 * drops keep its rim over the cake. At rest the disc sits just above the
 * cake and the handle's knob is bright. The slider is the longest lift.
 *
 * The pattern: a continuous lift (terrain's spring); the hit is a fixed
 * screen band over the pan, which never moves.
 */
const {
  Cam, circ, clamp, extremes, fit, facing, lerp, poly, prism, proj, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RP = 36, ZP = 6, RD = 29, TD = 2.4, HAND = 34, REST = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-RP, -RP, 0], [RP, RP, 0], [RP, -RP, 0], [-RP, RP, 0], [0, 0, ZP + 40 + TD + HAND + 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RP, 72), circ(RP - 2, 72), 0, ZP));
  mk("path", { class: "nf lo", d: poly(circ(RP - 5, 72).map((q) => P(q.u, q.v, ZP))) }, g);
  const drops = mk("path", { class: "dash" }, g);
  const disc = solid(g), stem = solid(g), knob = solid(g);
  const dr = circ(RD, 72), ex = extremes(P, dr);

  const lift = spring(REST);
  let last = NaN;
  function draw() {
    if (lift.x === last) return;
    last = lift.x;
    const z = ZP + lift.x, zt = z + TD;
    drops.setAttribute("d", lift.x > 4 ? ex.slice(0, 2).map((q) => seg(P(q.u, q.v, ZP), P(q.u, q.v, z))).join("") : "");
    put(disc, prism(P, front, dr, circ(RD - 1.6, 72), z, zt));
    put(stem, prism(P, front, circ(2.2, 20), null, zt, zt + HAND));
    put(knob, prism(P, front, circ(4.2, 24), circ(3, 24), zt + HAND, zt + HAND + 4));
  }
  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(); return m; });
  bag.add(B.unregister);

  const yP = P(0, 0, ZP)[1], yT = P(0, 0, ZP + 40 + HAND)[1], cx = P(0, 0, 0)[0];
  let on = null;
  function setTarget(p) {
    const t = p && Math.abs(p[0] - cx) < RP * 2.6 && p[1] > yT - 30 && p[1] < yP + 60 ? clamp((yP + 40 - p[1]) / (yP + 40 - yT), 0, 1) : null;
    lift.t = t === null ? REST : lerp(0.4, most, t);
    const act = t !== null;
    if (act !== on) { on = act; knob.sil.classList.toggle("hi", !act); disc.sil.classList.toggle("hi", act); }
    read.textContent = act ? (lift.t / 10).toFixed(1) + " cm" : "rest";
    B.wake();
  }
  setTarget(null);
  bag.add(pointer(stage, { move: (p) => setTarget(p), leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; setTarget(null); }, destroy: bag.dispose };
}

hairline({
  name: "electrophorus",
  means: "A brass disc on a resin cake: the pointer's height lifts the disc off by its glass handle, two dashed drops below its rim.",
  rules: [1, 3, 5, 6],
  range: [20, 32, 40],
  tour: [[200, 210], [200, 139], [200, 60], null],
  mount,
});
