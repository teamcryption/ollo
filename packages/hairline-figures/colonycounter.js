/**
 * Colony counter: a bench counter with a round lit stage, a petri dish on it
 * scattered with colonies over a counting grid, and a magnifier on a swing arm
 * from a post at the back corner. The pointer is where to look: the arm swings
 * on a spring until the lens is over it, and the colonies under the lens light
 * up and are counted. At rest the lens hangs half over the dish's edge, its
 * rim bright. The slider is how quickly the arm swings.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle round a
 * pivot); the hit is on the dish's floor, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, flatDot, place, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PV = -34, L = 48, RL = 12, ZA = 28, ZF = 12.5, A0 = 0.1, A1 = 1.47, REST = 0.42;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  const ends = [A0, A1].map((a) => [PV + L * Math.cos(a), PV + L * Math.sin(a)]);
  fit(C, [[-42, -42, 0], [38, 38, 0], [-42, 38, 0], [38, -42, 0], [-34, -34, ZA + 4], ...ends.map(([x, y]) => [x + RL, y + RL, ZA])], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the base, the post, the lit stage, the dish
  const [br, bi] = rings(-42, -42, 38, 38, 5, 1.5);
  put(solid(g), prism(P, front, br, bi, 0, 10));
  const [pr, pi] = rings(-38, -38, -30, -30, 4, 1);
  put(solid(g), prism(P, front, pr, pi, 10, ZA + 4));
  put(solid(g), prism(P, front, circ(28, 48), circ(26.6, 48), 10, 11.5));
  put(solid(g), prism(P, front, circ(22, 48), circ(20.8, 48), 11.5, 16));
  // the counting grid and the colonies on the dish floor
  let grid = "";
  for (const c of [-15, -5, 5, 15]) { const h = Math.sqrt(20.6 * 20.6 - c * c); grid += seg(P(c, -h, ZF), P(c, h, ZF)) + seg(P(-h, c, ZF), P(h, c, ZF)); }
  mk("path", { class: "nf lo", d: grid }, g);
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const cols = [];
  while (cols.length < 44) {
    const x = rnd() * 38 - 19, y = rnd() * 38 - 19;
    if (Math.hypot(x, y) > 18.5) continue;
    const el = flatDot(g, C, 1.1, "dot off");
    place(el, P(x, y, ZF));
    cols.push({ x, y, el });
  }
  // the arm and the lens
  const arm = solid(g);
  const rim = mk("path", { class: "nf sil" }, g), lensIn = mk("path", { class: "nf lo" }, g);
  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw(a) {
    if (a === last) return;
    last = a;
    const ca = Math.cos(a), sa = Math.sin(a);
    const turn = (ring) => ring.map((q) => ({ u: PV + q.u * ca - q.v * sa, v: PV + q.u * sa + q.v * ca, nu: q.nu * ca - q.nv * sa, nv: q.nu * sa + q.nv * ca }));
    put(arm, prism(P, front, turn(rrect(-3, -3, L - RL + 1, 3, 2.5, 3)), turn(rrect(-2, -2, L - RL, 2, 1.5, 3)), ZA, ZA + 3));
    const cx = PV + L * ca, cy = PV + L * sa, ring = (r, z) => circ(r, 40).map((q) => P(cx + q.u, cy + q.v, z));
    rim.setAttribute("d", poly(ring(RL, ZA + 1.5)));
    lensIn.setAttribute("d", poly(ring(RL - 2, ZA + 1.5)) + poly(ring(RL, ZA)));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  function aim(a) {
    ang.t = a === null ? REST : a;
    const t = ang.t, cx = PV + L * Math.cos(t), cy = PV + L * Math.sin(t);
    let n = 0;
    cols.forEach((c) => { const on = a !== null && Math.hypot(c.x - cx, c.y - cy) < RL - 1; if (on) n++; c.el.setAttribute("class", on ? "dot m" : "dot off"); });
    rim.classList.toggle("hi", true);
    read.textContent = a === null ? "rest" : n + " cfu";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZF);
      const far = x < -50 || x > 46 || y < -50 || y > 46;
      aim(far ? null : clamp(Math.atan2(y - PV, x - PV), A0, A1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "colonycounter",
  means: "A colony counter: the magnifier swings over the dish to the pointer, and the colonies under its lens light up and are counted.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[250, 170], [200, 176], [150, 170], null],
  mount,
});
