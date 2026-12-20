/**
 * SEO ranking: a search page stands at the back, three window dots and a
 * search bar with its lens along the top, and its five results come out of
 * it as a staircase, each riser carrying a thumbnail and two lines. One
 * result card stands on the steps. The pointer picks a step: the card climbs
 * to it, that step swells and the ones beside it follow, and the flag on the
 * top step goes up its pole the better the rank. At rest the card waits on
 * the second step, bright. The slider is the stagger.
 *
 * The pattern: one of many at different heights; each step is tested on its
 * own resting tread.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, unproj, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, W = 80, D = 15, RISE = 11, Y0 = 6, PH = 108, FAV = 1, CW = 30, CH = 27, CX = 42;
const restH = (k) => (k + 1) * RISE, yOf = (k) => Y0 + (N - 1 - k) * D;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[0, 0, 0], [W, Y0 + N * D, 0], [W + 20, 0, 60], [0, Y0 + N * D, 0], [0, 0, PH], [W, 0, PH + 8]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const on = (y, dz = 0) => (q) => P(q.u, y, q.v + dz);

  // the page at the back: a header rule, three window dots, the search bar and its lens
  const page = solid(g);
  { const [r, i] = rings(-3, 0, W + 3, Y0, 2, 1); put(page, prism(P, front, r, i, 0, PH)); }
  const ring = (x, z, r) => poly(circ(r, 20).map((q) => P(x + q.u, Y0, z + q.v)));
  mk("path", { class: "nf lo", d: seg(P(-1, Y0, PH - 10), P(W + 1, Y0, PH - 10)) + ring(5, PH - 5, 1.7) + ring(11, PH - 5, 1.7) + ring(17, PH - 5, 1.7) }, page.g);
  mk("path", { class: "nf", d: poly(rrect(6, PH - 27, W - 14, PH - 15, 6, 8).map(on(Y0))) + ring(14, PH - 20.3, 2.9) + seg(P(16.1, Y0, PH - 22.4), P(18.5, Y0, PH - 24.8)) }, page.g);

  // the steps, far (tallest) to near, each a solid from the ground with its result on the riser
  const steps = [];
  let pole;
  for (let k = N - 1; k >= 0; k--) {
    const el = solid(g);
    steps[k] = { el, marks: mk("path", { class: "nf lo" }, el.g), lift: tween(0), last: NaN };
    if (k === N - 1) pole = { g: mk("g", {}, g) };
  }
  pole.rod = mk("path", {}, pole.g); pole.flag = mk("path", { class: "sil" }, pole.g); pole.fold = mk("path", { class: "nf lo" }, pole.g);
  const card = solid(g), cm = mk("path", { class: "nf lo" }, card.g);
  const pos = tween(FAV), flagZ = tween(14);
  let last = "";

  function drawStep(k, lift) {
    const s = steps[k];
    if (lift === s.last) return;
    s.last = lift;
    const y = yOf(k), h = restH(k) + lift, [r, i] = rings(0, y, W, y + D, 1.6, 1.1);
    put(s.el, prism(P, front, r, i, 0, h));
    const z = h - 9, yf = y + D;
    s.marks.setAttribute("d", poly(rrect(5, z, 13, z + 6, 1, 2).map(on(yf))) + seg(P(18, yf, z + 5), P(18 + 46 - k * 3, yf, z + 5)) + seg(P(18, yf, z + 1.2), P(18 + 24 + k * 3, yf, z + 1.2)));
  }
  function drawTop(p, fz) {
    const key = p.toFixed(3) + fz.toFixed(2) + steps.map((s) => s.last.toFixed(2)).join();
    if (key === last) return;
    last = key;
    // the card stands on the treads and hops between them
    const a = Math.floor(p), b = Math.min(N - 1, a + 1), f = p - a, h = (k) => restH(k) + steps[k].last;
    const z = h(a) + (h(b) - h(a)) * f + Math.sin(f * Math.PI) * 7, y = yOf(0) - p * D + 5;
    const [r, i] = rings(CX - CW / 2, y, CX + CW / 2, y + 4, 1.4, 0.8);
    put(card, prism(P, front, r, i, z, z + CH));
    const x = CX - CW / 2, yf = y + 4, c = on(yf, z);
    cm.setAttribute("d", poly(rrect(x + 3, 10, x + CW - 3, CH - 3.5, 1.4, 3).map(c)) + open([[x + 5, 12], [x + 11, 19], [x + 15, 15], [x + 19, 20], [x + CW - 5, 12]].map(([u, v]) => P(u, yf, z + v)))
      + seg(P(x + 3, yf, z + 6.5), P(x + CW - 4, yf, z + 6.5)) + seg(P(x + 3, yf, z + 3), P(x + 17, yf, z + 3)));
    // the flag on the top step
    const px = W - 7, py = Y0 + 7, z0 = h(N - 1), zt = restH(N - 1) + 62;
    pole.rod.setAttribute("d", poly(hull([...circ(1, 10).map((q) => P(px + q.u, py + q.v, z0)), ...circ(1, 10).map((q) => P(px + q.u, py + q.v, zt))])));
    const fb = restH(N - 1) + fz, sh = fillet([[0, 0], [26, 4], [20, 10], [26, 16], [0, 20]], [0.5, 1.4, 1, 1.4, 0.5], 4);
    pole.flag.setAttribute("d", poly(sh.map(([u, v]) => P(px + 1 + u, py, fb + v))));
    pole.fold.setAttribute("d", seg(P(px + 5, py, fb + 2.5), P(px + 5, py, fb + 17.5)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(pos, now) || !tdone(flagZ, now);
    steps.forEach((s, k) => { drawStep(k, tval(s.lift, now)); if (!tdone(s.lift, now)) moving = true; });
    drawTop(tval(pos, now), tval(flagZ, now));
    return moving;
  });
  bag.add(B.unregister);

  // each step on its own resting tread: the one that puts the pointer nearest its middle
  function hit([sx, sy]) {
    let best = -1, bd = 13;
    for (let k = 0; k < N; k++) {
      const [x, y] = unproj(C, sx, sy, restH(k));
      if (x < -4 || x > W + 4) continue;
      const d = Math.abs(y - yOf(k) - D / 2 - 3);
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    steps.forEach((s, k) => {
      const d = Math.abs(k - a);
      tset(s.lift, a < 0 ? 0 : d === 0 ? 8 : d === 1 ? 4 : 1, now, from < 0 ? 0 : Math.abs(k - from) * stag);
    });
    tset(pos, a < 0 ? FAV : a, now, 0);
    tset(flagZ, a < 0 ? 14 : 12 + a * 7, now, stag);
    card.sil.classList.add("hi");
    read.textContent = a < 0 ? "rest" : "rank " + (N - a);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "seoladder",
  means: "A search page whose results are a staircase: the result card climbs to the step under the pointer, and the flag goes up with it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[88, 235], [184, 201], [214, 159], null],
  mount,
});
