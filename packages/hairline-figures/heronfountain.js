/**
 * Heron fountain: Hero's self-running fountain, three tiers on one column, a
 * wide drum at the foot, a smaller drum above it, and an open basin on top
 * with a nozzle at its centre; two bent pipes run outside the drums, one
 * draining the basin to the foot, one carrying air up to the middle drum.
 * The pointer is how near the hand is: the jet over the basin climbs as the
 * pointer nears the column and sinks as it leaves, on a spring, its crown
 * falling back each side. At rest a low jet plays, bright. The slider is the
 * jet's greatest height.
 *
 * The pattern: a continuous falloff (terrain's spring, on one height); the
 * hit is against the column's rest axis on screen, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, open, prism, proj, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZN = 100, REST = 10, Q = Math.SQRT1_2;
const E = (r, z) => [r * Q, -r * Q, z]; // along the screen's horizontal

function mount({ stage, svg, read }, value) {
  let max = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[30, 30, 0], [-30, -30, 0], [-40 * Q, 40 * Q, 0], [40 * Q, -40 * Q, 0], [0, 0, ZN + 60], E(20, ZN + 44), E(-20, ZN + 44)], 200, 166);
  const P = proj(C), front = facing(C);
  const Pp = (p) => P(...p);
  const g = mk("g", {}, svg);
  const tier = (r, z0, z1, b) => put(solid(g), prism(P, front, circ(r, 64), b ? circ(r - b, 64) : null, z0, z1));

  tier(30, 0, 3, 1.4);
  tier(26, 3, 27, 1.6);
  tier(3.5, 27, 44);
  tier(19, 44, 64, 1.4);
  // the pipes: the drain from the basin down the left, the air pipe up the right
  const left = [E(-18, 88), E(-18, 82), E(-31, 82), E(-31, 31), E(-13, 31), E(-13, 27)];
  const right = [E(12, 27), E(12, 31), E(26, 31), E(26, 70), E(8, 70), E(8, 64)];
  mk("path", { class: "nf sil", d: open(left.map(Pp)) + open(right.map(Pp)) }, g);
  tier(3, 64, 86);
  tier(11, 84, 88.5);
  tier(32, 88, 94, 1.8);
  mk("path", { class: "nf lo", d: open(circ(19, 48).map((q) => P(q.u, q.v, 94))) + "Z" }, g);
  tier(2.4, 84, ZN);

  const jet = mk("path", { class: "nf hi" }, g);
  const hs = spring(REST);
  let last = NaN;
  function draw() {
    const h = Math.max(4, hs.x);
    if (h === last) return;
    last = h;
    const R = 5 + h * 0.3, drop = h * 0.4;
    let d = seg(P(0, 0, ZN), P(0, 0, ZN + h));
    for (const sgn of [1, -1]) {
      const arc = [];
      for (let i = 0; i <= 10; i++) { const s = i / 10; arc.push(Pp(E(sgn * s * R, ZN + h - drop * s * s))); }
      d += open(arc);
    }
    for (const sgn of [1, -1]) d += seg(Pp(E(sgn * R * 1.15, ZN + h - drop * 1.5)), Pp(E(sgn * R * 1.25, ZN + h - drop * 1.9)));
    jet.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(hs, dt); draw(); return m; });
  bag.add(B.unregister);

  const ax = P(0, 0, 0)[0];
  function aim(p) {
    let t = REST, on = false;
    if (p && p[1] > 10 && p[1] < 310) {
      const dd = Math.abs(p[0] - ax);
      if (dd < 150) { on = true; t = lerp(REST + 4, max, clamp(1 - dd / 130, 0, 1)); }
    }
    hs.t = t;
    read.textContent = on ? Math.round(t / 2) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "heronfountain",
  means: "Hero's fountain: three tiers piped together, and the jet over the top basin climbs as the pointer nears the column.",
  rules: [1, 3, 5, 8],
  range: [36, 48, 60],
  tour: [[200, 172], [140, 200], [262, 236], null],
  mount,
});
