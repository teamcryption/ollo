/**
 * Gold vault: a cage room on a slab, barred on its two back walls, with a
 * shelf of four bays holding stacks of gold bars on two levels, and a flat
 * trolley loaded with bars on the open floor. The pointer picks a bay by
 * where it is along the shelf: the trolley rolls to it and that bay's bars
 * slide forward, the bays beside it slide less, staggered from it. At rest
 * the trolley waits at one bay, its bars bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the pick is the bay whose
 * resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 104, Y1 = 64, WH = 62, BX = [8, 31, 54, 77], BW = 23, SY0 = 4, SY1 = 22, LZ = [4, 25];
const LAY = [[[3, 2, 1], [2, 1]], [[2, 1], [3, 2]], [[3, 2], [3, 2, 1]], [[3, 3, 2], [1]]];
const COUNT = LAY.map((b) => b.flat().reduce((s, n) => s + n, 0)), FAV = 2, OUT = 5, TY = 50;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[0, 0, -4], [X1, Y1, -4], [X1, 0, -4], [0, Y1, -4], [0, 0, WH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the slab and the cage: corner posts, bars on the two back walls
  box(g, 0, 0, X1, Y1, -4, 0, 3, 1.4);
  let bars = seg3([0, 0, WH], [X1, 0, WH]) + seg3([0, 0, WH], [0, Y1, WH]);
  for (let x = 6; x < X1; x += 6) bars += seg3([x, 0, 0], [x, 0, WH]);
  for (let y = 6; y < Y1; y += 6) bars += seg3([0, y, 0], [0, y, WH]);
  function seg3(a, b) { return open([P(...a), P(...b)]); }
  mk("path", { class: "nf lo", d: bars }, g);
  [[1.5, 1.5], [X1 - 1.5, 1.5], [1.5, Y1 - 1.5]].forEach(([x, y]) => box(g, x - 1.5, y - 1.5, x + 1.5, y + 1.5, 0, WH, 1.4, 0.5));

  // a gold bar: a tapered block, long side running into the shelf
  function bar(el, xc, yc, z0) {
    const foot = rrect(xc - 2.4, yc - 4.6, xc + 2.4, yc + 4.6, 0.8, 3), top = rrect(xc - 1.7, yc - 3.8, xc + 1.7, yc + 3.8, 0.6, 3);
    el.sil.setAttribute("d", poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z0 + 3)))));
    el.cr.setAttribute("d", open(ringAt(P, run(rrect(xc - 1.2, yc - 3.3, xc + 1.2, yc + 3.3, 0.4, 3), front), z0 + 3)));
  }
  function stack(lay, x0) {
    const out = [];
    lay.forEach((n, li) => { for (let j = 0; j < n; j++) out.push([x0 + BW / 2 + (j - (n - 1) / 2) * 5.6, li * 3]); });
    return out;
  }

  // the shelf, bay by bay from far to near: board, bars, board, bars, then the upright on its near side
  box(g, BX[0] - 2, SY0, BX[0], SY1, 0, LZ[1] + 14);
  const bays = BX.map((x0, k) => {
    const levels = LZ.map((z, l) => {
      box(g, x0, SY0, x0 + BW, SY1, z - 2, z, 0.8, 0.5);
      return stack(LAY[k][l], x0).map(([x, dz]) => ({ x, z: z + dz, el: solid(g) }));
    });
    box(g, x0 + BW, SY0, x0 + BW + 2, SY1, 0, LZ[1] + 14);
    return { k, levels, y: tween(k === FAV ? 2 : 0), last: NaN };
  });

  // the trolley: casters, a flat bed, a handle, a load of bars
  const tro = mk("g", {}, g), wheels = mk("g", {}, tro), bed = solid(tro), handle = mk("g", {}, tro);
  const load = stack([3, 2], -BW / 2).map(([x, dz]) => ({ x, z: dz, el: solid(tro) }));
  const tx = tween(BX[FAV] + BW / 2);
  let tLast = NaN;
  function drawTrolley(cx) {
    if (cx === tLast) return;
    tLast = cx;
    wheels.replaceChildren(); handle.replaceChildren();
    [[-9, -5], [9, -5], [-9, 5], [9, 5]].forEach(([dx, dy]) => box(wheels, cx + dx - 2, TY + dy - 2, cx + dx + 2, TY + dy + 2, 0, 5, 1.9, 0.5));
    const [o, i] = rings(cx - 12, TY - 8, cx + 12, TY + 8, 2, 0.9);
    put(bed, prism(P, front, o, i, 5, 7.5));
    box(handle, cx + 10, TY - 7, cx + 12, TY - 5, 7.5, 24, 0.9, 0.3);
    box(handle, cx + 10, TY + 5, cx + 12, TY + 7, 7.5, 24, 0.9, 0.3);
    box(handle, cx + 10, TY - 7, cx + 12, TY + 7, 22, 24.5, 0.9, 0.3);
    load.forEach((b) => bar(b.el, cx + b.x, TY - 1.5, 7.5 + b.z));
    tro.appendChild(handle);
  }
  function drawBay(b, y) {
    if (y === b.last) return;
    b.last = y;
    b.levels.forEach((lv) => lv.forEach((t) => bar(t.el, t.x, (SY0 + SY1) / 2 + y, t.z)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    bays.forEach((b) => { drawBay(b, tval(b.y, now)); if (!tdone(b.y, now)) moving = true; });
    drawTrolley(tval(tx, now));
    return moving || !tdone(tx, now);
  });
  bag.add(B.unregister);

  // the hit: the bay whose resting middle is nearest the pointer's x
  const mids = BX.map((x0) => P(x0 + BW / 2, SY1, 16));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 22 && Math.abs(mids[best][1] - sy) < 60 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, pick = a < 0 ? FAV : a;
    act = a;
    bays.forEach((b, k) => {
      const d = Math.abs(k - a);
      tset(b.y, a < 0 ? (k === FAV ? 2 : 0) : d === 0 ? OUT : d === 1 ? 1.5 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.levels[0].forEach((t) => t.el.sil.classList.toggle("hi", k === pick));
    });
    tset(tx, BX[pick] + BW / 2, now, 0);
    read.textContent = a < 0 ? "rest" : COUNT[a] + " bars";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "goldvault",
  means: "A barred gold vault: the trolley rolls to the shelf bay under the pointer and its bars slide forward, the bays beside it less.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[179, 127], [215, 145], [288, 182], null],
  mount,
});
