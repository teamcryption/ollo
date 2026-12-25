/**
 * Dry stone wall: a battered field wall laid in four courses of uneven
 * stones, two through-stones poking out of its face, and a row of upright
 * copestones along its top. The pointer picks a stretch of the wall by where
 * it is along it: the stones there lift off course by course, the top ones
 * highest, and the stretches beside it lift less, staggered from it. At rest
 * the wall is laid and one copestone stands a little proud, bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the stretch
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LEN = 96, CH = 6, NC = 4, NS = 6, SEC = LEN / NS, FAV = 13;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[0, -7, 0], [LEN, 7, 0], [0, -7, NC * CH + 30], [LEN, 7, NC * CH + 30]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the stones: deterministic uneven widths, courses battered in towards the top
  let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const stones = [];
  for (let c = 0; c < NC; c++) {
    const half = 7 - c * 0.8;
    let x = c % 2 ? -3 * rnd() : 0;
    while (x < LEN - 2) {
      const w = Math.min(LEN - x, 9 + rnd() * 9);
      const through = (c === 1 && stones.length % 5 === 2);
      const y0 = -half + rnd() * 0.8 - (through ? 0 : 0), y1 = half - rnd() * 0.8 + (through ? 3.5 : 0);
      const h = CH - 0.3 - rnd() * 0.9;
      stones.push({ c, x0: Math.max(0, x) + 0.3, x1: x + w - 0.3, y0, y1, z0: c * CH, h, cope: false });
      x += w;
    }
  }
  const copes = [];
  for (let x = 0.4; x < LEN - 2; x += 4.3) {
    const h = 6.5 + rnd() * 2.5;
    copes.push({ c: NC, x0: x, x1: x + 3.6, y0: -3.6 - rnd() * 0.6, y1: 3.6 + rnd() * 0.6, z0: NC * CH, h, cope: true });
  }
  const all = stones.concat(copes);
  all.forEach((s) => {
    s.sec = clamp(Math.floor(((s.x0 + s.x1) / 2) / SEC), 0, NS - 1);
    s.sol = solid(g);
    s.z = tween(0);
    s.last = NaN;
    const [r, i] = rings(s.x0, s.y0, s.x1, s.y1, s.cope ? 1.4 : 2.2, 0.8);
    s.ring = r; s.inner = i;
  });
  const fav = copes[FAV];

  function draw(s, lift) {
    if (lift === s.last) return;
    s.last = lift;
    put(s.sol, prism(P, front, s.ring, s.inner, s.z0 + lift, s.z0 + lift + s.h));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    all.forEach((s) => { draw(s, tval(s.z, now)); if (!tdone(s.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const secX = [];
  for (let k = 0; k < NS; k++) secX.push(P((k + 0.5) * SEC, 0, NC * CH)[0]);
  const lo = P(-6, 0, 0), hi = P(LEN + 6, 0, 0);
  function hit([sx, sy]) {
    const top = P(LEN / 2, 0, NC * CH + 14)[1], base = P(LEN / 2, 0, 0)[1];
    const mid = lo[1] + (hi[1] - lo[1]) * clamp((sx - lo[0]) / (hi[0] - lo[0]), 0, 1);
    if (sx < lo[0] || sx > hi[0] || sy < mid - (base - top) - 16 || sy > mid + 16) return -1;
    let best = 0;
    secX.forEach((x, k) => { if (Math.abs(x - sx) < Math.abs(secX[best] - sx)) best = k; });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    all.forEach((s) => {
      const d = a < 0 ? 0 : Math.abs(s.sec - a);
      const fall = d === 0 ? 1 : d === 1 ? 0.35 : 0;
      const z = a < 0 ? (s === fav ? 2.2 : 0) : fall * (s.c + 1) * 3.2;
      tset(s.z, z, now, (from < 0 ? 0 : Math.abs(s.sec - from) * stag) + s.c * 25);
      s.sol.sil.classList.toggle("hi", a < 0 ? s === fav : s.cope && s.sec === a);
    });
    read.textContent = a < 0 ? "rest" : "stretch " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "drystonewall",
  means: "A dry stone wall: the stones in the stretch under the pointer lift off course by course, the stretches beside it less.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[144, 135], [219, 173], [284, 205], null],
  mount,
});
