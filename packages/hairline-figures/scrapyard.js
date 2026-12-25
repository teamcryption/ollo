/**
 * Scrapyard: a yard slab with a scrap heap, three steel panels lying on it,
 * and a crane: a cab with a window, a mast and a jib reaching over the
 * heap, a round magnet hanging from its trolley. The pointer picks a panel
 * along the heap: the trolley runs to it, the magnet drops and the panel
 * rises to it, while the panel it held falls back. At rest the magnet holds
 * the middle panel half up, bright. The slider is the lift height.
 *
 * The pattern: one of many in a single row; the hit is the nearest rest
 * centre by screen x.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, PY = 22, PX = [38, 56, 74], PZ = [17, 21, 16], JZ = 74, FAV = 1, KG = [240, 410, 180];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-22, -2, 0], [96, 48, 0], [96, -2, 0], [-22, 48, 0], [-12, PY, JZ + 6], [88, PY, JZ + 6]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 2, b = 1.2) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(p);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  box(g, -22, -2, 96, 48, 0, 3, 6, 2);
  // the crane: cab with a window, mast, jib
  const cab = box(g, -18, 10, 2, 34, 3, 17, 3, 1.2);
  mk("path", { class: "nf lo", d: poly(rrect(-12, 7, -1, 14, 1.5, 3).map((q) => P(q.u, 34, q.v))) }, cab.g);
  box(g, -12, PY - 3, -6, PY + 3, 17, JZ, 2, 0.8);
  // the heap: a rounded mound, with a wheel lying in it
  const hp = [];
  for (const [r, z, i] of [[12, 3, 0], [10, 12, 5], [7, 20, 12]]) hp.push(...ringAt(P, rrect(20 + i, 6 + i * 0.4, 90 - i, 40 - i * 0.4, r, 6), z));
  const heap = solid(g);
  heap.sil.setAttribute("d", poly(hull(hp)));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(30, 34, 5), 7)) + poly(ringAt(P, disc(30, 34, 1.6, 12), 7)) + seg(P(60, 36, 7), P(82, 30, 6)) }, g);
  box(g, -14, PY - 3, 90, PY + 3, JZ, JZ + 5, 2.5, 1);

  // the panels and the magnet
  const panels = PX.map((x, k) => ({ k, x, s: solid(g), z: tween(k === FAV ? 18 : 0), last: NaN }));
  const cable = mk("path", { class: "nf" }, g), mag = solid(g), troll = solid(g);
  const mx = tween(PX[FAV]), mz = tween(PZ[FAV] + 18 + 2);
  let lx = NaN, lz = NaN;
  function drawPanel(p, z) {
    if (z === p.last) return;
    p.last = z;
    const [o, i] = rings(p.x - 8, PY - 7, p.x + 8, PY + 7, 1.2, 0.8);
    put(p.s, prism(P, front, o, i, PZ[p.k] + z, PZ[p.k] + z + 1.4));
  }
  function drawMag(x, z) {
    if (x === lx && z === lz) return;
    lx = x; lz = z;
    cable.setAttribute("d", seg(P(x, PY, JZ), P(x, PY, z + 5)));
    put(mag, prism(P, front, disc(x, PY, 7), disc(x, PY, 5.6), z, z + 5));
    const [o, i] = rings(x - 4, PY - 4, x + 4, PY + 4, 1.5, 0.8);
    put(troll, prism(P, front, o, i, JZ - 3, JZ));
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(mx, now) || !tdone(mz, now);
    panels.forEach((p) => { drawPanel(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; });
    drawMag(tval(mx, now), tval(mz, now));
    return moving;
  });
  bag.add(B.unregister);

  const mids = PX.map((x, k) => P(x, PY, PZ[k]));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 26 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    const k = a < 0 ? FAV : a, h = a < 0 ? 18 : lift;
    tset(mx, PX[k], now, 0);
    tset(mz, PZ[k] + h + 1.6, now, 120);
    panels.forEach((p) => {
      tset(p.z, p.k === k ? h : 0, now, p.k === k ? 260 : 0);
      p.s.sil.classList.toggle("hi", p.k === k);
    });
    read.textContent = a < 0 ? "rest" : KG[a] + " kg";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; if (act >= 0) { const a = act; act = -2; setActive(a); } }, destroy: bag.dispose };
}

hairline({
  name: "scrapyard",
  means: "A scrapyard crane over a heap: the magnet runs to the panel under the pointer, drops and lifts it, and lets the last one fall.",
  rules: [1, 5, 6, 8],
  range: [16, 30, 44],
  tour: [[202, 190], [224, 195], [246, 213], null],
  mount,
});
