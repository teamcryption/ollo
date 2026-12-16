/**
 * Cafeteria: a serving counter with pans of food under a glass guard, a tray
 * rail along its front, a kitchen hatch behind, and two long tables with
 * benches. The trays slide along the rail and the tables toward the pointer
 * and queue up there, the nearest one bright. At rest they are spread out
 * unevenly. The slider is how tightly they gather.
 *
 * The pattern: parts sliding along a line in a kept order, one spring per
 * tray; the pick is by the trays' resting places, which never move.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, register, put, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room: a slab, two back walls as one L, and builders for boxes, drums, soft bars and marks on a face. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // the hull of small balls at world points: a rod, a soft panel, a cushion
  const soft = (pts, r) => poly(hull(pts.flatMap((a) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); })));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  const holeX = (p, x, y0, z0, y1, z1, d) => {
    line(p, fx(x, y0, z0, y1, z1), "");
    line(p, open([P(x, y0 + d, z1), P(x, y0 + d, z0 + 0.816 * d), P(x, y1, z0 + 0.816 * d)]));
  };
  const holeY = (p, y, x0, z0, x1, z1, d) => {
    line(p, fy(y, x0, z0, x1, z1), "");
    line(p, open([P(x0 + d, y, z1), P(x0 + d, y, z0 + 0.816 * d), P(x1, y, z0 + 0.816 * d)]));
  };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, line, box, cyl, soft, fy, fx, top, holeX, holeY };
}
const GAP = 19, LO = 18, HI = 102;
const LINES = [
  { y: 46, z: 22, homes: [26, 70, 97] },
  { y: 73, z: 20.5, homes: [42, 74, 101] },
  { y: 107, z: 20.5, homes: [30, 82, 102] },
];
const FAV = [0, 1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, box, cyl, soft, fy, fx, top, holeX, holeY } = kit(svg, 1.66, 114, 122, 68);
  let reach = value;

  // the kitchen hatch with its pots, and a wide window on the side wall
  holeY(g, 0, 24, 32, 94, 60, 4);
  for (const [x, r, h] of [[40, 6, 10], [58, 7, 13], [77, 5.5, 8]]) {
    cyl(g, x, 2, r, 33, 33 + h, 1);
    cyl(g, x, 2, 1.2, 33 + h, 35 + h, 0);
  }
  box(g, 22, 0, 96, 8, 30, 32.5, 1, 0.6);
  holeX(g, 0, 50, 24, 110, 58, 3);
  for (const y of [70, 90]) line(g, seg(P(0, y, 26), P(0, y, 58)));

  // the counter: panelled front, pans of food, the rail for trays
  box(g, 10, 20, 108, 39, 0, 25, 2);
  for (let x = 12; x < 100; x += 19) line(g, fy(39, x + 1.5, 3, x + 17, 17, 1.2));
  for (let k = 0; k < 5; k++) {
    const x = 14.5 + k * 18.4;
    line(g, top(25, x, 24, x + 15.6, 36, 1.6), "");
    const heap = k % 2 ? [[x + 5, 30, 25.5], [x + 10.6, 30, 25.5]] : [[x + 4.4, 30, 25], [x + 8, 30, 27], [x + 11.4, 30, 25]];
    line(g, soft(heap, 3), "");
  }
  box(g, 8, 39, 110, 53, 19.5, 22, 1.6, 0.8);
  // the glass guard on its posts, with a shelf on top
  for (const x of [13, 59, 105]) line(g, soft([[x, 24, 25], [x, 24, 46]], 0.8), "sil");
  box(g, 10, 19, 108, 30, 46, 48, 1.4, 0.8);
  line(g, poly(fillet([P(12, 30, 46), P(106, 30, 46), P(106, 39, 33), P(12, 39, 33)], [1, 1, 3, 3], 4)), "nf");

  const trays = LINES.map((l) => l.homes.map((x) => ({ x: spring(x), home: x, l, last: NaN })));
  const bench = (y) => { for (const x of [16, 98]) box(g, x, y + 1, x + 3, y + 5, 0, 10, 0.8, 0.5); box(g, 8, y, 110, y + 6, 10, 12, 1.8, 0.8); };
  // a tray carries a plate, a glass and a fork; it is built once and slid
  const lay = (t, k) => {
    const { y, z } = t.l, w = 8.6;
    t.g = mk("g", {}, g);
    t.s = box(t.g, t.home - w, y - 5.8, t.home + w, y + 5.8, z, z + 1.6, 2.6, 1);
    cyl(t.g, t.home - 2.4, y, 4.2, z + 1.6, z + 2.6, 1.2);
    if (k % 2) line(t.g, soft([[t.home - 3.4, y, z + 3.2], [t.home - 1.4, y, z + 3.2]], 1.5), "");
    cyl(t.g, t.home + 5.2, y - 2, 1.9, z + 1.6, z + 6.4, 0.6);
  };
  trays[0].forEach(lay);
  for (const i of [1, 2]) {
    const y = LINES[i].y;
    bench(y - 15);
    for (const x of [16, 96]) box(g, x, y - 5, x + 4, y + 5, 0, 18, 1, 0.6);
    box(g, 8, y - 7.4, 110, y + 7.4, 18, 20.5, 2.4, 1);
    trays[i].forEach(lay);
    bench(y + 9);
  }

  const all = trays.flat();
  const B = register(stage, (dt) => {
    let m = false;
    for (const t of all) {
      if (stepS(t.x, dt)) m = true;
      if (t.x.x === t.last) continue;
      t.last = t.x.x;
      const a = P(t.home, 0, 0), b = P(t.last, 0, 0);
      t.g.setAttribute("transform", `translate(${(b[0] - a[0]).toFixed(2)} ${(b[1] - a[1]).toFixed(2)})`);
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let row = FAV[0], act = FAV[1], n = 0;
    // the row is the one whose own plane puts the pointer nearest its line
    const off = (l) => Math.abs(unproj(C, p[0], p[1], l.z)[1] - l.y);
    if (p) LINES.forEach((l, i) => { if (off(l) < off(LINES[row])) row = i; });
    const reachX = (l) => clamp(unproj(C, p[0], p[1], l.z)[0], LO, HI);
    trays.forEach((ts, i) => {
      const px = p && reachX(LINES[row]);
      let c = 0;
      if (p) ts.forEach((t, k) => { if (Math.abs(t.home - px) < Math.abs(ts[c].home - px)) c = k; });
      if (p && i === row) act = c;
      ts.forEach((t, k) => {
        const to = p ? clamp(px + (k - c) * GAP, LO + k * GAP, HI - (ts.length - 1 - k) * GAP) : t.home;
        t.x.t = lerp(t.home, to, reach * (i === row ? 1 : 0.85));
        if (p && Math.abs(t.x.t - px) < GAP * 1.3) n++;
      });
    });
    trays.forEach((ts, i) => ts.forEach((t, k) => t.s.sil.classList.toggle("hi", i === row && k === act)));
    read.textContent = p ? n + (n === 1 ? " tray" : " trays") : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "canteenhall",
  means: "A cafeteria: trays slide along the serving counter and the long tables and queue up where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[150, 160], [260, 180], [190, 220], null],
  mount,
});
