/**
 * Hostel kitchen: two walls of a shared kitchen, a counter with a sink and a
 * two-ring hob under the window, a long table between two benches, and a bank
 * of twelve food lockers on the back wall, a jar or a tin waiting in each.
 * The pointer picks a locker on the bank's face: its door swings open, the
 * doors round it crack open after it, staggered by distance on the grid. At
 * rest one door stands open, bright, another ajar. The slider is the stagger.
 *
 * The pattern: a grid on a face plane; the hit solves the pointer onto the
 * doors' closed plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 100, D = 70, H = 48, T = 4, NC = 4, NR = 3, X0 = 40, CW = 14, FY = 12, Z0 = 3;
const REST = { "1,2": 0.72, "0,0": 0.16 }, FAV = [1, 2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const W3 = (pts) => pts.map((q) => P(...q));
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const at = (x, y, r) => circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 5).map((q) => P(q.u, q.v, z)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));

  // the room: slab, two back walls, a window over the counter
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const wall = solid(g), b = 0.9, i = T - b;
  put(wall, {
    sil: poly(fillet(W3([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]]), [2.4, 2.4, 2.4, 2.4, 2.4, 2.4, 2.4, 2.4], 3)),
    crease: open(fillet(W3([[W - b, b - T, H], [W - b, i - T, H], [i - T, i - T, H], [i - T, D - b, H], [b - T, D - b, H]]), [0, 2, 2, 2, 0], 3)),
  });
  line(g, fx(0, 24, 26, 50, 40, 1.4) + fx(0, 26, 28, 48, 38, 1) + seg(P(0, 37, 28), P(0, 37, 38)));

  // the counter: a sink with a tap, a hob with two rings
  box(g, 0, 18, 15, 60, 0, 18, 1.6, 0.9);
  line(g, top(18, 3, 22, 12, 34, 2) + seg(P(1.5, 28, 18), P(1.5, 28, 23)) + seg(P(1.5, 28, 23), P(5, 28, 23)) + poly(ringAt(at(7.5, 43, 3.2), 18)) + poly(ringAt(at(7.5, 52, 3.2), 18)));
  function ringAt(ring, z) { return ring.map((q) => P(q.u, q.v, z)); }

  // the locker bank, each cell's recess and what it keeps
  box(g, X0 - 2, 0, X0 + NC * CW + 2, FY, 0, Z0 + NR * CW + 2, 1.8, 1);
  const cells = [];
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
    const x = X0 + c * CW, z = Z0 + r * CW, inner = mk("g", {}, g);
    line(inner, fy(FY, x + 0.8, z + 0.8, x + CW - 0.8, z + CW - 0.8, 0.8));
    const s = solid(inner), jar = (c + r) % 2 === 0, cx = x + 5.5, cy = 10.6;
    if (jar) put(s, prism(P, front, at(cx, cy, 1.6), at(cx, cy, 1.1), z + 1, z + 7.5));
    else { const [a, n] = rings(cx - 3, cy - 1.4, cx + 3, cy + 1.4, 0.8, 0.4); put(s, prism(P, front, a, n, z + 1, z + 5.5)); }
    cells.push({ r, c, x, z, v: tween(REST[r + "," + c] || 0), last: NaN });
  }
  const doors = mk("g", {}, g);
  cells.sort((p, q) => p.c - q.c || q.r - p.r).forEach((d) => { d.el = line(doors, "", "sil"); d.vent = line(doors, ""); });

  // the long table between two benches
  box(g, 38, 30, 86, 34, 9, 11, 1.2, 0.6);
  [[40, 31], [83, 31]].forEach(([x, y]) => box(g, x, y, x + 1.6, y + 2, 0, 9, 0.6, 0.2));
  box(g, 36, 37, 88, 52, 17, 19, 1.8, 0.9);
  [[38, 39], [85, 39], [38, 49], [85, 49]].forEach(([x, y]) => box(g, x, y, x + 1.6, y + 1.6, 0, 17, 0.6, 0.2));
  box(g, 38, 55, 86, 59, 9, 11, 1.2, 0.6);
  [[40, 56], [83, 56]].forEach(([x, y]) => box(g, x, y, x + 1.6, y + 2, 0, 9, 0.6, 0.2));

  function draw(d, v) {
    if (v === d.last) return;
    d.last = v;
    const t = rad(108 * v), pt = (u, z) => P(d.x + 0.6 + u * Math.cos(t), FY + 0.3 + u * Math.sin(t), z);
    d.el.setAttribute("d", poly(fillet([pt(0, d.z + 0.6), pt(12.8, d.z + 0.6), pt(12.8, d.z + CW - 0.6), pt(0, d.z + CW - 0.6)], [1, 1, 1, 1], 3)));
    d.vent.setAttribute("d", seg(pt(4, d.z + 10.5), pt(10, d.z + 10.5)) + seg(pt(4, d.z + 9), pt(10, d.z + 9)) + seg(pt(10.8, d.z + 5), pt(10.8, d.z + 7.5)));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    cells.forEach((d) => { draw(d, tval(d.v, now)); if (!tdone(d.v, now)) m = true; });
    return m;
  });
  bag.add(B.unregister);

  // the hit: the pointer solved onto the closed doors' plane, y = FY
  const O = P(0, FY, 0), ax = P(1, FY, 0), az = P(0, FY, 1);
  function hit([sx, sy]) {
    const x = (sx - O[0]) / (ax[0] - O[0]), z = (sy - O[1] - (ax[1] - O[1]) * x) / (az[1] - O[1]);
    const c = Math.floor((x - X0) / CW), r = Math.floor((z - Z0) / CW);
    return c < 0 || c >= NC || r < 0 || r >= NR ? null : [r, c];
  }
  let act = "";
  function setActive(a) {
    const key = a ? a.join() : "rest";
    if (key === act) return;
    const now = performance.now();
    act = key;
    cells.forEach((d) => {
      const dist = a ? Math.abs(d.r - a[0]) + Math.abs(d.c - a[1]) : 0;
      const v = !a ? REST[d.r + "," + d.c] || 0 : dist === 0 ? 1 : clamp(0.46 - 0.2 * (dist - 1), 0, 1);
      tset(d.v, v, now, a ? dist * stag : 0);
      const on = a ? dist === 0 : d.r === FAV[0] && d.c === FAV[1];
      d.el.classList.toggle("hi", on);
    });
    read.textContent = a ? "locker " + (a[0] * NC + a[1] + 1) : "rest";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hostelkitchen",
  means: "A shared hostel kitchen: the food locker under the pointer swings open, the lockers round it crack open after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[228, 171], [248, 157], [288, 153], null],
  mount,
});
