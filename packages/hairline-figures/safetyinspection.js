/**
 * Safety inspection: a clipboard with its spring clip, a sheet of four
 * check rows, each a box and a ruled line, and a hard hat with a ridge and a
 * full brim resting on the board's near corner. The pointer picks a row:
 * every box up to it ticks, the rest clear, staggered from it, and the box
 * picked is bright. At rest two rows are ticked and the next box is bright.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is on the sheet's plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, run, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ROWS = [21, 32, 43, 54], REST = 1, Z = 3, HX = 19, HY = 75;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[0, 0, 0], [60, 90, 0], [60, 0, 0], [0, 90, 0], [30, 2, 8], [HX, HY, 20]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // board, sheet, clip
  { const [r, i] = rings(0, 0, 60, 90, 4, 1.5); put(solid(g), prism(P, front, r, i, 0, 2.4)); }
  { const [r, i] = rings(5, 9, 55, 86, 1.2, 0.6); put(solid(g), prism(P, front, r, i, 2.4, Z)); }
  { const [r, i] = rings(18, 2, 42, 12, 2.5, 1); put(solid(g), prism(P, front, r, i, 2.4, 4.6)); }
  { const [r, i] = rings(24, 3, 36, 9, 2.5, 0.9); put(solid(g), prism(P, front, r, i, 4.6, 8)); }

  // rows: box on the left of the reader (+x), ruled line to the right (−x), a tick drawn on
  const rows = ROWS.map((y, k) => {
    const box = solid(g);
    const [r, i] = rings(42, y - 4, 50, y + 4, 1.2, 0.6);
    put(box, prism(P, front, r, i, Z, Z + 0.6));
    mk("path", { class: "nf lo", d: seg(P(38, y - 1.5, Z), P(10, y - 1.5, Z)) + seg(P(38, y + 2, Z), P(20, y + 2, Z)) }, g);
    const tick = mk("path", { class: "nf" }, box.g);
    return { k, y, box, tick, t: tween(k <= REST ? 1 : 0), last: NaN };
  });
  function draw(rw, t) {
    if (t === rw.last) return;
    rw.last = t;
    const zz = Z + 0.6, a = [49, rw.y - 1], b = [46.5, rw.y + 2.5], c = [41, rw.y - 6];
    const L = (p, q, s) => [lerp(p[0], q[0], s), lerp(p[1], q[1], s)];
    const pts = t <= 0.01 ? [] : t < 0.4 ? [a, L(a, b, t / 0.4)] : [a, b, L(b, c, (t - 0.4) / 0.6)];
    rw.tick.setAttribute("d", pts.length ? open(pts.map(([x, y]) => P(x, y, zz))) : "");
  }

  // a pencil lying across the sheet beside the box in play
  const pen = solid(g), py = tween(ROWS[REST + 1]);
  let penLast = NaN;
  function drawPen(y) {
    if (y === penLast) return;
    penLast = y;
    const [r, i] = rings(6, y + 4.5, 40, y + 8, 1.7, 0.6);
    const pr = prism(P, front, r, i, Z, Z + 3);
    put(pen, { sil: pr.sil, crease: pr.crease + seg(P(34, y + 8, Z + 0.3), P(34, y + 8, Z + 2.7)) });
  }

  // the hard hat on the near corner: a full brim, then a dome with a ridge and a headband line
  const Ph = (x, y, z) => P(x + HX, y + HY, z);
  put(solid(g), prism(Ph, front, circ(15, 40), circ(14, 40), 2.4, 3.6));
  const dome = solid(g), dr = [];
  for (let s = 0; s <= 8; s++) { const a = (s / 8) * 1.45; dr.push(...ringAt(Ph, circ(11.5 * Math.cos(a) + 0.01, 32), 3.6 + 15 * Math.sin(a))); }
  dome.sil.setAttribute("d", poly(hull(dr)));
  const ridge = [];
  for (let s = 0; s <= 16; s++) { const a = (s / 16) * Math.PI; ridge.push(Ph(-10.6 * Math.cos(a), 0, 3.6 + 15.8 * Math.sin(a))); }
  dome.cr.setAttribute("d", open(ridge) + open(ringAt(Ph, run(circ(10.4, 32), front), 6)));

  const B = register(stage, (_dt, now) => {
    let moving = false;
    rows.forEach((rw) => { draw(rw, tval(rw.t, now)); if (!tdone(rw.t, now)) moving = true; });
    drawPen(tval(py, now));
    return moving || !tdone(py, now);
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, Z);
    if (x < 4 || x > 56 || y < 15 || y > 60) return -1;
    return clamp(Math.round((y - 21) / 11), 0, 3);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, upto = a < 0 ? REST : a;
    act = a;
    rows.forEach((rw, k) => {
      tset(rw.t, k <= upto ? 1 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      rw.box.sil.classList.toggle("hi", k === (a < 0 ? REST + 1 : a));
    });
    tset(py, ROWS[a < 0 ? REST + 1 : a], now, 0);
    read.textContent = a < 0 ? "rest" : a + 1 + (a ? " checks" : " check");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "safetyinspection",
  means: "A clipboard checklist with a hard hat on it: every box up to the row under the pointer ticks, the rest clear.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[246, 136], [204, 157], [183, 167], null],
  mount,
});
