/**
 * Milk float: a low electric van with a snub cab and an open flatbed, three
 * crates of bottles in a row on the bed. The pointer picks a crate by where
 * it stands: that crate slides out from the side, its neighbours a little,
 * staggered from it. At rest the middle crate stands part out, bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle).
 */
const {
  Cam, circ, fit, facing, fillet, hull, open, poly, prism, proj, rings, ringAt, rrect, run, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 74, W = 30, CZ = 11, CW = 15, STEP = 17, OUT = 16, FAV = 1, COUNT = [6, 5, 4];
const XS = [3, 3 + STEP, 3 + 2 * STEP];
const disc = (x, y, r, n = 14) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.25);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, 0], [0, W + OUT, 0], [XS[2] + CW, W + OUT, CZ + 18], [56, 4, 40]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (cx, y) => {
    const pts = [];
    for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; pts.push(P(cx + 6 * Math.cos(t), y, 6 + 6 * Math.sin(t))); }
    return poly(pts);
  };
  for (const cx of [12, 62]) mk("path", { d: wheel(cx, 2), class: "lo" }, g);
  put(solid(g), prism(P, front, ...rings(0, 0, L, W, 4, 1.4), 5, CZ));
  for (const cx of [12, 62]) mk("path", { d: wheel(cx, W - 2), class: "sil" }, g);

  const items = XS.map((x, k) => {
    const grp = mk("g", {}, g);
    const box = solid(grp), bottles = [];
    for (let i = 0; i < COUNT[k]; i++) bottles.push({ u: x + 4 + (i % 2) * 7, v: 5 + Math.floor(i / 2) * 7.5, s: solid(grp) });
    return { k, x, grp, box, bottles, y: tween(k === FAV ? OUT * 0.55 : 0), last: NaN };
  });
  // the cab, nearest the front, painted after the crates
  const foot = rrect(54, 1, L, W - 1, 5, 6), top = rrect(56, 3, 68, W - 3, 4, 6), inner = rrect(57.4, 4.4, 66.6, W - 4.4, 2.6, 6);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, CZ).concat(ringAt(P, top, 40)))), crease: open(ringAt(P, run(inner, front), 40)) });
  mk("path", { d: poly(fillet([[69.5, 5, 26], [69.5, W - 5, 26], [67.6, W - 5, 36], [67.6, 5, 36]].map((q) => P(...q)), [1.5, 1.5, 1.5, 1.5])), class: "nf lo" }, g);

  function draw(it, s) {
    if (s === it.last) return;
    it.last = s;
    const y0 = 2 + s;
    put(it.box, prism(P, front, ...rings(it.x, y0, it.x + CW, y0 + 26, 1.6, 0.8), CZ, CZ + 9));
    for (const b of it.bottles) put(b.s, prism(P, front, disc(b.u, b.v + s, 2.4), disc(b.u, b.v + s, 1.4), CZ + 9, CZ + 16));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.y, now)); if (!tdone(it.y, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x + CW / 2, W / 2, CZ + 8));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 26 && Math.abs(mids[best][1] - sy) < 60 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), y = a < 0 ? (k === FAV ? OUT * 0.55 : 0) : dd === 0 ? OUT : dd === 1 ? 3 : 0;
      tset(it.y, y, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.box.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "×" + COUNT[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "milkfloat",
  means: "A milk float with three crates of bottles on its bed: the crate under the pointer slides out from the side, its neighbours a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[159, 104], [198, 123], [237, 143], null],
  mount,
});
