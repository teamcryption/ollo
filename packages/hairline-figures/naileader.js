/**
 * Nail header: a smith's flat iron bar with a raised boss at one end, a nail
 * standing in the boss's hole. The pointer's height over the boss is how far
 * the nail is drawn up: higher lifts the head farther out of the hole, on a
 * spring. At rest the head sits just proud of the boss, which is bright. The
 * slider is the longest lift.
 *
 * The pattern: a continuous value on a spring; the hit is a fixed screen
 * column taken from the rest pose, so the rising nail never moves it.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 6, TZ = 12, REST = 3;
const disc = (r, n = 40) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxR = value;
  const C = Cam(45, 0.5, 3.55);
  fit(C, [[-16, -16, 0], [72, 9, 0], [72, -9, 0], [-16, 16, 0], [0, -5, TZ + 26], [0, 5, TZ + 26]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the bar, its handle tapering away, then the boss and its hole
  const [hr, hi] = rings(6, -6, 72, 6, 5, 1.6);
  put(solid(g), prism(P, front, hr, hi, 0, BZ - 1));
  const [br, bi] = rings(-16, -9, 18, 9, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, BZ));
  const boss = solid(g);
  put(boss, prism(P, front, disc(12), disc(10), BZ, TZ));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(2.6, 20), TZ)) }, g);
  const shank = solid(g), head = solid(g);
  const lift = spring(REST);
  let last = NaN;

  function draw() {
    const r = Math.round(lift.x * 100) / 100;
    if (r === last) return;
    last = r;
    const hz = TZ + r;
    const [sr, si] = rings(-1.3, -1.3, 1.3, 1.3, 0.6, 0.3);
    put(shank, prism(P, front, sr, si, TZ, hz));
    const [qr, qi] = rings(-4.2, -4.2, 4.2, 4.2, 1.6, 0.9);
    put(head, prism(P, front, qr, qi, hz, hz + 2.4));
  }

  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(); return m; });
  bag.add(B.unregister);

  const cx = P(0, 0, 0)[0], yBase = P(0, 0, BZ)[1], yTop = P(0, 0, TZ + 26)[1];
  let over = null;
  function retarget() {
    lift.t = over === null ? REST : 0.5 + over * (maxR - 0.5);
    boss.sil.classList.toggle("hi", over === null);
    head.sil.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round(lift.t) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const inside = Math.abs(sx - cx) < 60 && sy > yTop - 25 && sy < yBase + 30;
      over = inside ? clamp((yBase - sy) / (yBase - yTop), 0, 1) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { maxR = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "naileader",
  means: "A smith's nail header: the higher the pointer over the boss, the farther the nail head rises out of its hole.",
  rules: [1, 3, 5, 8],
  range: [10, 18, 24],
  tour: [[138, 150], [138, 110], [138, 70], null],
  mount,
});
