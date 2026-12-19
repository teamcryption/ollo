/**
 * Glass retort: a round-bottomed bulb with its long neck bending over and
 * tapering down to a fine mouth, and a level of liquid in the bulb. The
 * pointer's place along the neck is how far the vapour has climbed: a trail
 * of vapour beads rises up the bend and down toward the mouth on a spring,
 * its front bead bright. At rest the vapour has just cleared the bulb. The
 * slider is the spring's stiffness.
 *
 * The pattern: a continuous position (spotlights' spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, open, poly, proj, run, unproj, spring, stepS,
  disposer, mk, pointer, place, register,
} = HL;

const RB = 19, BZ = 20, Q = [[0, 0, 26], [12, 0, 54], [44, 0, 44], [84, 0, 12]], N = 40, ND = 18, S0 = 0.32, REST = 0.42;

const bez = (t) => [0, 1, 2].map((j) => (1 - t) ** 3 * Q[0][j] + 3 * (1 - t) ** 2 * t * Q[1][j] + 3 * (1 - t) * t * t * Q[2][j] + t ** 3 * Q[3][j]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-RB, -RB, BZ], [RB, RB, BZ], [0, 0, 0], [0, 0, BZ + RB], [12, 0, 48], [84, 0, 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the neck: a tapering tube, outlined from its screen centreline, painted behind the bulb
  const cl = Array.from({ length: N + 1 }, (_, i) => P(...bez(i / N)));
  const L = [], R = [];
  cl.forEach((p, i) => {
    const a = cl[Math.max(0, i - 1)], b = cl[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
    const r = lerp(6.5, 1.8, i / N) * C.S;
    L.push([p[0] - (dy / n) * r, p[1] + (dx / n) * r]); R.push([p[0] + (dy / n) * r, p[1] - (dx / n) * r]);
  });
  mk("path", { class: "sil", d: poly(L.concat(R.reverse())) }, g);
  const m = P(...bez(1)), mr = 1.8 * C.S;
  mk("path", { class: "nf lo", d: poly(Array.from({ length: 16 }, (_, i) => [m[0] + mr * 0.5 * Math.cos(i * Math.PI / 8), m[1] + mr * Math.sin(i * Math.PI / 8)])) }, g);
  const c = P(0, 0, BZ), rs = RB * C.S;
  mk("path", { class: "sil", d: poly(Array.from({ length: 64 }, (_, i) => [c[0] + rs * Math.cos((i / 64) * Math.PI * 2), c[1] + rs * Math.sin((i / 64) * Math.PI * 2)])) }, g);
  const zl = BZ - 6, rl = Math.sqrt(RB * RB - 36);
  mk("path", { class: "nf lo", d: open(run(circ(rl, 40), front).map((q) => P(q.u, q.v, zl))) }, g);
  const dots = Array.from({ length: ND }, (_, i) => { const e = mk("ellipse", { class: i === 0 ? "dot" : "dot off" }, g); const r = (i === 0 ? 1.6 : 1.1) * C.S; e.setAttribute("rx", r); e.setAttribute("ry", r); return e; });
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let over = null, last = NaN;

  function draw(s) {
    if (s === last) return;
    last = s;
    const step = (s - S0) / (ND - 1);
    dots.forEach((e, i) => place(e, P(...bez(s - i * step))));
  }

  const B = register(stage, (dt) => { const mv = stepS(sp, dt); draw(sp.x); return mv; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(over * 120) + " ml";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < -28 || x > 96 || Math.abs(y) > 40 ? null : clamp(x / 84, S0 + 0.06, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "glassretort",
  means: "A glass retort: vapour climbs the bent neck from the bulb toward the pointer, its front bead bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[170, 225], [239, 260], [292, 286], null],
  mount,
});
