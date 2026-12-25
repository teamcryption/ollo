/**
 * AI search: a row of source pages standing in a tray, a magnifier on a
 * jointed arm from a post at the back, its lens hovering over the row, and
 * an answer card lying in front. The pointer picks a page by where it stands:
 * it lifts up toward the lens, its neighbours rise a little after it, and the
 * lens slides over it. At rest one page is raised under the lens, bright.
 */
const { Cam, circ, facing, fit, prism, proj, rings, ringAt, poly, seg, spring, stepS, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid } = HL;

const N = 6, STEP = 10, X0 = 6, PW = 3, PH = [34, 30, 36, 32, 28, 33], LIFT = 16, FAV = 2, LZ = 66;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-4, -4, 0], [76, 54, 0], [76, -4, 0], [-4, 54, 0], [X0, 4, LZ + 8], [70, -2, LZ + 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const [ri, ii] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, ri, ii, z0, z1)); return s; };

  // the base, the post and its arm at the back
  box(g, -4, -4, 76, 40, 0, 3, 4, 1.2);
  box(g, 62, -2, 70, 6, 3, LZ + 4, 3, 1);
  const tray = box(g, 2, 2, 66, 32, 3, 7, 3, 1);
  // pages
  const pages = [];
  for (let k = 0; k < N; k++) {
    const el = solid(g), lines = mk("path", { class: "nf lo" }, el.g);
    pages.push({ k, x: X0 + k * STEP, el, lines, z: tween(k === FAV ? 9 : 0), last: NaN });
  }
  function draw(p, z) {
    if (z === p.last) return; p.last = z;
    const [ri, ii] = rings(p.x, 5, p.x + PW, 29, 1, 0.5), z0 = 5 + z, h = PH[p.k];
    put(p.el, prism(P, front, ri, ii, z0, z0 + h));
    let d = "";
    for (let i = 0; i < 4; i++) d += seg(P(p.x + PW, 9, z0 + h - 6 - i * 5), P(p.x + PW, 25 - (i % 2) * 6, z0 + h - 6 - i * 5));
    p.lines.setAttribute("d", d);
  }
  // the answer card lying in front
  const card = box(g, 18, 36, 54, 52, 3, 5, 3, 1);
  mk("path", { class: "nf lo", d: seg(P(22, 41, 5), P(46, 41, 5)) + seg(P(22, 45, 5), P(40, 45, 5)) + seg(P(22, 49, 5), P(44, 49, 5)) }, card.g);
  // the magnifier: arm from the post, a ring lens with a handle
  const lensG = mk("g", {}, g), arm = mk("path", { class: "nf" }, lensG), lens = solid(lensG), glass = mk("path", { class: "nf lo" }, lensG);
  const lx = spring(X0 + FAV * STEP + PW / 2);
  let lastX = NaN;
  function drawLens(x) {
    if (x === lastX) return; lastX = x;
    const R = 10, ring = circ(R, 24).map((s) => ({ ...s, u: s.u + x, v: s.v + 17 })), inner = circ(R - 2.4, 24).map((s) => ({ ...s, u: s.u + x, v: s.v + 17 }));
    put(lens, prism(P, front, ring, inner, LZ, LZ + 2));
    glass.setAttribute("d", poly(ringAt(P, inner, LZ + 2)));
    arm.setAttribute("d", seg(P(66, 2, LZ + 3), P((66 + x + 7) / 2, 6, LZ + 6)) + seg(P((66 + x + 7) / 2, 6, LZ + 6), P(x + 7, 10, LZ + 2)));
  }

  const B = register(stage, (dt, now) => {
    let moving = false;
    pages.forEach((p) => { draw(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; });
    if (stepS(lx, dt)) moving = true;
    drawLens(lx.x);
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the page whose resting middle is nearest the pointer's x on screen
  const mids = pages.map((p) => P(p.x + PW / 2, 17, 5 + PH[p.k] / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 14 && Math.abs(mids[best][1] - sy) < 45 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    pages.forEach((p, k) => {
      const d = Math.abs(k - a), z = a < 0 ? (k === FAV ? 9 : 0) : d === 0 ? LIFT : d === 1 ? 5 : 1;
      tset(p.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      p.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    lx.t = X0 + (a < 0 ? FAV : a) * STEP + PW / 2;
    read.textContent = a < 0 ? "rest" : "src " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aisearch",
  means: "Source pages under a magnifier: the page under the pointer lifts to the lens, its neighbours rise after it, the lens follows.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[175, 165], [205, 180], [234, 193], null],
  mount,
});
