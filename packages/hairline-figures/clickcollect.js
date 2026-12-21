/**
 * Click and collect: a pick-up counter under a canopy, a back panel with a
 * shelf rail, and a row of six paper carrier bags of different sizes waiting
 * on the counter top, each with a folded rim and a rope handle. The pointer
 * picks a bag by where it stands: it slides forward to the customer, and the
 * bags beside it shuffle a little, staggered from it. At rest one bag is
 * already half out, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the bag
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, fit, facing, open, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = [18, 14, 20, 15, 19, 14], H = [20, 27, 17, 25, 19, 23], D = 11, GAP = 2, OUT = 22, FAV = 3, TOP = 32, Y0 = 4;
const xs = []; { let x = 5; for (const w of W) { xs.push(x); x += w + GAP; } }
const X1 = xs[5] + W[5] + 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[0, -6, 0], [X1, 40, 0], [X1, -6, 0], [0, 40, 0], [0, -6, 96], [X1, 16, 96]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b, p = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(p); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(0, -6, X1, -1, 0, 88, 1.5, 0.8);
  box(-3, -8, X1 + 3, 16, 88, 93, 2, 1);
  const rail = mk("path", { class: "nf lo" }, g);
  rail.setAttribute("d", seg(P(4, -1, 66), P(X1 - 4, -1, 66)) + seg(P(4, -1, 70), P(X1 - 4, -1, 70)));
  box(0, 0, X1, 38, 0, TOP - 2, 3, 1.4);
  box(-1, -1, X1 + 1, 40, TOP - 2, TOP, 2, 0.8);
  const kick = mk("path", { class: "nf lo" }, g);
  kick.setAttribute("d", seg(P(4, 38, 5), P(X1 - 4, 38, 5)));

  const bags = W.map((w, k) => {
    const el = solid(g), det = mk("path", { class: "nf lo" }, el.g), hd = mk("path", { class: "nf" }, el.g);
    return { k, w, h: H[k], x0: xs[k], el, det, hd, y: tween(k === FAV ? 7 : 0), last: NaN };
  });
  function draw(b, y) {
    if (y === b.last) return;
    b.last = y;
    const y0 = Y0 + y, z1 = TOP + b.h, xm = b.x0 + b.w / 2, ym = y0 + D / 2;
    const [r, i] = rings(b.x0, y0, b.x0 + b.w, y0 + D, 1, 0.6);
    put(b.el, prism(P, front, r, i, TOP, z1));
    b.det.setAttribute("d", seg(P(b.x0 + 0.6, y0 + D, z1 - 4), P(b.x0 + b.w - 0.6, y0 + D, z1 - 4)) + seg(P(b.x0 + b.w, y0 + 0.6, z1 - 4), P(b.x0 + b.w, y0 + D - 0.6, z1 - 4)));
    const arc = [];
    for (let j = 0; j <= 12; j++) { const t = (j / 12) * Math.PI; arc.push(P(xm - (b.w / 2 - 3.5) * Math.cos(t), ym, z1 + 11 * Math.sin(t))); }
    b.hd.setAttribute("d", open(arc));
  }

  let painted = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bags) { draw(b, tval(b.y, now)); if (!tdone(b.y, now)) moving = true; }
    const order = bags.slice().sort((a, c) => a.x0 + tval(a.y, now) * 1.4 - (c.x0 + tval(c.y, now) * 1.4));
    const key = order.map((b) => b.k).join();
    if (key !== painted) { painted = key; for (const b of order) g.appendChild(b.el.g); }
    return moving;
  });
  bag.add(B.unregister);

  const mids = bags.map((b) => P(b.x0 + b.w / 2, Y0 + D, TOP + b.h / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 18 && Math.abs(mids[best][1] - sy) < 60 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bags.forEach((b, k) => {
      const d = Math.abs(k - a);
      const y = a < 0 ? (k === FAV ? 7 : 0) : d === 0 ? OUT : d === 1 ? 5 : 0;
      tset(b.y, y, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "bag " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "clickcollect",
  means: "A click-and-collect counter of carrier bags: the bag under the pointer slides forward, its neighbours shuffle after it.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[150, 115], [192, 132], [273, 170], null],
  mount,
});
