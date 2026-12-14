/**
 * Ilizarov frame: four steel rings stacked round a bone, held by threaded
 * rods, each ring crossed by two tensioned wires through the bone. The pointer
 * picks a gap between two rings by its height on the frame: that gap is drawn
 * apart (the distraction), the gaps beside it open a little after it. At rest
 * the gaps are uneven and one ring is bright. The slider is how far apart.
 *
 * The pattern: one of many in a stack; the hit is the rest pose's gap centres.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, ringAt, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 4, R = 46, RI = 33, TH = 3.5, BR = 7, GAPS = [22, 16, 26], FAV = 1;
const RODS = [45, 135, 225, 315].map((d) => (d * Math.PI) / 180), RODR = (R + RI) / 2;
const HOLES = 16, LOW = -16, TOPX = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let widen = value;
  const C = Cam(45, 0.5, 1.95);
  const restTop = GAPS.reduce((a, b) => a + b, 0) + N * TH;
  const maxTop = restTop + 18 * 1.7 + TOPX;
  fit(C, [[-R, -R, LOW], [R, R, LOW], [R, -R, LOW], [-R, R, LOW], [-R, -R, maxTop], [R, R, maxTop], [R, -R, maxTop], [-R, R, maxTop]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, y, r, n) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const rod = (a) => [RODR * Math.cos(a), RODR * Math.sin(a)];

  const boneLow = solid(g);
  const rings = [];
  for (let k = 0; k < N; k++) {
    const r = { body: solid(g) };
    r.hole = mk("path", { class: "lo" }, g);
    r.wires = mk("path", { class: "nf lo" }, g);
    r.dots = [];
    for (let i = 0; i < HOLES; i++) r.dots.push(flatDot(g, C, 0.9, "dot off"));
    r.back = []; r.front = [];
    RODS.forEach((a) => { const [x, y] = rod(a); if (x + y <= 0.1 && k < N - 1) r.back.push({ a, s: solid(g) }); });
    r.bone = solid(g);
    RODS.forEach((a) => { const [x, y] = rod(a); if (x + y > 0.1 && k < N - 1) r.front.push({ a, s: solid(g) }); });
    rings.push(r);
  }
  const gaps = GAPS.map((v) => tween(v));
  let last = "";

  function draw(now) {
    const gv = gaps.map((t) => tval(t, now));
    const key = gv.map((v) => v.toFixed(3)).join();
    if (key === last) return;
    last = key;
    const z = [0];
    for (let k = 0; k < N - 1; k++) z.push(z[k] + TH + gv[k]);
    const top = z[N - 1] + TH + TOPX;
    put(boneLow, prism(P, front, circ(BR, 28), null, LOW, 0));
    rings.forEach((r, k) => {
      const z0 = z[k], z1 = z0 + TH;
      put(r.body, prism(P, front, circ(R, 56), circ(R - 1.3, 56), z0, z1));
      r.hole.setAttribute("d", poly(ringAt(P, circ(RI, 40), z1)));
      let w = "";
      for (const a of [0.35, 1.92]) w += seg(P(RI * Math.cos(a), RI * Math.sin(a), z1 + 0.6), P(-RI * Math.cos(a), -RI * Math.sin(a), z1 + 0.6));
      r.wires.setAttribute("d", w);
      r.dots.forEach((d, i) => { const a = ((i + 0.5) / HOLES) * Math.PI * 2; place(d, P(RODR * Math.cos(a), RODR * Math.sin(a), z1)); });
      const zn = k < N - 1 ? z[k + 1] : top;
      for (const o of r.back.concat(r.front)) { const [x, y] = rod(o.a); put(o.s, prism(P, front, disc(x, y, 1.9, 12), null, z1, zn)); }
      put(r.bone, prism(P, front, circ(BR, 28), k === N - 1 ? circ(BR - 1.4, 28) : null, z1, zn));
    });
  }

  const B = register(stage, (_dt, now) => { draw(now); return gaps.some((t) => !tdone(t, now)); });
  bag.add(B.unregister);

  // the hit: the rest pose's gap centres on screen, which never move
  const mids = [];
  { let z = 0; for (let k = 0; k < N - 1; k++) { mids.push(P(0, 0, z + TH + GAPS[k] / 2)[1]); z += TH + GAPS[k]; } }
  const cx = P(0, 0, 0)[0], halfW = R * 1.95 * 1.05, yLo = P(0, 0, LOW)[1] + 40, yHi = P(0, 0, restTop + TOPX)[1] - 40;
  function hit([sx, sy]) {
    if (Math.abs(sx - cx) > halfW || sy > yLo || sy < yHi) return -1;
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(sy - m) < Math.abs(sy - mids[best])) best = k; });
    return best;
  }

  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    gaps.forEach((t, k) => {
      const v = a < 0 ? GAPS[k] : GAPS[k] + (k === a ? widen : Math.abs(k - a) === 1 ? widen * 0.35 : 0);
      tset(t, v, now, from < 0 ? 0 : Math.abs(k - from) * 45);
    });
    rings.forEach((r, k) => r.body.sil.classList.toggle("hi", k === (a < 0 ? FAV : a + 1)));
    read.textContent = a < 0 ? "rest" : Math.round(GAPS[a] + widen) + "mm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { widen = clamp(v, 0, 18); if (act >= 0) setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "ilizarov",
  means: "An Ilizarov frame: the gap between rings under the pointer is drawn apart, the gaps beside it open a little after.",
  rules: [1, 2, 3, 5],
  range: [6, 12, 18],
  tour: [[200, 236], [200, 200], [200, 156], null],
  mount,
});
