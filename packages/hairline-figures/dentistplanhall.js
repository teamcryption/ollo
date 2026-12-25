/**
 * Event venue plan: a hall with its ceiling off. A stage with its screen and
 * four rows of seats stand at the back, two break-out rooms with round tables
 * to the right, and a foyer with a curved bar in front. Two folding walls
 * part the hall from the rooms and from the foyer: the nearer the pointer
 * comes to one, the more its panels turn, slide and stack at the end, and the
 * rooms become one. At rest one wall stands part open, bright. The slider is
 * the reach.
 *
 * The pattern: a continuous pull from each wall's line (springs).
 */
const {
  Cam, clamp, circ, facing, fit, lerp, open, poly, prism, proj, rad, ringAt, rrect, spring, stepS,
  unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** A ring turned by a radians and moved to (x, y). */
const turn = (ring, x, y, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

/** The camera and its few builders: a turned box, a round, marks on a top. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const setBar = (s, x, y, a, u0, v0, u1, v1, z0, z1, r = 1, b = 0.7) => put(s, prism(P, front,
    turn(rrect(u0, v0, u1, v1, r, 4), x, y, a), turn(rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(r - b, 0.2), 4), x, y, a), z0, z1));
  const bar = (p, ...q) => { const s = solid(p); setBar(s, ...q); return s; };
  const box = (p, x0, y0, x1, y1, z0, z1, r, b) => bar(p, 0, 0, 0, x0, y0, x1, y1, z0, z1, r, b);
  const disc = (x, y, r, n = 40) => turn(circ(r, n), x, y, 0);
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const top = (z, ring) => poly(ringAt(P, ring, z));
  return { C, P, front, g, line, setBar, bar, box, disc, cyl, top };
}
const W = 150, D = 106, H = 8, PH = 23, XA = 92, YB = 64, REST = [0, 1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const { C, P, g, line, setBar, box, disc, cyl, top } = kit(svg, 1.74, [[-4, D, -4], [W, -4, -4], [W, D, -4], [-4, -4, H], [-4, D, H], [-4, 10, 38]], 168);
  box(g, -4, -4, W, D, -5, 0, 4, 1.4);
  box(g, -4, -4, W, -1, 0, H, 0.8, 0.6);
  box(g, -4, -1, -1, D, 0, H, 0.8, 0.6);

  // the stage with its step, the screen standing at its back, and a lectern
  box(g, 0, 6, 24, 58, 0, 5, 2, 1.1);
  box(g, 2, 13, 4.5, 51, 5, 36, 1, 0.8);
  line(g, poly([[16, 9], [48, 9], [48, 33], [16, 33]].map(([y, z]) => P(4.5, y, z))));
  box(g, 24, 24, 29, 40, 0, 2.5, 0.8, 0.7);
  box(g, 14, 45, 19, 52, 5, 15, 1, 0.8);
  // the seats: rows of four, each a seat and its back
  for (const x of [40, 54, 68, 80].slice(0, 3)) for (let k = 0; k < 4; k++) {
    const y = 8 + k * 12.5;
    box(g, x, y, x + 7, y + 9, 0, 4.5, 1.4, 0.8);
    box(g, x + 6, y, x + 8, y + 9, 0, 11, 0.8, 0.5);
  }

  const wall = (i, n, w) => {
    const grp = mk("g", {}, g);
    return { i, n, w, els: Array.from({ length: n }, () => solid(grp)), sp: spring(REST[i]), last: NaN };
  };
  const A = wall(0, 5, YB / 5);
  // the break-out rooms: a low wall between them, a round table and stools in each
  const room = (cx, cy) => {
    const st = [0, 1, 2, 3].map((k) => [cx + 14 * Math.cos(rad(k * 90)), cy + 12 * Math.sin(rad(k * 90))]);
    for (const s of [2, 3]) if (st[s][0] + st[s][1] < cx + cy) cyl(g, ...st[s], 3, 0, 5, 0.8);
    cyl(g, cx, cy, 8.5, 0, 8);
    for (const s of [0, 1]) cyl(g, ...st[s], 3, 0, 5, 0.8);
  };
  room(124, 15);
  box(g, XA + 10, 31, W, 34, 0, H, 0.8, 0.6);
  room(124, 49);
  const Bw = wall(1, 6, XA / 6);
  box(g, XA + 2, YB - 1.5, XA + 14, YB + 1.5, 0, H, 0.8, 0.6);
  box(g, W - 14, YB - 1.5, W, YB + 1.5, 0, H, 0.8, 0.6);

  // the foyer: a bar with a rounded end and its stools, then three tall tables
  box(g, 10, 82, 58, 94, 0, 11, 6, 1.2);
  line(g, top(11, rrect(15, 86, 53, 90, 2, 6)));
  for (const x of [18, 30, 42, 54]) cyl(g, x - 2, 100, 2.6, 0, 7, 0.7);
  for (const [x, y] of [[82, 88], [108, 84], [132, 92]]) { cyl(g, x, y, 4, 0, 1, 0.8); cyl(g, x, y, 1.2, 1, 11, 0.4); cyl(g, x, y, 6.5, 11, 12.6); }

  // a panel turns edge on as it slides back to the stack by the outer wall
  function draw(w) {
    const t = w.sp.x;
    if (t === w.last) return;
    w.last = t;
    w.els.forEach((el, k) => {
      const c = lerp((k + 0.5) * w.w, 2 + k * 3.2, t), a = rad(90 * clamp(t * 2.2, 0, 1)), h = w.w / 2 - 0.3;
      if (w.i) setBar(el, c, YB, a, -h, -0.9, h, 0.9, 0, PH, 0.5, 0.4);
      else setBar(el, XA, c, Math.PI / 2 - a, -h, -0.9, h, 0.9, 0, PH, 0.5, 0.4);
    });
  }
  const walls = [A, Bw];
  const B = register(stage, (dt) => { let mv = false; for (const w of walls) { if (stepS(w.sp, dt)) mv = true; draw(w); } return mv; });
  bag.add(B.unregister);

  function aim(pt) {
    const q = pt && unproj(C, pt[0], pt[1], 0), on = q && q[0] > -14 && q[0] < W + 14 && q[1] > -14 && q[1] < D + 14;
    const dist = on ? [Math.hypot(q[0] - XA, Math.max(q[1] - YB, 0)), Math.hypot(q[1] - YB, Math.max(q[0] - XA, 0))] : [1, 0];
    const n = dist[0] < dist[1] ? 0 : 1;
    walls.forEach((w) => {
      w.sp.t = on ? clamp(1.15 - dist[w.i] / reach, 0, 1) : REST[w.i];
      w.els.forEach((el, k) => el.sil.classList.toggle("hi", w.i === n && k === w.n - 1));
    });
    read.textContent = on ? Math.round(walls[n].sp.t * (n ? 18 : 13)) + " m" : "rest";
    B.wake();
  }
  walls.forEach(draw);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "dentistplanhall",
  means: "An event hall with its ceiling off: the folding walls nearest the pointer stack away, and the rooms become one.",
  rules: [1, 3, 5, 6],
  range: [40, 70, 110],
  tour: [[249, 188], [150, 215], [100, 190], null],
  mount,
});
