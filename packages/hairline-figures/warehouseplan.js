/**
 * Warehouse floor plan: an open-top warehouse with three dock doors on one wall, a
 * roller conveyor to each, two racks of crates and a small office. The dock door
 * nearest the pointer rolls up and its load rides in, and the others follow by
 * distance. At rest one door is open, bright. The slider is how high a door rolls.
 * 
 * The pattern: a falloff along a row, one spring per door; the hit is on the floor,
 * which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, r2, rings, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;


const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** A solid on any footprint, concave or not: its outline, and the near top edge as the one crease. */
const extrude = (P, pts, z0, z1) => {
  let a = 0, b = 0;
  const sx = pts.map((p) => p[0] - p[1]), n = pts.length;
  sx.forEach((v, i) => { if (v > sx[a]) a = i; if (v < sx[b]) b = i; });
  const walk = (i, j) => { const o = [pts[i]]; while (i !== j) { i = (i + 1) % n; o.push(pts[i]); } return o; };
  const depth = (w) => Math.max(...w.map((p) => p[0] + p[1]));
  let near = walk(a, b), far = walk(b, a);
  if (depth(far) > depth(near)) [near, far] = [far.reverse(), near.reverse()];
  const at = (w, z) => w.map((p) => P(p[0], p[1], z));
  return { sil: poly(at(near, z0).concat(at(far, z1))), crease: open(at(near, z1)) };
};
/** The plan's builders: boxes, drums, low walls, round bars, balls, and marks on a wall or a top. */
function kit(C, S) {
  const P = proj(C), front = facing(C), line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => {
    const s = solid(p), m = Math.min(x1 - x0, y1 - y0), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, m * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const drum = (p, x, y, r, z0, z1, b = 0.8) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), r > 2 ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const wall = (p, pts, z1, z0 = 0) => { const s = solid(p); put(s, extrude(P, fillet(pts, pts.map(() => 0.6), 3), z0, z1)); return s; };
  const rect = (p, x0, y0, x1, y1, z1) => wall(p, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z1);
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const bar = (p, a, b, r, cls = "sil") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 5).map((q) => P(q.u, q.v, z)));
  return { P, front, line, box, drum, wall, rect, bar, fy, fx, top };
}
const W = 146, D = 112, T = 3, H = 36, DH = 30, S = 1.72, FAV = 1, DOORS = [6, 41, 76], DW = 28, REST = [0.1, 0.86, 0.25], FAR = 47, NEAR = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, S);
  fit(C, [[0, 0, H], [0, D, -5], [0, D, H], [W, 0, -5], [W, D, -5]], 200, 166);
  const { P, line, box, drum, rect, wall, bar, fy, fx } = kit(C, S), g = mk("g", {}, svg);
  box(g, 0, 0, W, D, -5, 0, 2.5, 1.4);
  wall(g, [[0, 0], [W, 0], [W, T], [T, T], [T, D], [0, D]], H);
  line(g, seg(P(T, T, 0), P(T, T, H - 0.6)));
  // the long wall's high windows
  for (let x = 14; x < 130; x += 22) line(g, fy(T, x, 23, x + 17, 32) + seg(P(x + 8.5, T, 23), P(x + 8.5, T, 32)));

  // the dock: each doorway shows its trailer, then the shutter, its bottom bar and the two buffers
  const doors = DOORS.map((y, k) => {
    const grp = mk("g", {}, g), y1 = y + DW, d = 9, z0 = 0.816 * d;
    line(grp, fx(T, y, 0, y1, DH, 0.3), "");
    line(grp, open([P(T, y + d, DH), P(T, y + d, z0), P(T, y1, z0)]) + seg(P(T, y, 0), P(T, y + d, z0)));
    box(grp, T - 7, y + 2, T - 1, y + 11, 0, 10, 0.5); box(grp, T - 7, y + 12, T - 1, y + 22, 0, k % 2 ? 17 : 9, 0.5);
    box(grp, T - 7, y + 3, T - 1, y + 10, 10, 18, 0.5);
    const sh = line(grp, "", ""), slats = line(grp, ""), foot = line(grp, "", "sil");
    const frame = line(grp, open([P(T, y, 0), P(T, y, DH), P(T, y1, DH), P(T, y1, 0)]), "nf sil");
    box(grp, T, y - 0.6, T + 2.4, y1 + 0.6, DH, DH + 4, 1);
    for (const v of [y - 2.2, y1 + 0.4]) box(grp, T, v, T + 1.8, v + 1.8, 0, 7, 0.4);
    return { y, y1, sh, slats, foot, hi: [frame, foot], s: spring(REST[k] * DH, { eps: 0.01 }), last: NaN };
  });
  // a roller conveyor to each door, and the load that rides it there as the door opens
  doors.forEach((q, k) => {
    const c = q.y + DW / 2;
    for (const x of [14, 37, 60]) for (const v of [-7, 6]) box(g, x, c + v, x + 1.4, c + v + 1.4, 0, 4, 0.3);
    box(g, 8, c - 8, 65, c + 8, 4, 6, 0.8);
    line(g, Array.from({ length: 17 }, (_, i) => seg(P(12 + i * 3.1, c - 6.6, 6), P(11 + i * 3.1, c + 6.6, 6))).join(""));
    const l = q.load = mk("g", {}, g);
    box(l, 0, c - 8, 17, c + 8, 6, 8, 0.5);
    if (k === 1) { box(l, 1, c - 7, 16, c + 7, 8, 18, 0.8); box(l, 3, c - 5, 14, c + 5, 18, 25, 0.8); }
    else { box(l, 1, c - 7.4, 16, c - 0.2, 8, k ? 17 : 22, 0.8); box(l, 1, c + 0.2, 16, c + 7.4, 8, k ? 22 : 15, 0.8); }
  });

  // the racks: two decks of crates between uprights
  const rack = (y, x1, seed) => {
    const x0 = 68, n = Math.round((x1 - x0) / 22), w = (x1 - x0) / n, d = 11;
    for (let i = 0; i <= n; i++) box(g, x0 + i * w - 0.8, y, x0 + i * w + 0.8, y + 1.4, 0, 25, 0.3);
    for (const z of [1, 13]) {
      box(g, x0 - 1, y, x1 + 1, y + d, z, z + 1.6, 0.6);
      for (let i = 0; i < n; i++) for (const j of [0, 1]) {
        const k = (seed + i * 5 + j * 3 + z) % 7, a = x0 + i * w + 1.8 + j * (w / 2 - 0.9);
        if (k !== 2) box(g, a, y + 1.5, a + w / 2 - 2.8, y + d - 1, z + 1.6, z + 1.6 + [8.4, 6, 0, 7.4, 8.4, 5, 7][k], 0.7);
      }
    }
    for (let i = 0; i <= n; i++) box(g, x0 + i * w - 0.8, y + d - 1, x0 + i * w + 0.8, y + d + 0.4, 0, 25, 0.3);
  };
  rack(10, 138, 1); rack(40, 138, 4);
  // pallets waiting on the dock floor, outside the office
  const pallet = (x, y, h) => { box(g, x, y, x + 13, y + 13, 0, 2, 0.4); box(g, x + 1, y + 1, x + 12, y + 12, 2, 2 + h, 0.8); line(g, seg(P(x + 6.5, y + 12, 2.4), P(x + 6.5, y + 12, 1.6 + h)) + seg(P(x + 12, y + 6.5, 2.4), P(x + 12, y + 6.5, 1.6 + h))); };
  pallet(74, 70, 9); pallet(74, 90, 5);
  // the office in the near corner: glazed partitions, a desk, a screen and a chair
  rect(g, 102, 67, W, 69, 17);
  line(g, fy(69, 122, 6, 142, 15) + seg(P(132, 69, 6), P(132, 69, 15)));
  rect(g, 102, 69, 104, D - 2, 17);
  line(g, fx(104, 72, 6, 90, 15));
  box(g, 114, 76, 138, 86, 8, 9.6, 1); box(g, 114, 76, 122, 86, 0, 8, 0.6); bar(g, [137, 85, 0.6], [137, 85, 8], 0.6);
  box(g, 124, 78, 135, 79.4, 10.6, 18, 0.5);
  drum(g, 128, 94, 4, 0, 5.5); box(g, 124, 97, 132, 98.6, 5.5, 12, 0.6);
  // the low near walls
  rect(g, 0, D - 2, W, D, 4);
  rect(g, W - 2, T, W, D - 2, 4);

  let on = null, up = value;
  const B = register(stage, (dt) => {
    let m = false;
    for (const q of doors) {
      if (stepS(q.s, dt)) m = true;
      const z = q.s.x;
      if (z === q.last) continue;
      q.last = z;
      q.sh.setAttribute("d", fx(T, q.y, z, q.y1, DH, 0.2));
      let s = "";
      for (let k = DH - 3; k > z + 2.6; k -= 2.6) s += seg(P(T, q.y, k), P(T, q.y1, k));
      q.slats.setAttribute("d", s);
      const p = P(FAR + (NEAR - FAR) * z / 27, 0, 0), o = P(0, 0, 0);
      q.load.setAttribute("transform", `translate(${r2(p[0] - o[0])} ${r2(p[1] - o[1])})`);
      q.foot.setAttribute("d", fx(T, q.y, z, q.y1, z + 2, 0.5));
    }
    return m;
  });
  bag.add(B.unregister);

  const mid = (q) => (q.y + q.y1) / 2;
  function retarget() {
    const near = on && doors.reduce((a, b) => (Math.abs(mid(b) - on[1]) < Math.abs(mid(a) - on[1]) ? b : a));
    doors.forEach((q, k) => {
      q.s.t = !on ? REST[k] * DH : q === near ? up : up * 0.4 * clamp(1 - (Math.abs(mid(q) - mid(near)) - 20) / 60, 0, 1);
      for (const e of q.hi) e.classList.toggle("hi", on ? q === near : k === FAV);
    });
    read.textContent = on ? Math.round(near.s.t * 14) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    // over the dock wall the pointer is read on that wall, elsewhere on the floor
    move: (p) => {
      let q = unproj(C, p[0], p[1], 0);
      if (q[0] < T) { const y = T - (p[0] - P(0, 0, 0)[0]) / (C.S * Math.SQRT1_2); q = [T, y]; }
      on = q[0] < W + 12 && q[1] > -10 && q[1] < D + 12 ? q : null;
      retarget();
    },
    leave: () => { on = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { up = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "warehouseplan",
  means: "An open-top warehouse with racks and an office: the dock door nearest the pointer rolls up and its load rides in.",
  rules: [1, 3, 5, 8],
  range: [14, 26, 28],
  tour: [[162, 108], [67, 155], [112, 135], null],
  mount,
});
