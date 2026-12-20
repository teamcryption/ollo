/**
 * Hotel room plan: one open-top hotel room with a double bed between its night
 * tables, a desk and chair under a window, an armchair, and a balcony beyond a
 * low glazed wall. The bathroom is a pod in the back corner, closed by six
 * panels. The pointer parts them at the pod's corner, three along each wall,
 * and raises the pod out of the room: the nearer, the wider and the higher.
 * At rest a hand's width open, bright. The slider is how high the pod may go.
 *
 * The pattern: one continuous value on one object (a spring); the hit is on
 * the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, seg, spring, stepS,
  tdone, tset, tval, tween, unproj, disposer, mk, pointer, put, register, solid,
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
// Paint order for boxes {b: [x0, y0, x1, y1]}: a box goes before one that stands nearer on x or on y.
function order(items) {
  const first = (a, b) => a[2] <= b[0] + 0.01 || a[3] <= b[1] + 0.01;
  const left = items.slice(), out = [];
  while (left.length) {
    const i = left.findIndex((a) => left.every((o) => o === a || !first(o.b, a.b) || first(a.b, o.b)));
    out.push(left.splice(Math.max(i, 0), 1)[0]);
  }
  return out;
}
// One open-top area: its walls [x0, y0, x1, y1, share of the height, window], then its furniture, far to near.
function kit(P, front, S) {
  const line = (to, d, cls = "nf lo") => mk("path", { d, class: cls }, to);
  const disc = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const blob = (pts, r) => poly(hull(pts.flatMap((q) => { const c = P(...q); return circ(r * S, 12).map((e) => [c[0] + e.u, c[1] + e.v]); })));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1) => { const s = solid(p), [m, n] = rings(x0, y0, x1, y1, r, 0.8); put(s, prism(P, front, m, Math.min(x1 - x0, y1 - y0) > 2.2 ? n : null, z0, z1)); return s; };
  const drum = (p, x, y, r, z0, z1) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), r > 2 ? disc(x, y, r - 0.8) : null, z0, z1)); return s; };
  function area(to, walls, Z, HI, fill) {
    const items = [], sils = [];
    for (const w of walls) items.push({ b: w, make: (p) => {
      const d = shell(P, walls, w, () => Z, (_x, _y, f) => Z + HI * f), mx = (w[0] + w[2]) / 2, my = (w[1] + w[3]) / 2, up = Z + HI * 0.95;
      for (const k of d.skin) line(p, k, "fo");
      line(p, d.lo); sils.push(line(p, d.sil, "nf sil"));
      if (w[5]) line(p, (w[2] - w[0] > w[3] - w[1] ? seg(P(w[0], my, up), P(w[2], my, up)) : seg(P(mx, w[1], up), P(mx, w[3], up))) + seg(P(mx, my, Z + HI * w[4]), P(mx, my, up)));
    } });
    const item = (b, make) => items.push({ b, make }); // a piece is a stack of boxes [x0, y0, x1, y1, z0, z1, r]; a round one a stack of drums [r, z0, z1]
    const piece = (parts, more) => item([Math.min(...parts.map((q) => q[0])), Math.min(...parts.map((q) => q[1])), Math.max(...parts.map((q) => q[2])), Math.max(...parts.map((q) => q[3]))], (p) => {
      for (const [x0, y0, x1, y1, z0, z1, r] of parts) box(p, x0, y0, x1, y1, Z + z0, Z + z1, r);
      if (more) more(p);
    });
    const round = (x, y, parts, more) => item([x - parts[0][0], y - parts[0][0], x + parts[0][0], y + parts[0][0]], (p) => {
      for (const [r, z0, z1] of parts) drum(p, x, y, r, Z + z0, Z + z1);
      if (more) more(p);
    });
    const flat = (x0, y0, x1, y1, r, z) => poly(ringAt(P, rrect(x0, y0, x1, y1, r, 4), Z + z));
    fill({ item, piece, round, flat, at: (x, y, z) => P(x, y, Z + z) });
    for (const it of order(items)) it.make(to); return sils;
  }
  return { line, disc, blob, box, drum, area };
}

const W = 106, D = 82, T = 2.6, HI = 18, PX = 46, PY = 40, OUT = 130, FL = 2.4;
// the pod keeps its own piece of the back walls, so it can leave the room whole
const POD = [[0, 0, PX, T, 1], [0, T, T, PY, 1]];
const WALLS = [[PX, 0, W, T, 1], [0, PY, T, 48, 1], [0, 48, T, 74, 0.45, 1], [0, 74, T, D, 1], [T, D - T, 20, D, 0.22], [34, D - T, W, D, 0.22], [W - T, T, W, 22, 0.9], [W - T, 22, W, 34, 0.22], [W - T, 60, W, D - T, 0.22]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.86);
  fit(C, [[0, 0, HI + 36], [OUT + 3, -3, 0], [-3, D + 3, 0], [OUT + 3, D + 3, -4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), { line, blob, box, area } = kit(P, front, C.S);
  box(g, -3, -3, OUT + 3, D + 3, -4, 0, 3);

  const panes = [];
  // one side of the pod: three panels on their own tracks, which stack away from the corner
  const side = (p, y, to) => {
    const w = (to - T) / 3, at = y ? PX : PY;
    for (let i = 0; i < 3; i++) {
      const el = mk("g", {}, p), s = T + w * i, o = at - 3.6 + i * 1.2;
      const sil = (y ? box(el, o, s, o + 1.2, s + w, FL, HI, 0.4) : box(el, s, o, s + w, o + 1.2, FL, HI, 0.4)).sil;
      const Q = (t, z) => (y ? P(o + 1.2, t, z) : P(t, o + 1.2, z));
      line(el, poly([Q(s + 2, 4.4), Q(s + w - 2, 4.4), Q(s + w - 2, HI - 2.4), Q(s + 2, HI - 2.4)]));
      panes.push({ el, sil, y, k: i * w * 0.96 });
    }
  };
  line(g, poly(ringAt(P, rrect(1, 1, PX - 1, PY - 1, 1, 3), 0)));
  const pod = mk("g", {}, g);
  box(pod, 0, 0, PX, PY, 0, FL, 0.6);
  area(pod, POD, FL, HI - FL, ({ item, piece, flat, at }) => {
    // in the pod: a bath along the back wall, a basin, a toilet and the shower's riser
    piece([[3.4, 3.4, 13, 30, 0, 6, 3]], (p) => line(p, flat(5, 5, 11.4, 28.4, 3, 6), "") );
    piece([[17, 3.4, 34, 11, 0, 8]], (p) => { line(p, flat(20, 4.8, 31, 9.8, 2.4, 8), ""); line(p, poly([at(18, 2.7, 10), at(33, 2.7, 10), at(33, 2.7, 17), at(18, 2.7, 17)])); });
    piece([[19, 21, 28, 24, 0, 9, 1], [20, 24, 27, 33, 0, 5, 3]], (p) => line(p, flat(21.4, 25.4, 25.6, 31.6, 2, 5)));
    item([T, 33, PX, PY], (p) => side(p, 0, PX - 3.6));
    item([PX - 3.6, T, PX, PY - 3.6], (p) => side(p, 1, PY - 3.6));
  });
  area(g, WALLS, 0, HI, ({ item, piece, round, flat, at }) => {
    // the bed against the back wall, a lamp on each night table
    piece([[58, 3, 90, 5.4, 0, 12, 1], [59, 5.4, 89, 42, 0, 6, 2.4]], (p) => line(p, flat(61, 7, 73, 14, 1.8, 6) + flat(75, 7, 87, 14, 1.8, 6) + open([at(59.6, 20, 6), at(89, 20, 6), at(89, 20, 1)]) + open([at(59.6, 30, 6), at(89, 30, 6), at(89, 30, 1)])));
    for (const x of [53, 95]) round(x, 8, [[3.6, 0, 5], [0.7, 5, 8]], (p) => line(p, poly(hull([...ringAt(P, rings(x - 3, 5, x + 3, 11, 3, 1)[0], 8), ...ringAt(P, rings(x - 1.8, 6.2, x + 1.8, 9.8, 1.8, 1)[0], 12.4)])), "sil"));
    // desk and chair under the window, armchair and round table, a case by the door
    piece([[3.4, 50, 13, 74, 6.4, 8], [4, 66, 12.4, 73.4, 0, 6.4]], (p) => line(p, flat(5, 55, 11, 62, 0.6, 8)));
    piece([[17, 57, 25, 65, 3.4, 5.4, 2], [24, 57, 26, 65, 5.4, 12, 0.8]]);
    piece([[58, 56, 62, 72, 0, 10, 1.6], [62, 56, 73, 72, 0, 5, 2], [58, 56, 73, 59, 0, 7.4, 1.4], [58, 69, 73, 72, 0, 7.4, 1.4]]);
    round(84, 64, [[5, 0, 5]]);
    // the balcony: two chairs, a table and a railing
    for (const y of [24, 62]) piece([[112, y, 121, y + 9, 2.6, 4.6, 2], [112, y < 40 ? y - 1 : y + 8, 121, y < 40 ? y + 1 : y + 10, 4.6, 11, 0.8]]);
    round(116.5, 47, [[1.4, 0, 6]], (p) => line(p, poly(ringAt(P, rings(111.5, 42, 121.5, 52, 5, 1)[0], 6)), "sil"));
    const rail = (a, b, n) => (p) => {
      let d = "";
      for (let i = 0; i <= n; i++) { const x = lerp(a[0], b[0], i / n), y = lerp(a[1], b[1], i / n); d += seg(P(x, y, 0), P(x, y, 10)); }
      line(p, d, "nf lo");
      line(p, seg(P(...a, 10), P(...b, 10)), "nf sil");
    };
    item([W, 0, OUT, 1], rail([W, 1], [OUT, 1], 5));
    item([W, D - 1, OUT, D], rail([W, D - 1], [OUT, D - 1], 5));
    item([OUT - 0.5, 1, OUT, D - 1], rail([OUT, 1], [OUT, D - 1], 16));
  });

  const part = spring(0.3);
  let last = NaN, at = null;
  const B = register(stage, (dt) => {
    const m = stepS(part, dt);
    if (part.x !== last) {
      last = part.x;
      const o = P(0, 0, 0);
      pod.setAttribute("transform", `translate(0 ${(P(0, 0, max * Math.max(0, (last - 0.3) / 0.7))[1] - o[1]).toFixed(2)})`);
      for (const q of panes) { const e = q.y ? P(0, -last * q.k, 0) : P(-last * q.k, 0, 0); q.el.setAttribute("transform", `translate(${(e[0] - o[0]).toFixed(2)} ${(e[1] - o[1]).toFixed(2)})`); }
    }
    return m;
  });
  bag.add(B.unregister);
  function move(p) {
    at = p;
    const q = p && unproj(C, p[0], p[1], 0), on = q && q[0] > -18 && q[1] > -18 && q[0] < OUT + 12 && q[1] < D + 18;
    // full inside the pod, closing to a crack at the balcony
    part.t = on ? lerp(1, 0.05, clamp((Math.hypot(Math.max(0, q[0] - PX), Math.max(0, q[1] - PY)) - 6) / 70, 0, 1)) : 0.3;
    for (const s of panes) s.sil.classList.toggle("hi", on ? true : s.k > 20);
    read.textContent = on ? `${Math.round(part.t * 20) * 10} cm` : "rest";
    B.wake();
  }
  move(null);
  bag.add(pointer(stage, { move, leave: () => move(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; last = NaN; move(at); }, destroy: bag.dispose };
}

hairline({
  name: "hotelroomplan",
  means: "A hotel room from above its walls: near the bathroom pod the pointer lifts it out and parts its panels at the corner.",
  rules: [1, 3, 5, 8],
  range: [22, 30, 36],
  tour: [[260, 240], [188, 224], [168, 167], null],
  mount,
});
