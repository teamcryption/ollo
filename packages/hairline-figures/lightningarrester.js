/**
 * Lightning arrester: a porcelain surge arrester, a stack of rounded sheds on
 * a plinth, an arcing gap on top under the line, and a surge counter on the
 * ground beside it with a dial on its face. The pointer is the surge: the
 * nearer it comes to the line terminal, the higher the count, the counter's
 * needle steps to it and the gap flashes. At rest the counter needle is the
 * bright mark, parked a few strikes in. The slider is the reach of the surge.
 *
 * The pattern: a discrete step from the pointer's distance to a fixed point
 * (the terminal never moves); the needle steps on the 700ms tween.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NS = 6, Z0 = 10, DZ = 10, RSH = 13, RC = 6, ZT = Z0 + NS * DZ + 2;
const CX = 36, CY0 = -9, CY1 = 9, CZ = 26, REST = 3, MAX = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-16, -16, 0], [16, 16, 0], [CX + 9, CY1, 0], [CX - 9, CY0, 0], [0, 0, ZT + 26], [-34, 0, ZT + 26]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the plinth, then sheds and core bottom to top, so each shed covers the core under it
  const [pr, pi] = rings(-15, -15, 15, 15, 4, 1.2);
  put(solid(g), prism(P, front, pr, pi, 0, 6));
  put(solid(g), prism(P, front, circ(RC + 2, 32), circ(RC + 0.8, 32), 6, Z0));
  for (let k = 0; k < NS; k++) {
    const z = Z0 + k * DZ, r = RSH - (k % 2) * 2.5;
    put(solid(g), prism(P, front, circ(r, 40), circ(r - 1.4, 40), z, z + 2));
    put(solid(g), prism(P, front, circ(RC, 28), circ(RC - 1, 28), z + 2, z + DZ));
  }
  put(solid(g), prism(P, front, circ(RC + 2.5, 32), circ(RC + 1.2, 32), ZT - 2, ZT + 1));
  // the arcing gap: a rod up from the cap, a rod down from the line, a gap between
  const gapLo = ZT + 9, gapHi = ZT + 15;
  mk("path", { class: "nf sil", d: seg(P(0, 0, ZT + 1), P(0, 0, gapLo)) + seg(P(0, 0, gapHi), P(0, 0, ZT + 24)) + seg(P(0, 0, ZT + 24), P(-34, 0, ZT + 24)) }, g);
  const ball = (z) => poly(circ(2, 16).map((q) => P(q.u, 0, z + q.v)));
  mk("path", { d: ball(gapLo) + ball(gapHi) }, g);
  const spark = mk("path", { class: "nf lo", d: seg(P(0, 0, gapLo + 2), P(0.8, 0, (gapLo + gapHi) / 2)) + seg(P(0.8, 0, (gapLo + gapHi) / 2), P(0, 0, gapHi - 2)) }, g);

  // the counter: a lead down to it, its box, and a dial on the face toward us
  mk("path", { class: "nf lo", d: seg(P(14, 0, 3), P(CX - 10, 0, 3)) }, g);
  const [cr, ci] = rings(CX - 10, CY0, CX + 10, CY1, 4, 1.2);
  put(solid(g), prism(P, front, cr, ci, 0, CZ + 8));
  const dial = (r) => poly(circ(r, 32).map((q) => P(CX + q.u, CY1, CZ - 6 + q.v)));
  mk("path", { class: "nf lo", d: dial(8.5) }, g);
  const ticks = [];
  for (let i = 0; i <= MAX; i++) {
    const a = ((i / MAX) * 140 - 70) * Math.PI / 180;
    ticks.push(seg(P(CX + 6.5 * Math.sin(a), CY1, CZ - 6 + 6.5 * Math.cos(a)), P(CX + 7.8 * Math.sin(a), CY1, CZ - 6 + 7.8 * Math.cos(a))));
  }
  mk("path", { class: "nf lo", d: ticks.join("") }, g);
  const needle = mk("path", { class: "nf" }, g);
  const ang = tween(REST);
  let last = NaN;

  function drawNeedle(v) {
    if (v === last) return;
    last = v;
    const a = ((v / MAX) * 140 - 70) * Math.PI / 180;
    needle.setAttribute("d", seg(P(CX, CY1, CZ - 6), P(CX + 6.2 * Math.sin(a), CY1, CZ - 6 + 6.2 * Math.cos(a))));
  }

  const B = register(stage, (_dt, now) => { drawNeedle(tval(ang, now)); return !tdone(ang, now); });
  bag.add(B.unregister);

  const term = P(0, 0, ZT + 24);
  let cnt = -2;
  function setCount(n) {
    if (n === cnt) return;
    cnt = n;
    tset(ang, n < 0 ? REST : n, performance.now(), 0);
    needle.classList.toggle("hi", n < 0);
    needle.classList.toggle("sil", n >= 0);
    spark.setAttribute("class", n > 0 ? "nf hi" : "nf lo");
    read.textContent = n < 0 ? "rest" : "n " + String(n).padStart(2, "0");
    B.wake();
  }
  function hit([sx, sy]) {
    const d = Math.hypot(sx - term[0], sy - term[1]), R = 150 * reach;
    if (d > R) return -1;
    return clamp(Math.round(MAX * (1 - d / R)), 0, MAX);
  }
  setCount(-1);
  bag.add(pointer(stage, { move: (p) => setCount(hit(p)), leave: () => setCount(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "lightningarrester",
  means: "A surge arrester: the nearer the pointer comes to the line, the higher the surge counter ticks, and the spark gap flashes.",
  rules: [1, 3, 4, 5],
  range: [0.6, 1, 1.4],
  tour: [[198, 96], [170, 160], [255, 250], null],
  mount,
});
