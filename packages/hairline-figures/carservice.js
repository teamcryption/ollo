/**
 * Car service check: a car with its bonnet propped open over four engine
 * parts, an oil can at its wheel and a checklist board on a stand. The pointer
 * picks the part nearest it in the bay; that part rises out to be checked, its
 * neighbours less and later, the bonnet lifts higher and the board ticks off
 * as far as that part. At rest the bonnet stands half open, bright.
 *
 * The pattern: one of many lifting with a stagger (tween), picked on the rest tops.
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, unproj, tween, tset, tval, tdone, clamp,
  disposer, mk, pointer, put, register, solid, flatDot, place,
} = HL;

const L = 40, W = 17, HX = 8;
const PARTS = [[18, -8, 7, 5, 4], [18, 7, 6, 6, 3], [31, -7, 5, 6, 5], [31, 7, 6, 5, 3]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-62, -34, 0], [52, 34, 0], [-62, 34, 0], [52, -34, 0], [-58, -30, 46], [HX, 0, 50]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-62, -34, 52, 34, 7, 2);
  put(solid(g), prism(P, front, br, bi, -3, 0));
  // checklist board on a stand, back left
  for (const y of [-30, -14]) { const [lr, li] = rings(-60, y - 1, -58, y + 1, 0.8, 0.4); put(solid(g), prism(P, front, lr, li, 0, 26)); }
  mk("path", { class: "sil", d: poly([P(-59, -32, 22), P(-59, -12, 22), P(-59, -12, 46), P(-59, -32, 46)]) }, g);
  const ticks = [0, 1, 2, 3].map((k) => { const d = flatDot(g, C, 2.2, "dot off"); place(d, P(-59, -27, 41 - k * 5)); return d; });
  ticks.forEach((_, k) => mk("path", { class: "lo nf", d: open([P(-59, -23, 41 - k * 5), P(-59, -15, 41 - k * 5)]) }, g));

  const fw = [0, 1].map(() => mk("path", {}, g));
  const [cr, ci] = rings(-L, -W, L, W, 8, 2);
  put(solid(g), prism(P, front, cr, ci, 5, 15));
  const ft = rrect(-L * 0.6, -W + 1, HX - 2, W - 1, 6, 4), tp = rrect(-L * 0.48, -W + 3, -6, W - 3, 4, 4), ti = rrect(-L * 0.48 + 1.4, -W + 4.4, -7.4, W - 4.4, 3, 4);
  put(solid(g), { sil: poly(hull(ringAt(P, ft, 15).concat(ringAt(P, tp, 26)))), crease: open(ringAt(P, run(ti, front), 26)) });
  const bonnet = mk("path", { class: "sil" }, g), bonEdge = mk("path", { class: "lo nf" }, g);
  const parts = PARTS.map(() => solid(g));
  const nw = [0, 1].map(() => mk("path", {}, g));
  [-1, 1].forEach((side) => [-L * 0.62, L * 0.62].forEach((wx, j) => {
    const pts = [];
    for (let i = 0; i < 14; i++) { const t = (i / 14) * Math.PI * 2; pts.push(P(wx + 5.5 * Math.cos(t), side * (W + 0.3), 5.5 + 5.5 * Math.sin(t))); }
    (side > 0 ? nw : fw)[j].setAttribute("d", poly(pts));
  }));
  // oil can by the front wheel
  const [or, oi] = rings(40, 22, 50, 30, 2.5, 1);
  put(solid(g), prism(P, front, or, oi, 0, 12));
  mk("path", { class: "nf", d: open([P(45, 22, 12), P(45, 18, 17), P(44, 14, 19)]) }, g);

  const tws = PARTS.map(() => tween(0)), tb = tween(48);
  const lastV = PARTS.map(() => NaN);
  let lastB = NaN;
  function drawBonnet(deg) {
    const a = (deg * Math.PI) / 180, d = L - HX, tx = HX + d * Math.cos(a), tz = 15 + d * Math.sin(a);
    bonnet.setAttribute("d", poly([P(HX, -W + 2, 15), P(HX, W - 2, 15), P(tx, W - 2, tz), P(tx, -W + 2, tz)]));
    bonEdge.setAttribute("d", open([P(tx - 0.8 * Math.sin(a) * 0, W - 2, tz), P(tx - 1.6 * Math.cos(a), W - 2, tz - 1.6 * Math.sin(a) + 1.6)]));
  }
  const T = register(stage, (dt, now) => {
    let m = !tdone(tb, now);
    const b = tval(tb, now);
    if (b !== lastB) { lastB = b; drawBonnet(b); }
    tws.forEach((t, i) => {
      const v = tval(t, now);
      if (!tdone(t, now)) m = true;
      if (v === lastV[i]) return;
      lastV[i] = v;
      const [x, y, hx, hy, h] = PARTS[i], [r, n] = rings(x - hx, y - hy, x + hx, y + hy, 1.6, 0.8);
      put(parts[i], prism(P, front, r, n, 15, 15 + h + v));
    });
    return m;
  });
  bag.add(T.unregister);

  let pick = -2;
  function choose(a, now) {
    if (a === pick) return;
    pick = a;
    bonnet.classList.toggle("hi", a < 0);
    parts.forEach((p, i) => p.sil.classList.toggle("hi", i === a));
    tws.forEach((t, i) => tset(t, a < 0 ? 0 : i === a ? lift : lift * 0.35, now, a < 0 ? 0 : Math.abs(i - a) * 45));
    tset(tb, a < 0 ? 48 : 80, now, 0);
    ticks.forEach((d, k) => d.setAttribute("class", "dot " + (a >= 0 && k <= a ? "m" : "off")));
    read.textContent = a < 0 ? "rest" : (a + 1) + "/4 checks";
    T.wake();
  }
  function move([sx, sy]) {
    let a = -1, best = 1e9;
    PARTS.forEach(([x, y, hx, hy, h], i) => {
      const [ux, uy] = unproj(C, sx, sy, 15 + h), dd = Math.hypot(ux - x, uy - y);
      if (dd < best) { best = dd; a = i; }
    });
    if (best > 14) return leave();
    choose(a, performance.now());
  }
  function leave() { choose(-1, performance.now()); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; pick = -2; leave(); }, destroy: bag.dispose };
}

hairline({
  name: "carservice",
  means: "A car with its bonnet open, an oil can and a checklist board: the engine part at the pointer rises to be checked, the board ticks it off.",
  rules: [1, 2, 5, 8],
  range: [12, 20, 26],
  tour: [[222, 192], [242, 178], [259, 188], null],
  mount,
});
