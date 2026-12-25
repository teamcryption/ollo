/**
 * Library floor plan: a round reading room, its tall windows in a curved back
 * wall, and bookcases that radiate from a reading circle with its table and lamp.
 * The bookcase under the pointer slides out along its ray, its neighbours less.
 * At rest the rows stand in a gentle wave, one pulled out and bright. The slider
 * is the reach.
 *
 * The pattern: a continuous field over a ring of rows, one spring each; the hit
 * is on the floor, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, r2, rings, ringAt, rrect, run, seg,
  unproj, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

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
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
/** The plan's builders: boxes, drums, joined walls, bars, marks on a top or a wall, and the far-to-near order. */
function kit(C) {
  const P = proj(C), front = facing(C), S = C.S, line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => {
    const s = solid(p), m = Math.min(x1 - x0, y1 - y0), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, m * 0.3));
    put(s, prism(P, front, a, m > 2 ? i : null, z0, z1));
    return s;
  };
  const drum = (p, x, y, r, z0, z1, n = 28) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r, n), r > 2 ? disc(x, y, r - 0.8, n) : null, z0, z1)); return s; };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 20).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const bar = (p, a, b, r, cls = "sil") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 4).map((q) => P(q.u, q.v, z)));
  const fy = (y, x0, z0, x1, z1, r = 0.6) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.6) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  return { P, front, line, disc, box, drum, bar, top, fy, fx };
}
const R = 96, RW = 90, HW = 26, R0 = 32, L = 30, BW = 3.6, BH = 17, OUT = 24, N = 12, GATE = 6, FAV = 2;
const ANG = (k) => (240 + k * 30) * Math.PI / 180;
const falloff = (u) => (u <= 0.25 ? 1 : u <= 1 ? (1 - (u - 0.25) / 0.75) ** 1.3 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, 1.5);
  fit(C, [[-R, -R, HW], [R, R, -5], [R, -R, -5], [-R, R, -5]], 200, 166);
  const { P, front, line, disc, box, drum, bar, top } = kit(C), g = mk("g", {}, svg);
  let reach = value;
  drum(g, 0, 0, R, -5, 0, 72);
  // the curved back wall, and its tall windows on the inner face
  const arc = (r, a0, a1, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; });
  const band = arc(RW + 3.5, 112, 338).concat(arc(RW, 338, 112));
  put(solid(g), extrude(P, fillet(band, band.map(() => 0.8), 3), 0, HW));
  let win = "";
  for (let a = 130; a <= 322; a += 24) {
    const ring = arc(RW - 0.1, a - 6, a + 6, 6), up = ring.map(([x, y]) => P(x, y, HW - 4)), dn = ring.map(([x, y]) => P(x, y, 5)).reverse();
    win += poly(up.concat(dn));
    const [mx, my] = arc(RW - 0.1, a, a, 1)[0]; win += seg(P(mx, my, 5), P(mx, my, HW - 4));
  }
  line(g, win);
  line(g, poly(ringAt(P, disc(0, 0, 24, 48), 0)));
  // the bookcases, far to near round the circle; the reading table in their middle
  const SH = rings(0, -BW, L, BW, 1, 0.7);
  const rows = [];
  for (let k = 0; k < N; k++) if (k !== GATE) {
    const a = ANG(k), d = Math.abs(((k - FAV + N / 2) % N + N) % N - N / 2);
    rows.push({ k, a, dep: Math.cos(a) + Math.sin(a), sp: spring(k === FAV ? 0.75 : 0.12 + 0.1 * Math.cos(k * 1.7), { eps: 0.002 }), last: NaN, rest: k === FAV ? 0.75 : 0.12 + 0.1 * Math.cos(k * 1.7), d });
  }
  const centre = { dep: 0, centre: true };
  for (const it of [...rows, centre].sort((p, q) => p.dep - q.dep)) {
    if (it.centre) {
      for (const [x, y] of [[-12, -3], [-3, -12]]) { box(g, x - 3, y - 3, x + 3, y + 3, 0, 5.5, 1.2); }
      drum(g, 0, 0, 3, 0, 1); drum(g, 0, 0, 1.2, 1, 9); drum(g, 0, 0, 9, 9, 10.6, 40);
      bar(g, [3, -2, 10.6], [3, -2, 18], 0.4);
      line(g, poly(hull(ringAt(P, disc(3, -2, 4.4, 20), 17).concat(ringAt(P, disc(3, -2, 1.6, 12), 21.5)))), "sil");
      for (const [x, y] of [[12, 3], [3, 12], [9, 9]]) { box(g, x - 3, y - 3, x + 3, y + 3, 0, 5.5, 1.2); }
      continue;
    }
    it.el = mk("g", {}, g); it.s = solid(it.el); it.books = line(it.el, "");
  }
  function draw(r) {
    const e = r.sp.x * OUT;
    if (Math.abs(e - r.last) < 0.01) return;
    r.last = e;
    const sh = (ring) => turn(ring.map((q) => ({ ...q, u: q.u + R0 + e })), r.a);
    put(r.s, prism(P, front, sh(SH[0]), sh(SH[1]), 0, BH));
    const c = Math.cos(r.a), s = Math.sin(r.a), side = -s + c > 0 ? 1 : -1, Q = (u, z) => P((u + R0 + e) * c - side * BW * s, (u + R0 + e) * s + side * BW * c, z);
    let d = "";
    for (const z of [5.5, 11]) d += seg(Q(1.5, z), Q(L - 1.5, z));
    for (let u = 3; u < L - 2; u += 3.3) d += seg(Q(u, 0.8), Q(u, 4.8)) + seg(Q(u + 1.2, 6.3), Q(u + 1.2, 10.3)) + seg(Q(u + 0.6, 11.8), Q(u + 0.6, 16));
    r.books.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { let m = false; for (const r of rows) { if (stepS(r.sp, dt)) m = true; draw(r); } return m; });
  bag.add(B.unregister);
  let over = null;
  function retarget() {
    let near = null, bd = Infinity;
    const ad = (r) => { const d = Math.abs(Math.atan2(over[1], over[0]) - r.a) % (Math.PI * 2); return Math.min(d, Math.PI * 2 - d); };
    if (over) for (const r of rows) { const d = ad(r); if (d < bd) { bd = d; near = r; } }
    for (const r of rows) {
      r.sp.t = !over ? r.rest : r === near ? 1 : falloff(ad(r) / (reach * Math.PI / 180));
      r.s.sil.classList.toggle("hi", over ? r === near : r.k === FAV);
    }
    read.textContent = near ? Math.round(OUT * 10) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 0), d = Math.hypot(q[0], q[1]); over = d > 18 && d < R + 16 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "libraryplan",
  means: "A round library plan with bookcases radiating from a reading circle: the row under the pointer slides out, its neighbours less.",
  rules: [1, 3, 5, 6],
  range: [40, 75, 120],
  tour: [[285, 158], [179, 233], [94, 169], null],
  mount,
});
