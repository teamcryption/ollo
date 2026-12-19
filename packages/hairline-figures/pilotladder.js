/**
 * Pilot ladder: a stretch of a ship's side with its rail and waterline, and a
 * rope ladder rolled up under the rail, wooden steps between two side ropes.
 * The pointer says how far down to reach: the ladder unrolls step by step to
 * the step at its height, each step dropping a beat after the one before it,
 * and rolls back up when the pointer leaves. At rest three steps hang down,
 * the lowest bright. The slider is the stagger between steps.
 *
 * The pattern: one of many in a single column (riffle, stood up); the hit is
 * the steps' rest heights on screen, which never move.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, ZT = 84, ZR = 77, GAP = 8.6, Z0 = ZR - 9, W = 10, K0 = 3;
const zAt = (i) => Z0 - i * GAP;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-44, -6, 0], [44, -6, ZT + 3], [44, 6, 0], [-44, 6, ZT + 3]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the side, its rail and the waterline
  const [wr, wi] = rings(-44, -6, 44, 0, 2.4, 1);
  const wall = solid(g);
  put(wall, prism(P, front, wr, wi, 0, ZT));
  mk("path", { class: "nf lo", d: seg(P(-42, 0, 9), P(42, 0, 9)) + seg(P(-42, 0, 40), P(42, 0, 40)) }, wall.g);
  const [rr, ri] = rings(-45, -7, 45, 1.6, 1.4, 0.6);
  put(solid(g), prism(P, front, rr, ri, ZT, ZT + 3));

  // ropes, then the steps, then the roll that hides the steps still in it
  const ropes = mk("path", { class: "nf" }, g);
  const steps = Array.from({ length: N }, (_, i) => ({ i, s: solid(g), z: tween(i < K0 ? zAt(i) : ZR), last: NaN }));
  const roll = solid(g), rr0 = tween(K0);
  let rollLast = NaN;

  function drawStep(st, z) {
    if (z === st.last) return;
    st.last = z;
    const [a, b] = rings(-W, 0.6, W, 4.6, 1.2, 0.5);
    put(st.s, prism(P, front, a, b, z - 1.8, z));
  }
  function drawRoll(k) {
    if (k === rollLast) return;
    rollLast = k;
    const r = 3.4 + 0.55 * (N - k), ring = (x) => Array.from({ length: 20 }, (_, j) => {
      const t = (j / 20) * Math.PI * 2;
      return P(x, 2.6 + r * Math.cos(t), ZR + r * Math.sin(t));
    });
    roll.sil.setAttribute("d", poly(hull(ring(-W - 2).concat(ring(W + 2)))));
    roll.cr.setAttribute("d", poly(ring(W + 2)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false, low = ZR;
    steps.forEach((st) => { const z = tval(st.z, now); drawStep(st, z); low = Math.min(low, z); if (!tdone(st.z, now)) moving = true; });
    ropes.setAttribute("d", seg(P(-W + 1, 2.6, ZR), P(-W + 1, 2.6, low)) + seg(P(W - 1, 2.6, ZR), P(W - 1, 2.6, low)));
    drawRoll(tval(rr0, now));
    return moving || !tdone(rr0, now);
  });
  bag.add(B.unregister);

  // the hit: the pointer's screen height against each step's rest height
  const ys = steps.map((st) => P(0, 2.6, zAt(st.i))[1]);
  const xs = [P(-W - 14, 2.6, 0)[0], P(W + 14, 2.6, 0)[0], P(-W - 14, 2.6, ZT)[0], P(W + 14, 2.6, ZT)[0]];
  function hit([sx, sy]) {
    const ymid = sy - (sx - P(0, 2.6, Z0)[0]) * 0.5;
    if (sx < Math.min(...xs) - 30 || sx > Math.max(...xs) + 30 || ymid < ys[0] - 14) return -1;
    let k = 0;
    ys.forEach((y, i) => { if (ymid >= y - GAP) k = i + 1; });
    return clamp(k, 1, N);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), k = a < 0 ? K0 : a;
    act = a;
    steps.forEach((st) => {
      const down = st.i < k;
      tset(st.z, down ? zAt(st.i) : ZR, now, Math.abs(st.i - (k - 1)) * stag);
      st.s.sil.classList.toggle("hi", st.i === k - 1);
    });
    tset(rr0, k, now, 0);
    read.textContent = a < 0 ? "rest" : k + (k === 1 ? " step" : " steps");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "pilotladder",
  means: "A pilot ladder rolled under a ship's rail: it unrolls down the side step by step to the pointer's height.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[196, 106], [196, 196], [196, 232], null],
  mount,
});
