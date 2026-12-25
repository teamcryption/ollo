/**
 * Hotel laundry: two walls of a back-of-house room with a row of four big
 * front-loading washers under a shelf of detergent, and a folding table with
 * stacks of folded towels by the window. The pointer picks a washer along
 * the row: its porthole door swings open and its drum turns, the neighbours'
 * doors crack open after it, staggered. At rest one door stands ajar, bright.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row, picked by the rest centre's
 * screen x; one tween per washer drives door and drum together.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, prism, proj, rad, rings, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 96, D = 62, H = 46, T = 4, N = 4, FY = 20, CZ = 11;
const KG = [8, 11, 14, 18], BASE = [0.3, 1.2, 2.1, 0.8], REST = [0, 0.62, 0, 0.08], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const W3 = (pts) => pts.map((q) => P(...q));
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const ringY = (cx, cz, r, n = 32) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(cx + r * Math.cos(a), FY, cz + r * Math.sin(a)); });

  // the room: floor slab and two back walls, a window and a shelf
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const wall = solid(g), b = 0.9, i = T - b;
  put(wall, {
    sil: poly(fillet(W3([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]]), [2.4, 2.4, 2.4, 2.4, 2.4, 2.4, 2.4, 2.4], 3)),
    crease: open(fillet(W3([[W - b, b - T, H], [W - b, i - T, H], [i - T, i - T, H], [i - T, D - b, H], [b - T, D - b, H]]), [0, 2, 2, 2, 0], 3)),
  });
  line(g, fx(0, 30, 26, 54, 40, 1.4) + fx(0, 32, 28, 52, 38, 1) + seg(P(0, 42, 28), P(0, 42, 38)));
  box(g, 4, 0, 90, 8, 33, 34.6, 0.8, 0.4);
  [[10, 7], [20, 9], [30, 6], [74, 8]].forEach(([x, h], k) => box(g, x, 1.5, x + (k === 1 ? 7 : 5), 6.5, 34.6, 34.6 + h, 1.6, 0.6));

  // the washers: a rounded cabinet, a control strip, a drawer and the drum
  const ws = [];
  for (let k = 0; k < N; k++) {
    const x0 = 6 + k * 21, cx = x0 + 9.5, grp = mk("g", {}, g);
    box(grp, x0, 0, x0 + 19, FY, 0, 25, 2.4, 1.1);
    line(grp, seg(P(x0 + 1, FY, 19.5), P(x0 + 18, FY, 19.5)) + fy(FY, x0 + 2, 20.8, x0 + 8, 23.4, 0.6) + poly(ringY(x0 + 15, 22.1, 1.3, 16)) + poly(ringY(cx, CZ, 5.6)));
    ws.push({ k, cx, grp, vanes: line(grp, "", "nf"), v: tween(REST[k]), last: NaN });
  }
  const doors = mk("g", {}, g);
  ws.forEach((w) => { w.glass = line(doors, ""); w.door = line(doors, "", "sil"); });

  // the folding table and its towels
  box(g, 3, 31, 21, 58, 16.5, 18.5, 1.6, 0.8);
  [[4, 32], [18, 32], [4, 55], [18, 55]].forEach(([x, y]) => box(g, x, y, x + 2, y + 2, 0, 16.5, 0.8, 0.3));
  [[34, 3], [46, 2]].forEach(([y, n]) => { for (let j = 0; j < n; j++) box(g, 6, y, 16, y + 8, 18.5 + j * 2.4, 20.9 + j * 2.4, 1.8, 0.7); });

  function draw(w, v) {
    if (v === w.last) return;
    w.last = v;
    const a = BASE[w.k] + v * 4, vs = [];
    for (let j = 0; j < 3; j++) { const t = a + (j * Math.PI * 2) / 3; vs.push(seg(P(w.cx + 1.6 * Math.cos(t), FY, CZ + 1.6 * Math.sin(t)), P(w.cx + 5.2 * Math.cos(t), FY, CZ + 5.2 * Math.sin(t)))); }
    w.vanes.setAttribute("d", vs.join(""));
    const t = rad(104 * v), hx = w.cx - 7;
    const ring = (r) => Array.from({ length: 32 }, (_, j) => { const q = (j / 32) * Math.PI * 2, u = 7 + r * Math.cos(q); return P(hx + u * Math.cos(t), FY + 0.4 + u * Math.sin(t), CZ + r * Math.sin(q)); });
    w.door.setAttribute("d", poly(ring(7)) + poly(ring(5.2).reverse()));
    w.glass.setAttribute("d", poly(ring(6.1)));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    ws.forEach((w) => { draw(w, tval(w.v, now)); if (!tdone(w.v, now)) m = true; });
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 12);
    if (x < -6 || x > W + 4 || y < -24 || y > D) return -1;
    let best = -1, bd = Infinity;
    ws.forEach((w) => { const d = Math.abs(P(w.cx, FY, CZ)[0] - sx); if (d < bd) { bd = d; best = w.k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    ws.forEach((w) => {
      const d = Math.abs(w.k - a), v = a < 0 ? REST[w.k] : d === 0 ? 1 : clamp(0.78 - 0.26 * d, 0, 1);
      tset(w.v, v, now, from < 0 ? 0 : Math.abs(w.k - from) * stag);
      w.door.classList.toggle("hi", w.k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : KG[a] + " kg";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotellaundry",
  means: "A hotel laundry room: the washer under the pointer swings its porthole open and turns its drum, the neighbours crack open after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[169, 131], [230, 161], [260, 176], null],
  mount,
});
