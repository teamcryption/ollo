/**
 * Go-bar deck: a base and a ceiling beam held apart by two uprights,
 * a rounded guitar top lying on the base with its braces across it, and a row
 * of springy go-bars sprung between the ceiling and the braces. The pointer
 * picks the bar nearest it: that bar bows down hard to press its brace, and
 * its neighbours bow a little less, staggered from it. At rest the bars bow
 * unevenly, one bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the bar whose
 * resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [26, 38, 50, 62, 74, 86, 98], YR = 35, ZC = 58, ZB = 11;
const REST = [2, 3.2, 2.4, 4.4, 2, 3.6, 2.6], FAV = 3, FALL = [1, 0.45, 0.18, 0.06], FORCE = [30, 36, 42, 46, 42, 36, 30];
const pt = (p) => p[0].toFixed(2) + " " + p[1].toFixed(2);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, 0], [120, 70, 0], [120, 0, 0], [0, 70, 0], [0, 0, ZC + 6], [120, 70, ZC + 6]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [ri, ii] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, ri, ii, z0, z1)); };

  box(0, 0, 120, 70, 3, 1.2, 0, 6);                   // base
  put(solid(g), prism(P, front, rrect(14, 10, 106, 60, 22, 14), rrect(15.4, 11.4, 104.6, 58.6, 20.6, 14), 6, 8));
  for (const x of XS) box(x - 1.3, 16, x + 1.3, 54, 0.6, 0.3, 8, ZB);
  box(2, 29, 9, 41, 1.5, 0.7, 6, ZC);                 // far upright

  const bars = XS.map((x, k) => ({ k, x, el: mk("path", { class: "nf" }, g), b: tween(REST[k]), last: "" }));
  box(111, 29, 118, 41, 1.5, 0.7, 6, ZC);             // near upright
  box(0, 28, 120, 42, 2.5, 1, ZC, ZC + 6);            // the ceiling beam

  function draw(bar, b) {
    const key = b.toFixed(2);
    if (key === bar.last) return;
    bar.last = key;
    const top = P(bar.x, YR, ZC), bot = P(bar.x, YR, ZB), c = P(bar.x + 2 * b, YR, (ZC + ZB) / 2);
    bar.el.setAttribute("d", `M${pt(top)}Q${pt(c)} ${pt(bot)}`);
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const bar of bars) { draw(bar, tval(bar.b, now)); if (!tdone(bar.b, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = XS.map((x) => P(x, YR, (ZC + ZB) / 2));
  const yLo = P(0, 0, ZC + 6)[1] - 10, yHi = P(120, 70, 0)[1] + 10;
  function hit([sx, sy]) {
    if (sy < yLo || sy > yHi) return -1;
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 16 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bars.forEach((bar, k) => {
      const d = Math.abs(k - a), b = a < 0 ? REST[k] : 1.5 + 9 * FALL[Math.min(d, 3)];
      tset(bar.b, clamp(b, 0, 10.5), now, from < 0 ? 0 : Math.abs(k - from) * stag);
      bar.el.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : FORCE[a] + " N";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "gobardeck",
  means: "A go-bar deck: the springy bar nearest the pointer bows down to press its brace, its neighbours less in turn.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[153, 137], [203, 162], [253, 187], null],
  mount,
});
