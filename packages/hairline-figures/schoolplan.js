/**
 * School floor plan: a school wing cut open, with a classroom, a library and a
 * science room on the far side of a corridor, and a second classroom and the sports
 * hall on the near side. The room under the pointer lifts out and the others rise a
 * little after it. At rest the hall stands proud, bright. The slider is the lift.
 * 
 * The pattern: a discrete choice, so a tween with a stagger; the hit is on the
 * floors at rest, which never move.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, r2, rings, ringAt, rrect, seg,
  unproj, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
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
const W = 146, D = 110, T = 2.5, HO = 24, HI = 11, BASE = -4, S = 1.74, FAV = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-3, -3, HO], [-3, -3, BASE - 5], [W + 3, -3, BASE - 5], [-3, D + 3, BASE - 5], [W + 3, D + 3, BASE - 5], [0, 0, HO + 6]], 200, 166);
  const { P, line, box, drum, rect, wall, bar, fy, fx, top } = kit(C, S), g = mk("g", {}, svg);
  box(g, -3, -3, W + 3, D + 3, BASE - 5, BASE, 3, 1.4);
  const zones = [];
  /** One zone on its own plate: a back wall hy high and a left wall hx high, with a door gap in the back one. */
  const zone = (x0, y0, x1, y1, hx, hy, rest, say, door) => {
    const drop = line(g, "", "nf dash"), z = { r: [x0, y0, x1, y1], rest, say, drop, g: mk("g", {}, g) };
    z.hi = [box(z.g, x0, y0, x1, y1, BASE, 0, 1.4, 1)];
    if (hx === hy && !door) z.hi.push(wall(z.g, [[x0, y0], [x1, y0], [x1, y0 + T], [x0 + T, y0 + T], [x0 + T, y1], [x0, y1]], hx));
    else {
      const cuts = door ? [[x0, door[0]], [door[1], x1]] : [[x0, x1]];
      if (hx <= hy) { for (const [a, b] of cuts) z.hi.push(rect(z.g, a, y0, b, y0 + T, hy)); z.hi.push(rect(z.g, x0, y0 + T, x0 + T, y1, hx)); }
      else { z.hi.push(rect(z.g, x0, y0, x0 + T, y1, hx)); cuts[0][0] += T; for (const [a, b] of cuts) z.hi.push(rect(z.g, a, y0, b, y0 + T, hy)); }
    }
    line(z.g, seg(P(x0 + T, y0 + T, 0), P(x0 + T, y0 + T, Math.min(hx, hy) - 0.6)));
    zones.push(z);
    return z;
  };
  // a pupil's desk facing the far wall (k = 1) or the left one, its chair behind it
  const desk = (p, x, y, side) => {
    const b = (x0, y0, x1, y1, z0, z1, r) => (side ? box(p, x + y0, y + x0, x + y1, y + x1, z0, z1, r) : box(p, x + x0, y + y0, x + x1, y + y1, z0, z1, r));
    b(1, 1, 2, 6, 0, 6, 0.3); b(9, 1, 10, 6, 0, 6, 0.3); b(0, 0, 11, 7, 6, 7.4, 0.8);
    b(3, 9, 8, 13, 0, 4.4, 0.8); b(3, 12.6, 8, 13.8, 4.4, 10, 0.5);
  };
  const board = (p, f, a, a0, a1) => { line(p, f(a, a0, 8, a1, 21)); line(p, f(a, a0 + 1.4, 9.4, a1 - 1.4, 19.6, 0.4)); };

  // the far side: a classroom, the library, the science room
  let z = zone(0, 0, 47, 45, HO, HO, 1, "room 1").g;
  board(z, fy, T, 10, 40);
  line(z, seg(P(15, T, 16.5), P(27, T, 16.5)) + seg(P(15, T, 13), P(34, T, 13)));
  line(z, fx(T, 12, 8, 24, 20) + fx(T, 28, 8, 40, 20));
  for (const y of [11, 28]) for (const x of [10, 28]) desk(z, x, y);
  z = zone(49, 0, 94, 45, HI, HO, 3, "room 2").g;
  for (const [a, b] of [[53, 72], [73, 92]]) {
    box(z, a, T, b, 9, 0, 20, 0.6);
    for (const h of [1.5, 7.8, 14]) {
      line(z, fy(9, a + 1.4, h, b - 1.4, h + 5, 0.3), "lo");
      for (let x = a + 3.5, i = 0; x < b - 4; x += 2.6, i++) if ((i + h) % 5 > 1) line(z, seg(P(x, 9, h), P(x, 9, h + 3.6 + (i % 2))));
    }
  }
  for (const [x, y] of [[63, 27], [73, 20]]) drum(z, x, y, 3, 0, 4.6);
  drum(z, 74, 29, 3, 0, 6); drum(z, 74, 29, 8, 6, 7.6);
  for (const [x, y] of [[85, 31], [75, 40]]) drum(z, x, y, 3, 0, 4.6);
  z = zone(96, 0, W, 45, HI, HO, 0, "room 3").g;
  for (const x of [102, 123]) line(z, fy(T, x, 9, x + 18, 21) + seg(P(x + 9, T, 9), P(x + 9, T, 21)));
  for (const y of [12, 29]) {
    box(z, 103, y, 140, y + 8, 0, 8, 0.8); box(z, 102, y - 1, 141, y + 9, 8, 9.4, 1);
    for (const x of [110, 132]) { // a flask
      line(z, poly(hull(ringAt(P, disc(x, y + 4, 2.9), 9.4).concat(ringAt(P, disc(x, y + 4, 1), 14), ringAt(P, disc(x, y + 4, 1), 17)))), "sil");
      line(z, open(ringAt(P, disc(x, y + 4, 2.2), 11).slice(0, 15)));
    }
  }
  // the corridor, which stays where it is
  box(g, 0, 47, W, 61, BASE, 0, 1.4, 1);
  line(g, seg(P(4, 54, 0), P(W - 4, 54, 0)), "nf dash");
  // the near side: a second classroom and the sports hall
  z = zone(0, 63, 55, D, HO, HI, 2, "room 4", [38, 48]).g;
  board(z, fx, T, 71, 101);
  line(z, seg(P(T, 76, 16.5), P(T, 88, 16.5)) + seg(P(T, 76, 13), P(T, 94, 13)));
  for (const x of [14, 34]) for (const y of [73, 91]) desk(z, x, y, 1);
  z = zone(57, 63, W, D, HI, HI, 9, "hall", [62, 72]).g;
  line(z, top(0, 64, 70, 141, 106, 0.6) + seg(P(102.5, 70, 0), P(102.5, 106, 0)) + poly(ringAt(P, disc(102.5, 88, 8), 0)));
  for (const k of [0, 1]) {
    const x = k ? 141 : 64, s = k ? -1 : 1;
    line(z, open(Array.from({ length: 17 }, (_, i) => { const a = (i / 16 - 0.5) * Math.PI; return P(x + s * 20 * Math.cos(a), 88 + 14 * Math.sin(a), 0); })));
    line(z, open([P(x, 83, 0), P(x + s * 11, 83, 0), P(x + s * 11, 93, 0), P(x, 93, 0)]));
    const hoop = () => line(z, poly(ringAt(P, disc(x + s * 5, 88, 3.2), 18)), "nf sil");
    bar(z, [x - s * 2, 88, 0], [x - s * 2, 88, 18], 0.8);
    if (k) hoop();
    line(z, fx(x, 81, 16, 95, 26), "sil");
    line(z, fx(x, 85.5, 17.5, 90.5, 22, 0.3));
    if (!k) hoop();
  }
  bar(z, [88, 98, 2.8], [88, 98, 2.8], 2.8);
  // life: every zone rides on its own tween, the delay growing with distance from the chosen one
  const O = P(0, 0, 0), mid = (z) => [(z.r[0] + z.r[2]) / 2, (z.r[1] + z.r[3]) / 2];
  zones.forEach((z) => { z.t = tween(z.rest); z.last = NaN; });
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const z of zones) {
      const h = tval(z.t, now);
      if (!tdone(z.t, now)) m = true;
      if (h === z.last) continue;
      z.last = h;
      z.g.setAttribute("transform", `translate(0 ${r2(P(0, 0, h)[1] - O[1])})`);
      const [x0, y0, x1, y1] = z.r;
      z.drop.setAttribute("d", h < 0.3 ? "" : [[x0 + 1, y1 - 1], [x1 - 1, y1 - 1], [x1 - 1, y0 + 1]].map(([x, y]) => seg(P(x, y, BASE), P(x, y, BASE + h))).join(""));
    }
    return m;
  });
  bag.add(B.unregister);

  let on = null, up = value;
  function pick(z) {
    on = z;
    const now = performance.now(), c = z && mid(z);
    for (const q of zones) {
      const m = mid(q), d = c ? Math.hypot(m[0] - c[0], m[1] - c[1]) : 0;
      tset(q.t, !z ? q.rest : q === z ? up : up * 0.34 * clamp(1 - d / 110, 0, 1), now, d * 1.6);
      for (const s of q.hi) s.sil.classList.toggle("hi", z ? q === z : q === zones[FAV]);
    }
    read.textContent = z ? z.say : "rest";
    B.wake();
  }
  // the hit is on the floors at rest, which the lift never moves
  const gap = (z, [x, y]) => Math.hypot(Math.max(z.r[0] - x, 0, x - z.r[2]), Math.max(z.r[1] - y, 0, y - z.r[3]));
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 3), z = zones.reduce((a, b) => (gap(b, q) < gap(a, q) ? b : a)); pick(gap(z, q) < 16 ? z : null); },
    leave: () => pick(null),
  }));
  bag.add(() => svg.replaceChildren());
  pick(null);
  return { set: (v) => { up = v; if (on) pick(on); }, destroy: bag.dispose };
}

hairline({
  name: "schoolplan",
  means: "An open-top school wing: the room under the pointer lifts out beside the corridor, and the others rise after it.",
  rules: [1, 2, 5, 8],
  range: [10, 18, 24],
  tour: [[233, 160], [202, 237], [178, 110], null],
  mount,
});
