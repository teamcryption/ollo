/**
 * Calligraphy desk: a slope desk, a flat shelf along its high back edge with
 * three ink pots on it, a sheet of paper lying on the slope and a dip pen.
 * The pointer picks an ink pot: the pen lifts off the paper and dips its
 * nib into that pot, and the pot's rim takes the bright. At rest the pen is
 * writing on the sheet, bright. The read-out counts the dips.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DX = 76, YB = -16, YF = 50, ZB = 30, ZF = 12, WX = [18, 38, 58], WY = -8, WZ = ZB + 8;
const zTop = (y) => (y <= 0 ? ZB : ZB + (ZF - ZB) * (y / YF));
const REST = [44, 26, zTop(26) + 0.6];

function mount({ stage, svg, read }) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[0, YB, 0], [DX, YF, 0], [DX, YB, 0], [0, YF, 0], [WX[0] + 13, WY + 30, WZ + 43], [DX, YB, ZB]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the desk: a wedge, the hull of its foot and its top (flat shelf, then the slope)
  const desk = solid(g);
  const top = [[0, YB], [DX, YB], [DX, 0], [DX, YF], [0, YF], [0, 0]].map(([x, y]) => [x, y, zTop(y)]);
  const foot = [[0, YB, 0], [DX, YB, 0], [DX, YF, 0], [0, YF, 0]];
  desk.sil.setAttribute("d", poly(hull(top.concat(foot).map((p) => P(...p)))));
  const ins = (x, y) => P(x, y, zTop(y));
  desk.cr.setAttribute("d", open([ins(1.5, YB + 1.5), ins(1.5, YF - 1.5), ins(DX - 1.5, YF - 1.5)]) + seg(ins(1.5, 0), ins(DX - 1.5, 0)));
  // a lip along the slope's front edge holds the paper
  const [lr, li] = rings(2, YF - 4, DX - 2, YF - 1, 1.2, 0.5);
  put(solid(g), prism(P, front, lr, li, ZF, ZF + 3));
  // the sheet on the slope, with ruled guide lines
  const sheet = mk("path", { class: "", d: poly([ins(14, 6), ins(62, 6), ins(62, 44), ins(14, 44)].map((p, i) => [p[0], p[1] - 1])) }, g);
  const rule = [];
  for (let y = 14; y < 42; y += 7) rule.push(seg(P(18, y, zTop(y) + 0.4), P(58, y, zTop(y) + 0.4)));
  mk("path", { class: "nf lo", d: rule.join("") }, g);
  sheet.setAttribute("class", "");

  const pots = WX.map((x) => {
    const el = solid(g);
    const [r, i] = rings(x - 5, WY - 5, x + 5, WY + 5, 5, 1.3);
    put(el, prism(P, front, r, i, ZB, WZ));
    const [r2, i2] = rings(x - 2.5, WY - 2.5, x + 2.5, WY + 2.5, 2.5, 0.6);
    const neck = solid(g);
    put(neck, prism(P, front, r2, i2, WZ, WZ + 2.5));
    return { el, neck };
  });

  const pen = solid(g);
  const nib = [tween(REST[0]), tween(REST[1]), tween(REST[2])];
  let last = "";
  function draw(x, y, z) {
    const key = x.toFixed(2) + y.toFixed(2) + z.toFixed(2);
    if (key === last) return;
    last = key;
    const tail = [x + 13, y + 29, z + 40], mid = [x + 2, y + 4.4, z + 6];
    const pts = [];
    for (const d of [-1, 1]) {
      pts.push(P(x, y, z), P(mid[0] + d * 1.7, mid[1], mid[2]), P(tail[0] + d * 2.6, tail[1], tail[2]), P(tail[0] + d * 2.6, tail[1], tail[2] + 2));
    }
    pen.sil.setAttribute("d", poly(hull(pts)));
    pen.cr.setAttribute("d", seg(P(...mid), P(mid[0] + 1.2, mid[1] + 2.6, mid[2] + 3.6)));
  }
  const B = register(stage, (_dt, now) => {
    draw(tval(nib[0], now), tval(nib[1], now), tval(nib[2], now));
    return nib.some((t) => !tdone(t, now));
  });
  bag.add(B.unregister);

  const mids = WX.map((x) => P(x, WY, WZ));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, m[1] - sy); if (d < bd) { bd = d; best = k; } });
    return bd < 24 ? best : -1;
  }
  let act = -2, dips = 0;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    const to = a < 0 ? REST : [WX[a], WY, WZ + 2.5];
    nib.forEach((t, i) => tset(t, to[i], now, 0));
    pen.sil.classList.toggle("hi", a < 0);
    pots.forEach((p, k) => p.el.sil.classList.toggle("hi", k === a));
    if (a >= 0) dips++;
    read.textContent = a < 0 ? "rest" : dips + (dips === 1 ? " dip" : " dips");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: () => {}, destroy: bag.dispose };
}

hairline({
  name: "calligraphydesk",
  means: "A calligraphy slope desk: the dip pen lifts off the sheet and dips its nib into the ink pot under the pointer.",
  rules: [1, 4, 5, 8],
  range: [0, 50, 100],
  tour: [[210, 96], [248, 115], [286, 134], null],
  mount,
});
