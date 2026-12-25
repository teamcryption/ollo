/**
 * Customer database: a low card-file cabinet on a plinth with four wide
 * drawers in one row, each with a cup pull and a label holder, full of
 * contact cards whose tabs step across the drawer. The pointer picks a
 * drawer by where it stands: it slides out long, cards and all, and the
 * drawers beside it come ajar, staggered from it. At rest one drawer stands
 * half open, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the drawer
 * whose resting front is nearest the pointer's x on screen.
 */
const {
  Cam, fit, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, DW = 21, D = 26, OUT = 30, Z0 = 8, Z1 = 27, SIDE = 20, FAV = 1;
const REST = [3, 15, 0, 6], CNT = [128, 64, 212, 37], NC = 11, PITCH = 2.8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.8);
  const X1 = N * DW;
  fit(C, [[-2, 0, 0], [X1 + 2, 0, 0], [X1 + 2, D + 4, 0], [0, D + OUT + 3, 0], [-2, 0, 36], [X1 + 2, 0, 36], [DW, D + OUT, 30]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  { const [r, i] = rings(1, 2, X1 - 1, D - 1, 2, 0.8); put(solid(g), prism(P, front, r, i, 0, 3)); }
  { const [r, i] = rings(-2, 0, X1 + 2, D, 3, 1.2); put(solid(g), prism(P, front, r, i, 3, 34)); }
  // the plinth's front reveal under the drawers
  mk("path", { class: "nf lo", d: seg(P(0, D, 5.5), P(X1, D, 5.5)) }, g);

  const drawers = [];
  for (let k = 0; k < N; k++) {
    const x0 = k * DW + 1.6, x1 = (k + 1) * DW - 1.6, grp = mk("g", {}, g);
    const box = solid(grp), cards = [];
    for (let j = 0; j < NC; j++) cards.push(mk("path", {}, grp));
    const face = solid(grp), bits = mk("path", { class: "nf lo" }, face.g);
    drawers.push({ k, x0, x1, box, cards, face, bits, o: tween(REST[k]), last: NaN });
  }

  function card(d, y, j) {
    const a = d.x0 + 1.6, b = d.x1 - 1.6, w = (b - a) / 3, t0 = a + (j % 3) * w + 0.6, t1 = t0 + w - 1.2, zb = SIDE - 1, zt = Z1 - 1.5;
    return poly([[a, zb], [b, zb], [b, zt], [t1, zt], [t1, zt + 3.2], [t0, zt + 3.2], [t0, zt], [a, zt]].map(([x, z]) => P(x, y, z)));
  }
  function draw(d, o) {
    if (o === d.last) return;
    d.last = o;
    const yf = D + o;
    if (o > 1.2) {
      const [r, i] = rings(d.x0, D, d.x1, yf, 1, 0.6);
      put(d.box, prism(P, front, r, i, Z0, SIDE));
    } else put(d.box, { sil: "", crease: "" });
    d.cards.forEach((c, j) => { const y = yf - 3 - (NC - 1 - j) * PITCH; c.setAttribute("d", y > D + 0.8 ? card(d, y, j) : ""); });
    const [fr, fi] = rings(d.x0 - 0.6, yf, d.x1 + 0.6, yf + 2, 1, 0.6);
    put(d.face, prism(P, front, fr, fi, Z0 - 1, Z1));
    const xc = (d.x0 + d.x1) / 2, F = (x, z) => P(x, yf + 2, z);
    d.bits.setAttribute("d", open([F(xc - 4, 15.5), F(xc - 3, 13.5), F(xc + 3, 13.5), F(xc + 4, 15.5)]) + poly([F(xc - 4.5, 19.5), F(xc + 4.5, 19.5), F(xc + 4.5, 23.5), F(xc - 4.5, 23.5)]));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of drawers) { draw(d, tval(d.o, now)); if (!tdone(d.o, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = drawers.map((d) => P((d.x0 + d.x1) / 2, D, 18));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 30 && Math.abs(mids[best][1] - sy) < 75 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    drawers.forEach((d, k) => {
      const dd = Math.abs(k - a), o = a < 0 ? REST[k] : dd === 0 ? OUT : dd === 1 ? 7 : 2;
      tset(d.o, o, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      d.face.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : CNT[a] + " cards";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "crm",
  means: "A card-file cabinet of four drawers: the drawer under the pointer slides out full of contact cards, its neighbours come ajar.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[150, 170], [200, 190], [250, 210], null],
  mount,
});
