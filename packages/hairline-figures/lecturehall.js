/**
 * Lecture hall: four curved tiers of seats rising in a quarter circle round a
 * lectern, with a wide screen hung across the corner behind it. The pointer
 * folds the seat backs up from lying on their cushions, the nearest first and
 * its neighbours less. At rest one block is up, one seat of it bright. The
 * slider is how far the folding spreads.
 *
 * The pattern: a falloff over a field (terrain), one spring per seat; the pick
 * is by each seat's cushion, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.56, W = 131, H = 68, T = 4, R0 = 52, STEP = 19, RISE = 5, ROWS = [2, 3, 4, 5], FAV = 25;
const UP = -6, DOWN = 84, BACK = 13;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, W, -4], [W, -T, -4], [W * 0.71, W * 0.71, -4], [-T, -T, H], [-T, W, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let reach = value;
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const soft = (pts, r) => poly(hull(pts.flatMap((a) => { const c = P(...a); return circ(r * S, 14).map((q) => [c[0] + q.u, c[1] + q.v]); })));
  const on = (r, deg, z) => P(r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180), z);
  const bend = (r, z, a = 0, b = 90) => Array.from({ length: 49 }, (_, i) => on(r, lerp(a, b, i / 48), z));
  const fy = (x0, z0, x1, z1, r) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, 0, q.v)));
  const fx = (y0, z0, y1, z1, r) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(0, q.u, q.v)));

  // the floor, a quarter round, and the two walls behind it
  const foot = (z) => [P(-T, -T, z), P(W, -T, z), ...bend(W, z), P(-T, W, z)];
  put(solid(g), { sil: poly(hull(foot(-4).concat(foot(0)))), crease: open(bend(W - 1.2, 0, 2, 88)) });
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, W, 0), P(-T, W, 0), P(-T, W, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, W - b, H), P(b - T, W - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  // tall acoustic panels down both walls
  for (const u of [56, 74, 92, 110]) { line(g, fy(u, 34, u + 13, 60, 1.4), ""); line(g, fx(u, 34, u + 13, 60, 1.4), ""); }

  // the screen across the corner, with a picture on it, and the lectern
  const at = (t, z, d = 0) => [lerp(45, 3, t) + d, lerp(3, 45, t) + d, z];
  line(g, soft([at(0, 24), at(1, 24), at(0, 60), at(1, 60)], 1.6), "sil");
  line(g, poly([[0, 25], [1, 25], [1, 59], [0, 59]].map(([t, z]) => P(...at(t, z, 0.8)))));
  line(g, open(Array.from({ length: 25 }, (_, k) => { const a = k * Math.PI / 12; return P(...at(0.72 + 0.17 * Math.cos(a), 42 + 10 * Math.sin(a), 0.8)); })), "nf");
  line(g, open([at(0.72, 52, 0.8), at(0.72, 42, 0.8), at(0.57, 46.5, 0.8)].map((q) => P(...q))), "nf");
  for (const [z, w] of [[50, 0.36], [44, 0.26], [38, 0.33], [32, 0.2]]) line(g, seg(P(...at(0.46, z, 0.8)), P(...at(0.46 - w, z, 0.8))));
  box(20, 30, 32, 40, 0, 1.6, 2);
  box(22, 32, 30, 38, 1.6, 15, 1.6);
  line(g, soft([[18.5, 31, 19], [18.5, 39, 19], [31.5, 31, 15.6], [31.5, 39, 15.6]].map(([x, y, z]) => [x, y, z]), 0.9), "sil");

  // the tiers, from the lectern outward, each with its seats
  const seats = [];
  ROWS.forEach((n, k) => {
    const r = R0 + k * STEP, z = RISE * (k + 1), far = R0 + 4 * STEP;
    line(g, poly(bend(r, z).concat(bend(far, z).reverse())), "sil");
    line(g, open(bend(r + 1.4, z, 1, 89)));
    for (const a of [-1, 1]) line(g, seg(on(r + 1.4, 45 + a * 230 / r, z), on(r + STEP, 45 + a * 230 / r, z)));
    if (k === 3) line(g, poly(bend(far, z).concat(bend(far, 0).reverse())), "sil");
    const a0 = 45 + 330 / r, wide = (86 - a0) / n;
    for (let j = 0; j < 2 * n; j++) {
      const deg = j < n ? a0 + (j + 0.5) * wide : 90 - a0 - (j - n + 0.5) * wide, t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
      const rs = r + 9, w = (rs * wide * Math.PI / 180) / 2 - 2.3;
      // u along the row, d outward, h up, from the cushion's middle
      const q = (u, d, h) => [(rs + d) * c - u * s, (rs + d) * s + u * c, z + h];
      const grp = mk("g", {}, g);
      line(grp, soft([q(0, 1, 0.6), q(0, 1, 5)], 1.3), "sil");
      line(grp, soft([q(-w, -5, 6), q(w, -5, 6), q(-w, 4, 6), q(w, 4, 6)], 1.5), "sil");
      seats.push({ q, w, mid: P(...q(0, 0, 8)), back: line(grp, "", "sil"), pad: line(grp, ""), last: NaN });
    }
  });
  for (const s of seats) {
    const d = Math.hypot(s.mid[0] - seats[FAV].mid[0], s.mid[1] - seats[FAV].mid[1]);
    s.rest = lerp(DOWN, UP, clamp(1.15 - d / 75, 0, 1));
    s.a = spring(s.rest);
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const o of seats) {
      if (stepS(o.a, dt)) m = true;
      if (o.a.x === o.last) continue;
      const a = (o.last = o.a.x) * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), { q, w } = o;
      const f = (u, v, out = 0) => q(u, 5.4 - v * s + out * c, 8.4 + v * c + out * s);
      o.back.setAttribute("d", soft([f(-w, 1), f(w, 1), f(-w, BACK - 1.5), f(w, BACK - 1.5)], 1.5));
      o.pad.setAttribute("d", poly(rrect(-w + 0.5, 1.6, w - 0.5, BACK - 2.1, 1.2, 4).map((e) => P(...f(e.u, e.v, 1.2)))));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let act = FAV, n = 0;
    const far = (s) => Math.hypot(p[0] - s.mid[0], (p[1] - s.mid[1]) * 1.2);
    if (p) seats.forEach((s, k) => { if (far(s) < far(seats[act])) act = k; });
    const near = p && Math.min(far(seats[act]), 40);
    seats.forEach((s, k) => {
      const w = p ? clamp(1.15 - Math.max(0, far(s) - near) / (105 * reach), 0, 1) : 0;
      s.a.t = p ? lerp(DOWN, UP, w) : s.rest;
      if (w > 0.5) n++;
      s.back.classList.toggle("hi", k === act);
    });
    read.textContent = p ? n + (n === 1 ? " seat" : " seats") : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "lecturehall",
  means: "A lecture hall: curved tiers of seats face the lectern and screen, and the seat backs fold up near the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.7],
  tour: [[270, 190], [200, 230], [130, 190], null],
  mount,
});
