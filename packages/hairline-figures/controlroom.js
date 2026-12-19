/**
 * Control room: a wall of video screens, a curved console with a row of small
 * monitors, two operators' chairs, and a pair of equipment racks on the side
 * wall. The screens near the pointer slide out of the wall and light up, the
 * nearest bright, and both chairs turn to look. At rest the wall is uneven,
 * with one screen already out. The slider is how far the screens come.
 *
 * The pattern: a falloff over a field on a wall (terrain), one spring per
 * screen; the pick is by each screen's resting centre, which never moves.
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
const COLS = 4, ROWS = 3, TW = 23, TH = 17, X0 = 20, Z0 = 27, FAV = 7;
const CX = 66, CY = 98, SEATS = [[47, 84, -1.25], [85, 84, -2.1]];
// what each screen shows, as strokes in a unit square
const arc = (r) => Array.from({ length: 25 }, (_, i) => [0.5 + r * Math.cos(i * Math.PI / 12), 0.5 + r * 1.35 * Math.sin(i * Math.PI / 12)]);
const SHOWS = [
  [[[0, 0.3], [0.2, 0.55], [0.35, 0.4], [0.55, 0.8], [0.75, 0.6], [1, 0.95]]],
  [0.5, 0.8, 0.35, 0.95, 0.6].map((h, i) => [[0.1 + i * 0.2, 0.05], [0.1 + i * 0.2, h]]),
  [arc(0.34), [[0.5, 0.04], [0.5, 0.96]], [[0.16, 0.5], [0.84, 0.5]]],
  [[[0, 0.5], [0.25, 0.5], [0.35, 0.9], [0.5, 0.1], [0.62, 0.5], [1, 0.5]]],
  [[[0, 0.2], [0.3, 0.7], [0.6, 0.45], [1, 0.9]], [[0, 0.6], [0.4, 0.2], [1, 0.4]]],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, box, cyl, soft, fy, fx } = kit(svg, 1.66, 122, 110, 84);
  let reach = value;

  // two racks of equipment on the side wall
  for (const y of [30, 56]) {
    box(g, 0, y, 13, y + 23, 0, 58, 1.4);
    for (let k = 0; k < 5; k++) line(g, fx(13, y + 3, 6 + k * 10, y + 20, 12.5 + k * 10, 1));
  }
  // the video wall, painted left to right and bottom to top
  line(g, fy(0, X0 - 3, Z0 - 3, X0 + COLS * (TW + 1) + 2, Z0 + ROWS * (TH + 1) + 2, 1.6), "");
  const tiles = [];
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
    const x = X0 + c * (TW + 1), z = Z0 + r * (TH + 1), k = tiles.length;
    const rest = k === FAV ? 9 : 2.2 + 3.4 * Math.exp(-((c - 2) ** 2 + (r - 1) ** 2) / 1.6);
    const s = solid(g), show = line(s.g, "");
    tiles.push({ x, z, s, show, rest, at: P(x + TW / 2, rest, z + TH / 2), d: spring(rest), pic: SHOWS[(c * 2 + r) % 5], last: NaN });
  }
  // the console: a bent desk, its near face and ends, then its top
  const bend = (r, z, a = 200, b = 340) => Array.from({ length: 33 }, (_, i) => { const t = lerp(a, b, i / 32) * Math.PI / 180; return P(CX + r * Math.cos(t), CY + r * Math.sin(t), z); });
  line(g, poly(bend(54, 19, 312).concat(bend(54, 0, 312).reverse())), "sil");
  line(g, poly(bend(39, 18).concat(bend(39, 0).reverse())), "sil");
  for (const a of [200, 340]) line(g, poly([...bend(39, 0, a, a).slice(0, 1), ...bend(54, 0, a, a).slice(0, 1), ...bend(54, 18, a, a).slice(0, 1), ...bend(39, 18, a, a).slice(0, 1)]), "sil");
  for (const a of [235, 270, 305]) line(g, seg(bend(39, 2, a, a)[0], bend(39, 16, a, a)[0]));
  line(g, poly(fillet(bend(55, 20, 199, 341).concat(bend(37, 20, 199, 341).reverse()), Array(66).fill(0.6), 2)), "sil");
  line(g, open(bend(38.6, 20, 201, 339)));
  for (const a of [212, 235, 258, 282, 305, 328]) {
    const t = a * Math.PI / 180, x = CX + 49 * Math.cos(t), y = CY + 49 * Math.sin(t), u = -Math.sin(t) * 6.6, v = Math.cos(t) * 6.6;
    line(g, soft([[x, y, 20], [x, y, 24]], 0.9), "sil");
    line(g, soft([[x - u, y - v, 25], [x + u, y + v, 25], [x - u, y - v, 34], [x + u, y + v, 34]], 1.1), "sil");
    line(g, poly([[-1, 25.6], [1, 25.6], [1, 33.4], [-1, 33.4]].map(([k, z]) => P(x + u * k, y + v * k, z))));
  }
  // the chairs
  const chairs = SEATS.map(([x, y, rest]) => {
    const grp = mk("g", {}, g);
    cyl(grp, x, y, 7.5, 0, 1.6);
    cyl(grp, x, y, 1.4, 1.6, 12, 0);
    const seat = cyl(grp, x, y, 8.4, 12, 15.5, 1.2);
    return { x, y, rest, seat, back: line(grp, "", "sil"), a: spring(rest), last: NaN };
  });

  const B = register(stage, (dt) => {
    let m = false;
    for (const t of tiles) {
      if (stepS(t.d, dt)) m = true;
      const d = t.d.x;
      if (d === t.last) continue;
      t.last = d;
      const pts = (y) => rrect(t.x, t.z, t.x + TW, t.z + TH, 1.2, 4).map((q) => P(q.u, y, q.v));
      put(t.s, { sil: poly(hull(pts(0).concat(pts(d)))), crease: fy(d, t.x + 1.2, t.z + 1.2, t.x + TW - 1.2, t.z + TH - 1.2, 1) });
      t.show.setAttribute("d", t.pic.map((s) => open(s.map(([u, v]) => P(t.x + 4 + u * (TW - 8), d, t.z + 4 + v * (TH - 8))))).join(""));
    }
    for (const s of chairs) {
      if (stepS(s.a, dt)) m = true;
      if (s.a.x === s.last) continue;
      const a = (s.last = s.a.x), c = Math.cos(a), n = Math.sin(a), bx = s.x - 8 * c, by = s.y - 8 * n;
      s.back.setAttribute("d", soft([-5.4, 5.4].flatMap((w) => [[bx - n * w, by + c * w, 19], [bx - 1.5 * c - n * w, by - 1.5 * n + c * w, 32]]), 1.8));
      if (c + n < 0) s.seat.g.after(s.back); else s.seat.g.before(s.back);
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let act = FAV, lit = 0;
    const far = (t) => Math.hypot(p[0] - t.at[0], p[1] - t.at[1]);
    if (p) tiles.forEach((t, k) => { if (far(t) < far(tiles[act])) act = k; });
    const near = p && far(tiles[act]);
    tiles.forEach((t, k) => {
      const w = p ? clamp(1.12 - Math.max(0, far(t) - Math.min(near, 30)) / 95, 0, 1) : 0;
      t.d.t = p ? 1.5 + 17 * reach * w : t.rest;
      const on = p ? w > 0.66 : k === FAV;
      lit += on;
      t.show.setAttribute("class", on ? "nf" : "nf lo");
      t.s.sil.classList.toggle("hi", k === act);
    });
    for (const s of chairs) s.a.t = p ? Math.atan2(-s.y, tiles[act].x + TW / 2 - s.x) * 1.5 + Math.PI / 4 : s.rest;
    read.textContent = p ? lit + (lit > 1 ? " screens" : " screen") : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "controlroom",
  means: "A control room: the screens of the video wall slide out and light up near the pointer, and the operators' chairs turn to look.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.9, 1.1],
  tour: [[200, 90], [250, 110], [290, 140], null],
  mount,
});
