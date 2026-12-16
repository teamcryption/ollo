/**
 * Machine stack light: a round mounting plate, a short pole, four lens tiers
 * stacked on it and a cap on top, each tier with its lamp dot on the front.
 * The pointer is how close an operator comes: as it nears the tower the tiers
 * light one by one from the bottom, each swelling a little as it lights,
 * staggered out from the newest one. At rest the bottom tier is lit, bright.
 * The slider is the stagger.
 *
 * The pattern: a gauge in a single stack (toaster's tweens and stagger); the
 * hit is the pointer's screen distance to the tower's resting axis.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, circ, tset, tval, tween, tdone,
  disposer, mk, pointer, put, register, solid, place,
} = HL;

const N = 4, R = 11, TH = 15, GAP = 1.2, Z0 = 34, ZTOP = Z0 + N * (TH + GAP), REST = 1;

function mount({ stage, svg, read }, value) {
  let stag = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-32, -32, 0], [32, 32, 0], [32, -32, 0], [-32, 32, 0], [0, 0, ZTOP + 8]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(32, 64), circ(30.6, 64), 0, 4));
  mk("path", { class: "nf lo", d: [[20, 0], [-20, 0], [0, 20], [0, -20]].map(([x, y]) => { const c = circ(2, 16).map((q) => P(x + q.u, y + q.v, 4)); return "M" + c.map((p) => p.join(",")).join("L") + "Z"; }).join("") }, g);
  put(solid(g), prism(P, front, circ(6, 32), circ(5, 32), 4, 10));
  put(solid(g), prism(P, front, circ(3, 24), circ(2.2, 24), 10, Z0));
  const tiers = [];
  for (let i = 0; i < N; i++) {
    const s = solid(g), dot = mk("circle", { class: "dot off", r: 2.2 }, g);
    tiers.push({ i, s, dot, z0: Z0 + i * (TH + GAP), tw: tween(i < REST ? 1 : 0), last: NaN });
  }
  put(solid(g), prism(P, front, circ(R - 1, 40), circ(R - 2, 40), ZTOP, ZTOP + 3));
  put(solid(g), prism(P, front, circ(R - 4, 32), circ(R - 5, 32), ZTOP + 3, ZTOP + 7));

  function draw(t, v) {
    if (v === t.last) return;
    t.last = v;
    const r = R + 1.4 * v;
    put(t.s, prism(P, front, circ(r, 48), circ(r - 1.2, 48), t.z0, t.z0 + TH));
    place(t.dot, P(r * 0.7071, r * 0.7071, t.z0 + TH / 2));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    tiers.forEach((t) => { draw(t, tval(t.tw, now)); if (!tdone(t.tw, now)) m = true; });
    return m;
  });
  bag.add(B.unregister);

  // the hit: screen distance to the tower's resting axis, which never moves
  const A = P(0, 0, 0), Bt = P(0, 0, ZTOP);
  function dist([sx, sy]) {
    const vx = Bt[0] - A[0], vy = Bt[1] - A[1], t = clamp(((sx - A[0]) * vx + (sy - A[1]) * vy) / (vx * vx + vy * vy), 0, 1);
    return Math.hypot(sx - A[0] - t * vx, sy - A[1] - t * vy);
  }
  let lev = -1;
  function set(p) {
    const d = p ? dist(p) : Infinity, pct = d > 150 ? -1 : clamp(1 - (d - 14) / 120, 0, 1);
    const L = pct < 0 ? REST : Math.max(1, Math.ceil(pct * N));
    read.textContent = pct < 0 ? "rest" : Math.round(pct * 100) + "%";
    if (L === lev) return;
    const now = performance.now();
    lev = L;
    tiers.forEach((t) => {
      tset(t.tw, t.i < L ? 1 : 0, now, Math.abs(t.i - (L - 1)) * stag);
      t.s.sil.classList.toggle("hi", t.i === L - 1);
      t.dot.setAttribute("class", t.i === L - 1 ? "dot" : t.i < L ? "dot m" : "dot off");
    });
    B.wake();
  }
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "stacklight",
  means: "A machine stack light: its tiers light one by one, bottom up, as the pointer comes near the tower.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[200, 127], [291, 239], [200, 53], null],
  mount,
});
