/**
 * Boardroom: a two-walled room with a long oval table, a wide screen showing a
 * chart on one wall and tall windows in the other, and eight high-backed
 * chairs. The pointer is the speaker: every chair swivels on its own spring to
 * face it, and the one nearest is bright. At rest the chairs face the table,
 * each a little askew, the chair at the head bright. The slider is how quickly
 * the chairs follow.
 *
 * The pattern: a continuous aim, one spring an angle; the hit is on the
 * floor's plane against each chair's column, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 148, D = 104, H = 66, T = 4, CX = 76, CY = 55, RX = 43, RY = 14, SEAT = 12, FAV = 7;
// each chair: its place, the way it faces at rest, its skew in degrees
const CH = [[14 + 5, CY, 0, 14], [50, 27, 90, -16], [76, 25, 90, 8], [102, 27, 90, 20], [50, 83, 270, 18], [76, 85, 270, -10], [102, 83, 270, 12], [133, CY, 180, -20]];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const oval = (a, b, n = 72) => circ(1, n).map((q) => { const l = Math.hypot(q.nu / a, q.nv / b); return { u: CX + q.u * a, v: CY + q.v * b, nu: q.nu / a / l, nv: q.nv / b / l }; });
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.66);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const on = (s, r, z0, z1) => put(s, prism(P, front, r[0], r[1], z0, z1));
  const fy = (y, x0, z0, x1, z1, r = 1) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 1) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));

  // the slab, and the two back walls as one L
  on(solid(g), rings(-T, -T, W, D, 3, 1.4), -4, 0);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  // the screen on the long wall: a rising chart over a soundbar
  on(solid(g), rings(38, 0, 116, 2, 0.9, 0.5), 24, 60);
  const bars = [8, 13, 11, 18, 23].map((h, k) => fy(2, 48 + k * 12.5, 29, 55 + k * 12.5, 29 + h, 0.8)).join("");
  line(fy(2, 40.5, 26.5, 113.5, 57.5) + bars);
  // the windows in the short wall, floor to ceiling, with a low sill
  for (const y of [10, 41, 72]) {
    line(fx(0, y, 6, y + 25, 59), "");
  }

  const chairs = CH.map(([x, y, f, sk], k) => {
    const rest = (f + sk) * Math.PI / 180;
    return { k, x, y, rest, sp: spring(rest, { k: 100 * value, c: 18 * Math.sqrt(value) }), drawn: NaN, first: null };
  });
  const SEATR = rings(-6.5, -7, 7, 7, 3, 1), BACKR = rings(-9, -7, -6.2, 7, 1.3, 0.5);
  const build = (c) => {
    const grp = mk("g", {}, g);
    on(solid(grp), [disc(c.x, c.y, 6), disc(c.x, c.y, 5.1)], 0, 1.4);
    on(solid(grp), [disc(c.x, c.y, 1.2, 14), null], 1.4, SEAT);
    c.seat = solid(grp); c.back = solid(grp);
  };
  chairs.slice(0, 4).forEach(build);
  // the oval table on its two drums
  for (const x of [CX - 22, CX + 22]) on(solid(g), [disc(x, CY, 6.5), disc(x, CY, 5.6)], 0, 18);
  on(solid(g), [oval(RX, RY), oval(RX - 1.6, RY - 1.6)], 18, 21);
  line(poly(oval(RX - 15, 3.6).map((q) => P(q.u, q.v, 21))));
  chairs.slice(4).forEach(build);

  function draw(c) {
    const a = c.sp.x;
    if (Math.abs(a - c.drawn) < 1e-4) return;
    c.drawn = a;
    const T2 = (r) => r.map((q) => turn(q, a, c.x, c.y));
    on(c.seat, T2(SEATR), SEAT, SEAT + 3.4);
    on(c.back, T2(BACKR), SEAT + 1, SEAT + 25);
    const first = Math.cos(a) + Math.sin(a) > 0;
    if (first !== c.first) { c.first = first; if (first) c.seat.g.before(c.back.g); else c.seat.g.after(c.back.g); }
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const c of chairs) { if (stepS(c.sp, dt)) m = true; draw(c); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], SEAT), o = q && [clamp(q[0], 0, W), clamp(q[1], 0, D)];
    let near = chairs[FAV], bd = Infinity;
    for (const c of chairs) {
      const d = o ? Math.hypot(o[0] - c.x, o[1] - c.y) : 0;
      if (o && d < bd) { bd = d; near = c; }
      const to = !o ? c.rest : d < 3 ? c.sp.t : Math.atan2(o[1] - c.y, o[0] - c.x);
      c.sp.t += wrap(to - c.sp.t);
    }
    for (const c of chairs) for (const s of [c.back, c.seat]) s.sil.classList.toggle("hi", c === near);
    read.textContent = o ? Math.round(Math.abs(wrap(near.sp.t - near.rest)) * 180 / Math.PI) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { for (const c of chairs) { c.sp.k = 100 * v; c.sp.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "boardroomtable",
  means: "A boardroom with a long oval table: the high-backed chairs all swivel to face the pointer, the nearest one bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 223], [221, 263], [300, 200], null],
  mount,
});
