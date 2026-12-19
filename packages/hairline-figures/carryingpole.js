/**
 * Carrying pole: a bamboo shoulder pole, bowed by its load, with a round
 * basket hung on three cords from each end. The pointer near a basket pushes
 * it: it swings away along the pole on a spring, and the other basket sways
 * a little with it. At rest the baskets hang at a slight sway, one rim bright.
 * The slider is how far a basket swings.
 *
 * The pattern: one of two, picked by rest position (riffle); a spring per
 * basket for the swing.
 */
const {
  Cam, clamp, fit, hull, open, poly, proj, rad, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const PZ = 92, HX = 60, LEN = 26, RT = 19, RB = 13, DEP = 22, REST = [6, -4], FAV = 0;
const bow = (x) => PZ - 5 * (x / 70) ** 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const S = 1.95, C = Cam(45, 0.5, S);
  const lo = bow(HX) - LEN - DEP;
  fit(C, [[-HX - 30, 0, lo], [HX + 30, 0, lo], [-72, 0, PZ + 3], [72, 0, PZ + 3], [0, -22, lo], [0, 22, lo]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const baskets = [-1, 1].map((sgn, k) => {
    const grp = mk("g", {}, g);
    return { k, hx: sgn * HX, hz: bow(HX), body: mk("path", { class: "sil" }, grp), weave: mk("path", { class: "nf lo" }, grp), rim: mk("path", { class: "nf" }, grp), cords: mk("path", { class: "nf" }, grp), a: spring(REST[k]), last: NaN };
  });
  // the pole: a bowed bamboo with nodes and a wrapped middle
  const top = [], bot = [];
  for (let x = -72; x <= 72; x += 6) { top.push(P(x, 0, bow(x) + 1.8)); bot.unshift(P(x, 0, bow(x) - 1.8)); }
  mk("path", { d: poly(top.concat(bot)), class: "sil" }, g);
  let nodes = "";
  for (const x of [-50, -28, -8, 8, 28, 50]) nodes += seg(P(x, 0, bow(x) + 1.8), P(x, 0, bow(x) - 1.8));
  mk("path", { d: nodes, class: "nf lo" }, g);

  function draw(b) {
    const a = Math.round(b.a.x * 10) / 10;
    if (a === b.last) return;
    b.last = a;
    const t = rad(a), at = (dx, dy, dz) => P(b.hx + dx * Math.cos(t) - dz * Math.sin(t), dy, b.hz + dx * Math.sin(t) + dz * Math.cos(t));
    const ring = (r, dz) => Array.from({ length: 36 }, (_, i) => { const q = (i / 36) * Math.PI * 2; return at(r * Math.cos(q), r * Math.sin(q), dz); });
    const rimR = ring(RT, -LEN), botR = ring(RB, -LEN - DEP);
    b.body.setAttribute("d", poly(hull(rimR.concat(botR))));
    b.rim.setAttribute("d", poly(rimR));
    let w = "";
    for (const f of [0.35, 0.7]) { const r = ring(RT + (RB - RT) * f, -LEN - DEP * f); w += open(r.slice(-5).concat(r.slice(0, 15))); }
    b.weave.setAttribute("d", w);
    const h = at(0, 0, 0);
    b.cords.setAttribute("d", [0, 12, 24].map((i) => seg(h, rimR[i])).join(""));
  }

  const B = register(stage, (dt) => { let m = false; for (const b of baskets) { if (stepS(b.a, dt)) m = true; draw(b); } return m; });
  bag.add(B.unregister);

  const mids = baskets.map((b) => P(b.hx, 0, b.hz - LEN - DEP / 2));
  let act = -2;
  function retarget(p) {
    let k = -1, push = 0;
    if (p) mids.forEach((m, i) => { if (Math.abs(p[0] - m[0]) < 48 && Math.abs(p[1] - m[1]) < 60) { k = i; push = clamp((m[0] - p[0]) / 30, -1, 1); } });
    baskets.forEach((b, i) => {
      if (k < 0) b.a.t = REST[i];
      else { const sgn = push >= 0 ? 1 : -1, s = sgn * maxA * clamp(0.5 + Math.abs(push) / 2, 0, 1); b.a.t = i === k ? s : s * 0.35; }
      b.rim.classList.toggle("hi", i === (k < 0 ? FAV : k));
    });
    read.textContent = k < 0 ? "rest" : Math.round(baskets[k].a.t) + "°";
    act = k;
    B.wake();
  }
  bag.add(pointer(stage, { move: retarget, leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  baskets.forEach(draw);
  return { set: (v) => { maxA = v; }, destroy: bag.dispose };
}

hairline({
  name: "carryingpole",
  means: "A bamboo carrying pole with two hung baskets: the basket near the pointer swings away along the pole, the other sways with it.",
  rules: [1, 3, 5, 8],
  range: [10, 18, 26],
  tour: [[100, 165], [272, 242], [300, 245], null],
  mount,
});
