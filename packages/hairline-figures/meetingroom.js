/**
 * Meeting room: a glass wall with its door, a big screen with a call on it,
 * and a long table with four chairs a side and one at the head. The pointer
 * walks round the table: the chairs near it pull out, the closest farthest.
 * At rest one chair has been left out, bright. The slider is how wide the
 * pull spreads.
 *
 * The pattern: a falloff by distance (terrain), one spring per chair; the hit
 * is on the floor's plane against each chair's tucked place.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room's camera and its few builders: boxes, rounds, loaves, marks on a wall or a top. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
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
  // a round ended solid between two world points: a loaf, a towel, a stone
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (p, a, b, r, cls = "sil") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // openings through the two walls, their far edges d behind the face
  const holeY = (p, y, x0, z0, x1, z1, d) => {
    line(p, fy(y, x0, z0, x1, z1), "");
    line(p, open([P(x0 + d, y, z1), P(x0 + d, y, z0 + 0.816 * d), P(x1, y, z0 + 0.816 * d)]));
  };
  const holeX = (p, x, y0, z0, y1, z1, d) => {
    line(p, fx(x, y0, z0, y1, z1), "");
    line(p, open([P(x, y0 + d, z1), P(x, y0 + d, z0 + 0.816 * d), P(x, y1, z0 + 0.816 * d)]));
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  // the world x under a screen point, on the plane y = y
  const wallX = (p, y) => (p[0] - C.ox) / C.S / Math.SQRT1_2 + y;
  return { C, P, front, g, line, box, cyl, pill, fy, fx, top, holeY, holeX, wallX };
}
const PULL = 17, FAV = 5, TX = [32, 112], TY = [38, 62];
// a chair: its tucked place and the way it pulls out
const SEATS = [];
for (const x of [43, 62, 81, 100]) SEATS.push([x, 35, 0, -1]);
for (const x of [43, 62, 81, 100]) SEATS.push([x, 65, 0, 1]);
SEATS.push([115, 50, 1, 0]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const { C, P, front, g, line, box, cyl, fy, fx, top, holeY } = kit(svg, 1.68, 140, 98, 72);

  // the glass wall: panes between mullions, a door in the second bay
  for (const [x, w] of [[8, 34], [46, 26], [76, 28], [108, 28]]) {
    const z = x === 46 ? 1 : 5;
    line(g, fy(0, x, z, x + w, 66), "");
    line(g, fy(0, x + 2, z + 2, x + w - 2, 64));
    line(g, seg(P(x + w * 0.3, 0, 46), P(x + w * 0.62, 0, 60)) + seg(P(x + w * 0.5, 0, 46), P(x + w * 0.74, 0, 56.5)));
  }
  line(g, seg(P(50, 1.5, 24), P(50, 1.5, 38)), "nf sil");
  // the screen: four people on a call, over a low cabinet
  box(g, 0, 22, 2, 80, 26, 66, 0.9, 0.5);
  for (const [y, z] of [[24.5, 47], [52, 47], [24.5, 28.5], [52, 28.5]]) {
    line(g, fx(2, y, z, y + 25.5, z + 16.5, 1.4));
    const m = y + 12.75, arc = [];
    for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; arc.push(P(2, m + 6.4 * Math.cos(a), z + 1 + 4.6 * Math.sin(a))); }
    line(g, poly(circ(3, 20).map((q) => P(2, m + q.u, z + 9.6 + q.v))) + open(arc));
  }
  box(g, 0, 28, 9, 74, 0, 13, 1.4);
  line(g, seg(P(9, 51, 2), P(9, 51, 11)));

  const chairs = SEATS.map(([x, y, dx, dy], k) => {
    const grp = mk("g", {}, g), c = { k, x, y, dx, dy, grp, h: spring(0), last: NaN };
    c.foot = solid(grp); c.post = solid(grp);
    if (dy < 0) { c.back = solid(grp); c.seat = solid(grp); } else { c.seat = solid(grp); c.back = solid(grp); }
    return c;
  });
  // the table over the far chairs, under the near ones
  const table = mk("g", {}, g);
  box(table, 42, 44, 46, 56, 0, 19, 1.4);
  box(table, 98, 44, 102, 56, 0, 19, 1.4);
  box(table, TX[0], TY[0], TX[1], TY[1], 19, 21.6, 9, 1.2);
  for (const x of [43, 62, 81, 100]) line(table, top(21.6, x - 4, 54, x + 4, 60, 0.6) + top(21.6, x - 4, 40, x + 4, 46, 0.6));
  cyl(table, 71.5, 50, 4.2, 21.6, 23, 1);
  chairs.slice(4).forEach((c) => g.append(c.grp));

  function draw(c, e) {
    const x = c.x + c.dx * (e + 5), y = c.y + c.dy * (e + 5), bx = x + c.dx * 7, by = y + c.dy * 7;
    const w = c.dx ? 1.3 : 7, d = c.dx ? 7 : 1.3, on = (s, r, z0, z1) => put(s, prism(P, front, r[0], r[1], z0, z1));
    on(c.foot, [disc(x, y, 5.4), disc(x, y, 4.6)], 0, 1.2);
    on(c.post, [disc(x, y, 1.1), null], 1.2, 11);
    on(c.seat, rings(x - 7, y - 7, x + 7, y + 7, 3, 1), 11, 13.6);
    on(c.back, rings(bx - w, by - d, bx + w, by + d, 1.2, 0.5), 13.6, 30);
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const c of chairs) { if (stepS(c.h, dt)) m = true; if (c.h.x !== c.last) draw(c, clamp(c.last = c.h.x, -1, PULL + 1)); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], 8), o = q && [clamp(q[0], 34, 124), clamp(q[1], 20, 80)];
    let near = -1, bd = Infinity, n = 0;
    for (const c of chairs) {
      const d = o ? Math.hypot(o[0] - c.x - c.dx * 8, o[1] - c.y - c.dy * 8) : 0;
      if (o && d < bd) { bd = d; near = c.k; }
      c.h.t = o ? PULL * clamp(1.3 - d / (52 * wide), 0, 1) : c.k === FAV ? 11 : 0;
      if (c.h.t > PULL / 3) n++;
    }
    for (const c of chairs) for (const s of [c.back, c.seat]) s.sil.classList.toggle("hi", c.k === (o ? near : FAV));
    read.textContent = o ? n + (n === 1 ? " seat" : " seats") : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; }, destroy: bag.dispose };
}

hairline({
  name: "meetingroom",
  means: "A glass-walled meeting room with a call on the screen: the chairs round the long table pull out near the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[120, 170], [190, 210], [260, 220], null],
  mount,
});
