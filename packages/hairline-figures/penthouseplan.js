/**
 * Penthouse floor plan: the open top of a tower, a lounge, kitchen and bed behind
 * a corner of glass, and a terrace that wraps round it with a plunge pool on the
 * corner. The glass is four runs of folding doors. The run nearest the pointer folds
 * back, the others less. At rest one run stands half folded, bright. The slider is
 * the stagger.
 *
 * The pattern: one of a few along a line (tweens, staggered by distance); the hit
 * is on the floor, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, r2, rings, ringAt, rrect, seg,
  unproj, spring, stepS, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

// Straight-edged masonry: boxes [x0, y0, x1, y1, f] joined into one shell. Lines between joined boxes
// are left out, convex verticals too. zb and zt give the foot and the top, as functions of (x, y, f).
function shell(P, list, b, zb, zt) {
  const [x0, y0, x1, y1, f] = b, e = 0.05;
  const at = (x, y) => list.reduce((m, o) => (o !== b && x > o[0] && x < o[2] && y > o[1] && y < o[3] ? Math.max(m, o[4]) : m), 0);
  const T = (x, y) => P(x, y, zt(x, y, f)), B = (x, y) => P(x, y, zb(x, y, f));
  const line = (Q, ax, ay, bx, by) => Array.from({ length: 5 }, (_, i) => Q(lerp(ax, bx, i / 4), lerp(ay, by, i / 4)));
  let sil = "", lo = "";
  const side = (ax, ay, bx, by, nx, ny, front) => {
    const alongX = ay === by, lo0 = alongX ? ax : ay, hi0 = alongX ? bx : by, cuts = [lo0, hi0];
    for (const o of list) for (const c of alongX ? [o[0], o[2]] : [o[1], o[3]]) if (c > lo0 && c < hi0) cuts.push(c);
    cuts.sort((p, q) => p - q);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const p = cuts[i], q = cuts[i + 1]; if (q - p < 0.01) continue;
      const n = at(alongX ? (p + q) / 2 : ax + nx * e, alongX ? ay + ny * e : (p + q) / 2);
      const s = alongX ? [p, ay, q, ay] : [ax, p, ax, q];
      if (n < f) sil += open(line(T, ...s));
      if (front && n === 0) sil += open(line(B, ...s));
    }
  };
  side(x0, y0, x1, y0, 0, -1, false); side(x0, y0, x0, y1, -1, 0, false);
  side(x0, y1, x1, y1, 0, 1, true); side(x1, y0, x1, y1, 1, 0, true);
  for (const [x, y, flush, c] of [[x0, y1, Math.max(at(x0 - e, y1 - e), at(x0 + e, y1 + e)), at(x0 - e, y1 + e)], [x1, y0, Math.max(at(x1 - e, y0 - e), at(x1 + e, y0 + e)), at(x1 + e, y0 - e)]]) {
    const m = Math.max(flush, c); if (m < f) sil += seg(m ? P(x, y, zt(x, y, m)) : B(x, y), T(x, y));
    else if (c >= f) lo += seg(B(x, y), T(x, y));
  }
  const face = (ax, ay, bx, by) => poly(line(B, ax, ay, bx, by).concat(line(T, bx, by, ax, ay)));
  const top = poly(line(T, x0, y0, x1, y0).concat(line(T, x1, y0, x1, y1), line(T, x1, y1, x0, y1), line(T, x0, y1, x0, y0)));
  return { skin: [face(x0, y1, x1, y1), face(x1, y1, x1, y0), top], sil, lo };
}
/** Paint order for footprints [x0, y0, x1, y1]: one goes before another that stands nearer on x or on y. */
function order(items) {
  const first = (a, b) => a[2] <= b[0] + 0.01 || a[3] <= b[1] + 0.01, left = items.slice(), out = [];
  while (left.length) {
    const i = left.findIndex((a) => left.every((o) => o === a || !first(o.b, a.b) || first(a.b, o.b)));
    out.push(left.splice(Math.max(i, 0), 1)[0]);
  }
  return out;
}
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
const W = 114, D = 110, X = 78, Y = 74, T = 2.6, HI = 17, GH = 15;
const WALLS = [[0, 0, X, T, 1], [0, T, T, Y, 1], [T, 40, 32, 42.4, 0.7]];
// the runs of doors, in order round the corner: along x on the near left, then along y on the near right
const RUNS = [{ x: 1, a: T, b: 38, rest: 4 }, { x: 1, a: 38, b: X - 3, rest: 8 }, { x: 0, a: 38, b: Y - 3, rest: 44 }, { x: 0, a: T, b: 38, rest: 6 }], FAV = 2, N = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, 1.84);
  fit(C, [[0, 0, HI], [0, D, -24], [W, 0, -24], [W, D, -24]], 200, 166);
  const { P, front, line, box, drum, bar, top, fy, fx } = kit(C), g = mk("g", {}, svg);
  let stag = value;
  // the storey below with its windows, the slab that oversails it
  box(g, 3, 3, W - 3, D - 3, -24, -3, 2);
  for (let i = 0; i < 6; i++) line(g, fy(D - 3, 8 + i * 17, -20, 20 + i * 17, -7) + seg(P(14 + i * 17, D - 3, -20), P(14 + i * 17, D - 3, -7)) + fx(W - 3, 7 + i * 16.6, -20, 18.6 + i * 16.6, -7) + seg(P(W - 3, 12.8 + i * 16.6, -20), P(W - 3, 12.8 + i * 16.6, -7)));
  box(g, 0, 0, W, D, -4, 0, 2.4);
  const items = WALLS.map((b) => ({ b, make: (p) => {
    const d = shell(P, WALLS, b, () => 0, (_x, _y, f) => HI * f);
    for (const k of d.skin) line(p, k, "fo");
    line(p, d.lo); line(p, d.sil, "nf sil");
  } }));
  const piece = (b, make) => items.push({ b, make });
  // inside: kitchen wall and island, the corner sofa round a low table, the bed behind its screen
  piece([6, 3, 34, 10], (p) => { box(p, 5, 3, 34, 10, 0, 8, 0.6); line(p, top(8, 8, 4.6, 15, 8.6) + top(8, 24, 4.6, 31, 8.6, 1.8)); });
  piece([10, 20, 32, 29], (p) => box(p, 10, 20, 32, 29, 0, 8, 1));
  for (const x of [16, 26]) piece([x - 2.3, 30, x + 2.3, 35], (p) => drum(p, x, 32.6, 2.3, 0, 5.5));
  piece([42, 8, 72, 17], (p) => { box(p, 42, 7, 72, 10, 0, 9.5, 1.2); box(p, 42, 10, 72, 18, 0, 5, 1.4); line(p, seg(P(52, 10.5, 5), P(52, 18, 5)) + seg(P(62, 10.5, 5), P(62, 18, 5))); });
  piece([42, 18.1, 51, 38], (p) => box(p, 42, 18.1, 51, 38, 0, 5, 1.4));
  piece([56, 23, 70, 37], (p) => drum(p, 63, 30, 6.5, 0, 4));
  piece([3, 46, 30, 68], (p) => { box(p, 3, 46, 5, 68, 0, 10, 0.6); box(p, 5, 46.6, 29, 67.4, 0, 5, 2); line(p, top(5, 7, 48, 12, 56) + top(5, 7, 58, 12, 66) + seg(P(16, 47, 5), P(16, 67, 5))); });
  piece([X - 3, Y - 3, X, Y], (p) => box(p, X - 3, Y - 3, X, Y, 0, HI, 0.5));
  // the terrace: the plunge pool on the corner, two loungers, a table with stools, planting
  piece([84, 80, 108, 104], (p) => {
    drum(p, 96, 92, 12.5, 0, 5, 56);
    line(p, poly(ringAt(P, circ(10.2, 56).map((q) => ({ ...q, u: q.u + 96, v: q.v + 92 })), 5)), "");
    for (const [x, y] of [[90, 90], [95, 95], [97, 87]]) line(p, open([0, 1, 2, 3, 4].map((i) => P(x + i * 1.5, y + (i % 2 ? 0.8 : -0.8), 4.4))));
    for (const y of [85, 89]) line(p, open([P(105, y, 3.6), P(105.4, y, 9), P(107.4, y, 10), P(109, y, 9), P(109, y, 0)]), "nf");
  });
  for (const y of [22, 42]) piece([91, y, 109, y + 10], (p) => {
    box(p, 97, y, 111, y + 10, 1.5, 3.6, 1.2); const b = [P(97, y + 1, 3.6), P(97, y + 9, 3.6), P(91, y + 9, 10), P(91, y + 1, 10)];
    line(p, poly(fillet(b, [1, 1, 2, 2], 3)), "sil");
  });
  piece([33, 86, 47, 100], (p) => {
    for (const [x, y] of [[30, 88], [43, 84]]) drum(p, x, y, 2.5, 0, 5);
    drum(p, 38, 93, 1.6, 0, 8); drum(p, 38, 93, 7, 8, 9.4);
    for (const [x, y] of [[33, 102], [47, 99]]) drum(p, x, y, 2.5, 0, 5);
  });
  const bush = (b, list) => piece(b, (p) => { box(p, ...b, 0, 5, 0.8); for (const [x, y, z, r] of list) bar(p, [x, y, z], [x, y, z + 1], r); });
  bush([4, 84, 12, 104], [[8, 88, 8.5, 3.6], [8, 94, 11, 4.2], [8, 100.5, 8.5, 3.6]]);
  bush([88, 4, 108, 11], [[92, 7.5, 8.5, 3.6], [98, 7.5, 11, 4.2], [104.5, 7.5, 8.5, 3.6]]);
  bush([58, 98, 78, 105], [[62, 101.5, 8, 3.2], [68, 101.5, 8.6, 3.6], [74, 101.5, 8, 3.2]]);

  const runs = RUNS.map((r) => ({ ...r, w: (r.b - r.a) / N, ang: tween(r.rest), last: NaN, leaves: [] }));
  for (const r of runs) piece(r.x ? [r.a, Y, r.b, Y + 8] : [X, r.a, X + 8, r.b], (p) => {
    for (let i = 0; i < N; i++) r.leaves.push({ sil: line(p, "", "sil"), in: line(p, "") });
  });
  for (const it of order(items)) it.make(g);
  // the glass balustrade on the two open edges
  for (const [a, b] of [[[2, D - 1.5], [W - 1.5, D - 1.5]], [[W - 1.5, 2], [W - 1.5, D - 1.5]]]) {
    line(g, seg(P(...a, 7), P(...b, 7)), "nf");
    let d = ""; for (let i = 0; i <= 6; i++) { const x = lerp(a[0], b[0], i / 6), y = lerp(a[1], b[1], i / 6); d += seg(P(x, y, 0), P(x, y, 7)); }
    line(g, d);
  }
  // an awning over each run, rolled into its box on the facade until the doors fold
  for (const r of runs) { r.aw = line(g, "", "sil"); r.st = line(g, ""); }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const r of runs) {
      const a = tval(r.ang, now);
      if (!tdone(r.ang, now)) m = true;
      if (a === r.last) continue;
      r.last = a;
      const c = r.w * Math.cos(a * Math.PI / 180), s = r.w * Math.sin(a * Math.PI / 180);
      r.leaves.forEach((l, i) => {
        const Q = (t, z) => { const u = r.a + (i + t) * c, o = (i % 2 ? 1 - t : t) * s; return r.x ? P(u, Y + o, z) : P(X + o, u, z); };
        l.sil.setAttribute("d", poly(fillet([Q(0, 0), Q(1, 0), Q(1, GH), Q(0, GH)], [0.7, 0.7, 0.7, 0.7], 2)));
        l.in.setAttribute("d", poly([Q(0.14, 1.4), Q(0.86, 1.4), Q(0.86, GH - 1.4), Q(0.14, GH - 1.4)]));
      });
      const e = 1.5 + 15 * a / 84, A = (t, o) => { const u = lerp(r.a + 1, r.b - 1, t), z = HI - 0.5 - o * 0.3; return r.x ? P(u, Y + o, z) : P(X + o, u, z); };
      r.aw.setAttribute("d", poly(fillet([A(0, 0), A(1, 0), A(1, e), A(0, e)], [0.6, 0.6, 0.6, 0.6], 2)));
      r.st.setAttribute("d", [0.25, 0.5, 0.75].map((t) => seg(A(t, 0.4), A(t, e - 0.4))).join(""));
    }
    return m;
  });
  bag.add(B.unregister);
  let act = -2;
  function set(a) {
    if (a === act) return;
    const now = performance.now(), from = a < 0 ? Math.max(act, 0) : a;
    act = a;
    runs.forEach((r, k) => {
      const n = Math.abs(k - from);
      tset(r.ang, a < 0 ? r.rest : [84, 34, 14, 6][n], now, n * stag);
      for (const l of [...r.leaves.map((q) => q.sil), r.aw]) l.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "84°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), far = runs.map((r) => { const m = (r.a + r.b) / 2; return r.x ? Math.hypot(x - m, y - Y) : Math.hypot(x - X, y - m); });
      set(x < -24 || y < -24 || x > W + 24 || y > D + 24 ? -1 : far.indexOf(Math.min(...far)));
    },
    leave: () => set(-1),
  }));
  bag.add(() => svg.replaceChildren());
  set(-1);
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "penthouseplan",
  means: "A penthouse plan with a terrace round its corner and a plunge pool: the glass doors nearest the pointer fold back under their awning.",
  rules: [1, 2, 4, 5],
  range: [0, 60, 120],
  tour: [[119, 153], [174, 177], [249, 179], null],
  mount,
});
