/**
 * Stock chart: ten candlesticks standing on a desk slab in front of a ruled
 * board, each a thick body on a thin wick, the falling days hatched, with a
 * row of volume bars at their feet. The pointer runs along the chart: the
 * candles near it climb, the far ones fall back, each on its own spring. At
 * rest the chart climbs unevenly, its last candle bright. The slider is the
 * reach, in days.
 *
 * The pattern: a continuous field (terrain) along one row; the hit is on a
 * fixed upright plane through the candles.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 10, STEP = 15, X1 = (N - 1) * STEP, FAV = N - 1, RISE = 30;
const LOW = [5, 12, 7, 14, 10, 20, 31, 22, 34, 46], BODY = [15, 20, 14, 22, 13, 24, 17, 21, 24, 22], DOWN = [2, 4, 7];
const falloff = (u) => (u <= 0.42 ? 1 - (u / 0.42) * 0.55 : u <= 1 ? 0.45 - ((u - 0.42) / 0.58) * 0.45 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, 1.88);
  fit(C, [[-12, -18, 0], [X1 + 12, 30, 0], [X1 + 12, -18, 0], [-12, 30, 0], [-10, -14, 76], [X1, 0, 84]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (el, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); };

  box(solid(g), -12, -18, X1 + 12, 30, 6, 1.6, 0, 6);
  const board = solid(g);
  box(board, -10, -15, X1 + 10, -10, 2, 0.8, 6, 74);
  let d = "";
  for (let z = 20; z < 70; z += 13) d += seg(P(-5, -10, z), P(X1 + 5, -10, z));
  mk("path", { class: "nf lo", d }, board.g);

  const days = LOW.map((low, k) => ({
    x: k * STEP, low, h: BODY[k], down: DOWN.includes(k), post: solid(g), body: solid(g), hatch: null, tip: solid(g), vol: null, sp: spring(0, { eps: 0.02 }), last: NaN,
  }));
  for (const c of days) { c.hatch = mk("path", { class: "nf lo" }, c.body.g); c.vol = solid(g); }

  function draw(c) {
    const v = c.sp.x;
    if (v === c.last) return;
    c.last = v;
    const z = 6 + Math.max(4, c.low + v), t = z + c.h;
    box(c.post, c.x - 1, -1, c.x + 1, 1, 1, 0.3, 6, z);
    box(c.body, c.x - 4.6, -4.6, c.x + 4.6, 4.6, 1.6, 0.8, z, t);
    box(c.tip, c.x - 1, -1, c.x + 1, 1, 1, 0.3, t, t + 7);
    let m = "";
    if (c.down) for (let q = 3; q < c.h - 1; q += 3) m += seg(P(c.x - 3, 4.6, z + q), P(c.x + 3, 4.6, z + q));
    c.hatch.setAttribute("d", m);
    box(c.vol, c.x - 4.6, 17, c.x + 4.6, 24, 1.4, 0.7, 6, 6 + clamp(c.h * 0.45 + v * 0.4, 1, 20));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const c of days) { if (stepS(c.sp, dt)) m = true; draw(c); }
    return m;
  });
  bag.add(B.unregister);

  // the hit: the pointer's place along the row, by the resting posts' screen x
  const sx0 = P(0, 0, 0)[0], sx1 = P(X1, 0, 0)[0];
  function place([sx, sy]) {
    const u = ((sx - sx0) / (sx1 - sx0)) * (N - 1);
    const foot = P(clamp(u, 0, N - 1) * STEP, 24, 0)[1];
    return u > -1.2 && u < N + 0.2 && sy < foot + 18 && sy > foot - 185 ? clamp(u, 0, N - 1) : null;
  }
  function retarget() {
    const hit = over === null ? -1 : Math.round(over);
    days.forEach((c, k) => {
      const f = over === null ? 0 : falloff(Math.abs(k - over) / reach);
      c.sp.t = over === null ? 0 : lift(c, f);
      c.body.sil.classList.toggle("hi", k === (over === null ? FAV : hit));
    });
    read.textContent = hit < 0 ? "rest" : Math.round(days[hit].low + days[hit].sp.t + days[hit].h) + " pts";
    B.wake();
  }
  /** Near the pointer a candle climbs toward the top of the board; far from it, it falls to the low. */
  const lift = (c, f) => (6 + (RISE + 12) * f) - c.low;
  bag.add(pointer(stage, { move: (p) => { over = place(p); retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "stocksrise",
  means: "A candlestick chart standing on a desk: the candles near the pointer climb and the far ones fall back.",
  rules: [1, 3, 5, 9],
  range: [2.5, 4.5, 8],
  tour: [[110, 120], [190, 160], [260, 190], null],
  mount,
});
