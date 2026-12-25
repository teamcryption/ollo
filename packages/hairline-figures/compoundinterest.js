/**
 * Compound interest: a stair of six blocks rising left to right, a stack of
 * coins on each step, every stack taller than the one before, so the coins
 * climb in a curve. The pointer picks a year by where it is along the stair:
 * that stack grows, the stacks beside it grow a little, staggered from it.
 * At rest the last, tallest stack is bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the stack
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fit, open, prism, proj, rings, ringAt, run, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, STEP = 14, R = 5.2, T = 2.6, Y0 = 0, Y1 = 22, CY = 11;
const REST = [2, 3, 4, 6, 8, 11], GROW = 8, FAV = 5;
const X1 = N * STEP + 2;
const stepH = (k) => 3 + k * 3;
const disc = (cx, cy, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.05);
  const zMax = stepH(N - 1) + (REST[N - 1] + GROW) * T;
  fit(C, [[0, Y0 - 2, -4], [X1, Y1 + 2, -4], [X1, Y0 - 2, -4], [0, Y1 + 2, -4], [X1 - 8, CY, zMax], [8, CY, stepH(0) + (REST[0] + GROW) * T]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the base board, then the stair: one block per step, painted left to right (far to near)
  const [br, bi] = rings(-2, Y0 - 2, X1 + 2, Y1 + 2, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, -4, 0));

  const stacks = [];
  for (let k = 0; k < N; k++) {
    const x0 = 1 + k * STEP, cx = x0 + STEP / 2 - 0.5, z0 = stepH(k);
    const [r, i] = rings(x0, Y0, x0 + STEP - 1, Y1, 1.5, 0.8);
    put(solid(g), prism(P, front, r, i, 0, z0));
    const ring = disc(cx, CY, R), inner = disc(cx, CY, R - 1.1);
    const el = solid(g), lines = mk("path", { class: "nf lo" }, el.g);
    stacks.push({ k, cx, z0, ring, inner, el, lines, n: tween(REST[k]), last: NaN });
  }

  function draw(s, n) {
    const q = Math.round(n * 20) / 20;
    if (q === s.last) return;
    s.last = q;
    const top = s.z0 + q * T;
    put(s.el, prism(P, front, s.ring, s.inner, s.z0, top));
    let d = "";
    const arc = run(s.ring, front);
    for (let z = s.z0 + T; z < top - 0.8; z += T) d += open(ringAt(P, arc, z));
    s.lines.setAttribute("d", d);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of stacks) { draw(s, tval(s.n, now)); if (!tdone(s.n, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: nearest resting middle along screen x, within the stair's band
  const mids = stacks.map((s) => P(s.cx, CY, s.z0 + (REST[s.k] * T) / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 18 && Math.abs(mids[best][1] - sy) < 60 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    stacks.forEach((s, k) => {
      const d = Math.abs(k - a);
      const n = a < 0 ? REST[k] : REST[k] + (d === 0 ? GROW : d === 1 ? 3 : d === 2 ? 1 : 0);
      tset(s.n, n, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : (a + 1) * 5 + " yrs";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "compoundinterest",
  means: "Coin stacks on a rising stair, each taller than the last: the year under the pointer grows, its neighbours a little after.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[150, 200], [200, 190], [250, 150], null],
  mount,
});
