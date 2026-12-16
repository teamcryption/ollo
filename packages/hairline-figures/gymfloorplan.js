/**
 * Gym floor plan: an open-top gym in four zones, each on its own plate: lockers,
 * a mirrored studio, a row of treadmills and the free weights. The zone under the
 * pointer lifts, and the others rise a little after it, by distance. At rest the
 * weights stand proud and bright. The slider is how far a zone lifts.
 * 
 * The pattern: a discrete choice, so a tween with a stagger; the hit is on the
 * floors at rest, which never move.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, r2, rings, rrect, seg, unproj,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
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
const W = 136, D = 100, T = 2.5, HO = 24, HI = 11, BASE = -4, S = 1.84, FAV = 3;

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
  // a disc on an axle: a weight plate, its near face drawn
  const plate = (p, along, x, y, z, r, w) => {
    const ring = (k) => circ(r, 28).map((q) => (along === "y" ? P(x + q.u, y + k, z + q.v) : P(x + k, y + q.u, z + q.v)));
    const s = solid(p);
    put(s, { sil: poly(hull(ring(0).concat(ring(w)))), crease: poly(ring(w)) });
  };

  // the changing room: lockers down two walls and a bench
  let z = zone(0, 0, 45, 45, HO, HO, 1, "126 m²").g;
  box(z, T, T, 43, 10, 0, 18, 0.8);
  for (let x = 10; x < 40; x += 6.6) line(z, seg(P(x, 10, 0.6), P(x, 10, 17.4)));
  for (let x = 13; x < 43; x += 6.6) line(z, seg(P(x - 1, 10, 14.5), P(x + 1.6, 10, 14.5)));
  box(z, T, 10, 10, 43, 0, 18, 0.8);
  for (let y = 16.6; y < 42; y += 6.6) line(z, seg(P(10, y, 0.6), P(10, y, 17.4)) + seg(P(10, y - 4.6, 14.5), P(10, y - 2, 14.5)));
  for (const x of [22, 38]) box(z, x - 1, 26, x + 1, 31, 0, 5, 0.5);
  box(z, 18, 25, 42, 32, 5, 7, 1);
  // the studio: a mirrored wall with a barre, mats and two balls
  z = zone(47, 0, W, 45, HI, HO, 0, "250 m²").g;
  for (const x of [52, 79, 106]) line(z, fy(T, x, 4, x + 25, 21)) && line(z, seg(P(x + 5, T, 9), P(x + 13, T, 18)) + seg(P(x + 10, T, 8), P(x + 18, T, 17)));
  bar(z, [54, 5, 11], [129, 5, 11], 0.6);
  for (const x of [58, 72, 86, 100]) box(z, x, 15, x + 9.5, 39, 0, 1, 1.4, 1);
  for (const [x, y, r] of [[122, 15, 5.5], [125, 31, 5.5]]) bar(z, [x, y, r], [x, y, r], r) && line(z, open(circ(r, 28).slice(0, 15).map((q) => P(x + q.u, y + Math.abs(q.v) * 0.9, r + 0.2))));
  // the cardio row: four treadmills at the window
  z = zone(0, 47, 55, D, HO, HI, 2, "182 m²").g;
  for (const y of [54, 77]) line(z, fx(T, y, 8, y + 19, 20) + seg(P(T, y + 9.5, 8), P(T, y + 9.5, 20)));
  for (const y of [51.5, 63.5, 75.5, 87.5]) {
    box(z, 12, y, 44, y + 9.5, 0, 3, 1.4);
    line(z, top(3, 18, y + 1.6, 42.6, y + 7.9, 0.6));
    bar(z, [15, y + 1, 3], [15, y + 1, 15], 0.7);
    bar(z, [15, y + 1, 12], [26, y + 1, 12], 0.7);
    box(z, 13, y, 16, y + 9.5, 14, 19.5, 0.9);
    bar(z, [15, y + 8.5, 3], [15, y + 8.5, 14], 0.7);
    bar(z, [15, y + 8.5, 12], [26, y + 8.5, 12], 0.7);
  }
  // free weights: a dumbbell rack, a squat rack and a lifting platform
  z = zone(57, 47, W, D, HI, HI, 8, "262 m²").g;
  for (const [a, b, h] of [[51, 55, 8.5], [55, 59, 4]]) {
    box(z, 92, a, 130, b, 0, h, 0.6);
    for (let x = 95; x < 128; x += 7) { plate(z, "y", x + 1.5, a - 0.4, h + 1.8, 1.8, 1.4); plate(z, "y", x + 1.5, a + 2.8, h + 1.8, 1.8, 1.4); }
  }
  for (const [x, y] of [[66, 58], [79, 58], [66, 86], [79, 86]]) { bar(z, [x, y, 0.8], [x, y, 21], 1); if (x > 70) bar(z, [66, y, 21], [79, y, 21], 1); }
  bar(z, [66, 58, 21], [66, 86, 21], 1);
  bar(z, [79, 58, 21], [79, 86, 21], 1);
  plate(z, "y", 82, 51.5, 14, 6.5, 2.2);
  bar(z, [82, 53, 14], [82, 91, 14], 0.6);
  plate(z, "y", 82, 89, 14, 6.5, 2.4);
  box(z, 98, 66, 130, 95, 0, 1.2, 1.2, 1);
  plate(z, "x", 101, 81, 8.2, 7, 2.4);
  bar(z, [103, 81, 8.2], [125, 81, 8.2], 0.7);
  plate(z, "x", 123, 81, 8.2, 7, 2.6);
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
  name: "gymfloorplan",
  means: "An open-top gym plan: the zone under the pointer lifts off the floor, and its neighbours rise a little after it.",
  rules: [1, 2, 5, 8],
  range: [10, 18, 24],
  tour: [[177, 130], [261, 179], [130, 170], null],
  mount,
});
