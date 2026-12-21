/**
 * Campaign planning: a meeting corner on a floor, a round table on a
 * pedestal with three chairs pulled up to it, and on the wall behind a
 * planning board in three columns with cards pinned in them. The pointer
 * picks a card: it slides along into the last column, the cards beside it
 * shift a little toward the next column, staggered from it. At rest one
 * card sits half way between columns, bright. The slider is the stagger.
 *
 * The pattern: one of many on a face; the hit is the nearest card's rest
 * centre on screen, which never moves.
 */
const {
  Cam, circ, facing, fit, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FW = 140, FD = 104, WT = 5, BX0 = 22, BX1 = 118, BZ0 = 30, BZ1 = 82, FY = WT + 1.2, CW = (BX1 - BX0) / 3, KW = 25, KH = 10;
const CARDS = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [2, 0], [1, 2]], REST_DX = [0, 0, 0, 0, 14, 0, 0], FAV = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-2, -2, -2], [FW, -2, -2], [-2, FD, -2], [FW, FD, -2], [0, 0, 92], [FW, 0, 92]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => {
    const m = Math.min(x1 - x0, y1 - y0) / 2, [o, i] = rings(x0, y0, x1, y1, Math.min(r, m), Math.min(b, m * 0.6)), s = solid(g);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const cyl = (cx, cy, R, z0, z1, b) => { const s = solid(g); put(s, prism(P, front, circ(R, 24).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy })), circ(R - b, 24).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy })), z0, z1)); return s; };
  const onF = (q) => P(q.u, FY, q.v);

  // floor, wall, the board with its column rules and header strips
  box(-2, -2, FW, FD, -2, 0, 3, 1.4);
  box(0, 0, FW, WT, 0, 92, 1.5, 0.8);
  const board = box(BX0 - 3, WT, BX1 + 3, FY, BZ0 - 3, BZ1 + 3, 1, 0.4);
  let d = "";
  for (let c = 1; c < 3; c++) d += seg(P(BX0 + c * CW, FY, BZ0), P(BX0 + c * CW, FY, BZ1));
  for (let c = 0; c < 3; c++) d += poly(rrect(BX0 + c * CW + 6, BZ1 - 5, BX0 + (c + 1) * CW - 6, BZ1 - 2, 0.6, 2).map(onF));
  d += seg(P(BX0, FY, BZ0 - 3), P(BX1, FY, BZ0 - 3));
  mk("path", { class: "nf lo", d }, board.g);

  const cards = CARDS.map(([c, j], i) => {
    const x = BX0 + c * CW + (CW - KW) / 2, z = BZ1 - 9 - (j + 1) * (KH + 1.6);
    return { i, x, z, el: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g), dx: tween(REST_DX[i]), dz: tween(0), last: "" };
  });
  function draw(k, dx, dz) {
    const key = dx + "," + dz;
    if (key === k.last) return;
    k.last = key;
    const x = k.x + dx, z = k.z + dz, y = FY + 0.5;
    k.el.setAttribute("d", poly(rrect(x, z, x + KW, z + KH, 1, 2).map((q) => P(q.u, y, q.v))));
    k.cr.setAttribute("d", seg(P(x + 3, y, z + KH - 3), P(x + KW - 6, y, z + KH - 3)) + seg(P(x + 3, y, z + 3), P(x + KW - 10, y, z + 3)));
  }

  // chairs and the table, back to front
  function chair(cx, cy, side) {
    const [bx0, by0, bx1, by1] = side === "back" ? [cx - 7, cy - 8, cx + 7, cy - 6] : side === "left" ? [cx - 8, cy - 7, cx - 6, cy + 7] : [cx + 6, cy - 7, cx + 8, cy + 7];
    box(cx - 1.4, cy - 1.4, cx + 1.4, cy + 1.4, 0, 15, 1, 0.4);
    if (side !== "right") box(bx0, by0, bx1, by1, 17, 36, 0.8, 0.3);
    box(cx - 8, cy - 8, cx + 8, cy + 8, 15, 17.5, 2.5, 0.8);
    if (side === "right") box(bx0, by0, bx1, by1, 17, 36, 0.8, 0.3);
  }
  chair(70, 36, "back");
  chair(38, 66, "left");
  cyl(70, 66, 11, 0, 1.6, 1);
  cyl(70, 66, 2.6, 1.6, 26, 0.8);
  const top = cyl(70, 66, 24, 26, 28.5, 1.4);
  mk("path", { class: "nf lo", d: poly(rrect(58, 56, 72, 66, 1, 2).map((q) => P(q.u, q.v, 28.5))) + poly(rrect(74, 68, 84, 76, 1, 2).map((q) => P(q.u, q.v, 28.5))) }, top.g);
  chair(102, 66, "right");

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const k of cards) { draw(k, tval(k.dx, now), tval(k.dz, now)); if (!tdone(k.dx, now) || !tdone(k.dz, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const centres = cards.map((k) => P(k.x + KW / 2, FY, k.z + KH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = 15 * 15;
    centres.forEach(([x, y], i) => { const d2 = (x - sx) ** 2 + (y - sy) ** 2; if (d2 < bd) { bd = d2; best = i; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cards.forEach((k, i) => {
      const dist = Math.abs(i - a), endX = BX0 + 2 * CW + (CW - KW) / 2;
      const dx = a < 0 ? REST_DX[i] : dist === 0 ? endX - k.x : dist === 1 ? (k.x < BX0 + 2 * CW ? CW : 0) : dist === 2 ? (k.x < BX0 + 2 * CW ? CW / 2 : 0) : 0;
      const dz = a >= 0 && dist === 0 ? BZ0 + 2 - k.z : 0;
      const delay = from < 0 ? 0 : Math.abs(i - from) * stag;
      tset(k.dx, dx, now, delay);
      tset(k.dz, dz, now, delay);
      k.el.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "card " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "marketingteam",
  means: "A campaign meeting by a planning board: the card under the pointer slides into the last column, its neighbours shift a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[215, 100], [249, 117], [283, 134], null],
  mount,
});
