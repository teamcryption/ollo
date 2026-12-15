/**
 * Duplex floor plan: two open floor plates of one home, joined by a stair.
 * Below, a kitchen and a sitting room; above, a bedroom and a bathroom on an
 * L-shaped plate that leaves the stairwell open. The higher the pointer, the
 * higher the upper floor lifts off, until the lower rooms lie open. At rest
 * it hovers just clear of the walls and the stair is bright. The slider is
 * how high it may go.
 *
 * The pattern: one continuous value (a lift); a spring, because the pointer
 * moves it all the time, and the height is read on the screen, never on the
 * plate.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, open, poly, prism, proj, ringAt, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 96, D = 70, T = 2.6, H1 = 19, PL = 3, H2 = 13, REST = 7, MAX = 66;
const SX = 72, SY = 26, STEPS = 9;
const LOWER = [[0, 0, W, T, 1], [0, T, T, 20, 1], [0, 20, T, 46, 0.4], [0, 46, T, D, 1], [T, D - T, SX - 8, D, 0.16], [W - T, T, W, SY - 4, 0.16], [50, T, 50 + T, 20, 0.5]];
const PLATE = [[0, 0, W, SY, 1], [0, SY, SX, D, 1]];
const UPPER = [[0, 0, W, T, 1], [0, T, T, 18, 1], [0, 18, T, 42, 0.4], [0, 42, T, D, 1], [T, D - T, SX, D, 0.3], [SX - T, SY + 14, SX, D - T, 0.3], [W - T, T, W, SY, 0.3], [56, T, 56 + T, SY - T, 0.3], [56, SY - T, 62, SY, 0.3], [76, SY - T, W - T, SY, 0.3]];

// Straight-edged masonry: boxes [x0, y0, x1, y1, f] joined into one shell. Lines between joined boxes
// are left out, convex verticals too. zb and zt give the foot and the top, as functions of (x, y, f).
function shell(P, list, b, zb, zt) {
  const [x0, y0, x1, y1, f] = b, e = 0.05;
  const at = (x, y) => list.reduce((m, o) => (o !== b && x > o[0] && x < o[2] && y > o[1] && y < o[3] ? Math.max(m, o[4]) : m), 0);
  const T = (x, y) => P(x, y, zt(x, y, f)), B = (x, y) => P(x, y, zb(x, y, f));
  const line = (Q, ax, ay, bx, by) => Array.from({ length: 5 }, (_, i) => Q(lerp(ax, bx, i / 4), lerp(ay, by, i / 4)));
  let sil = "", lo = "";
  const side = (ax, ay, bx, by, nx, ny, front) => {
    const alongX = ay === by, lo0 = alongX ? ax : ay, hi0 = alongX ? bx : by;
    const cuts = [lo0, hi0];
    for (const o of list) for (const c of alongX ? [o[0], o[2]] : [o[1], o[3]]) if (c > lo0 && c < hi0) cuts.push(c);
    cuts.sort((p, q) => p - q);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const p = cuts[i], q = cuts[i + 1];
      if (q - p < 0.01) continue;
      const n = at(alongX ? (p + q) / 2 : ax + nx * e, alongX ? ay + ny * e : (p + q) / 2);
      const s = alongX ? [p, ay, q, ay] : [ax, p, ax, q];
      if (n < f) sil += open(line(T, ...s));
      if (front && n === 0) sil += open(line(B, ...s));
    }
  };
  side(x0, y0, x1, y0, 0, -1, false);
  side(x0, y0, x0, y1, -1, 0, false);
  side(x0, y1, x1, y1, 0, 1, true);
  side(x1, y0, x1, y1, 1, 0, true);
  for (const [x, y, flush, c] of [[x0, y1, Math.max(at(x0 - e, y1 - e), at(x0 + e, y1 + e)), at(x0 - e, y1 + e)], [x1, y0, Math.max(at(x1 - e, y0 - e), at(x1 + e, y0 + e)), at(x1 + e, y0 - e)]]) {
    const m = Math.max(flush, c);
    if (m < f) sil += seg(m ? P(x, y, zt(x, y, m)) : B(x, y), T(x, y));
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
    let i = left.findIndex((a) => left.every((o) => o === a || !first(o.b, a.b) || first(a.b, o.b)));
    if (i < 0) i = 0;
    out.push(left.splice(i, 1)[0]);
  }
  return out;
}
function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-3, -3, H1 + PL + H2 + MAX], [W + 3, -3, 0], [-3, D + 3, 0], [W + 3, D + 3, -4]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-3, -3, W + 3, D + 3, 3, 1.4);
  put(solid(g), prism(P, front, sr, si, -4, 0));

  const shift = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const flat = (x0, y0, x1, y1, r, z) => poly(ringAt(P, rrect(x0, y0, x1, y1, r, 5), z));
  const disc = (x, y, r, z) => poly(ringAt(P, shift(circ(r, 16), x, y), z));
  function floor(parent, z, h, walls, fill) {
    const items = [], sils = [];
    for (const w of walls) items.push({ b: w, make: (p) => {
      const d = shell(P, walls, w, () => z, (_x, _y, f) => z + h * f);
      for (const k of d.skin) mk("path", { class: "fo", d: k }, p);
      mk("path", { class: "nf lo", d: d.lo }, p);
      sils.push(mk("path", { class: "nf sil", d: d.sil }, p));
      if (w[4] === 0.4) mk("path", { class: "nf lo", d: seg(P(T / 2, w[1], z + h * 0.96), P(T / 2, w[3], z + h * 0.96)) + seg(P(T / 2, (w[1] + w[3]) / 2, z + h * 0.4), P(T / 2, (w[1] + w[3]) / 2, z + h * 0.96)) }, p);
    } });
    fill((ring, inner, b, z0, z1, more) => items.push({ b, make: (p) => {
      const s = solid(p);
      put(s, prism(P, front, ring, inner, z0, z1));
      if (more) mk("path", { class: "nf lo", d: more }, s.g);
      return s;
    } }), items);
    for (const it of order(items)) it.make(parent);
    return sils;
  }
  const tools = (add, z) => ({
    box: (x0, y0, x1, y1, h, r, more) => add(...rings(x0, y0, x1, y1, r, 0.8), [x0, y0, x1, y1], z, z + h, more),
    drum: (x, y, r, h, more) => add(shift(circ(r, 20), x, y), shift(circ(r - 0.8, 20), x, y), [x - r, y - r, x + r, y + r], z, z + h, more),
  });

  // the stair: each tread a block standing on the slab, the top one level with the upper plate at rest
  const stairs = [];
  floor(g, 0, H1, LOWER, (add, items) => {
    const { box, drum } = tools(add, 0);
    box(4, 4, 14, 14, 15, 1.2, seg(P(4.6, 14, 9), P(13.4, 14, 9)));
    box(14.6, 4, 46, 13, 7.5, 1, flat(18, 5.6, 28, 11.4, 1.4, 7.5) + disc(36, 8.5, 2.1, 7.5) + disc(42, 8.5, 2.1, 7.5) + seg(P(30, 13, 0.6), P(30, 13, 6.6)));
    box(57, 5, 90, 11, 9, 1.2);
    box(57, 11.2, 90, 19, 4.6, 1.4, seg(P(73.5, 11.6, 4.6), P(73.5, 19, 4.6)));
    box(18, 32, 44, 46, 6.5, 1.4, flat(20, 34, 42, 44, 1, 6.5));
    for (const [x, y] of [[24, 27], [38, 27], [24, 51], [38, 51]]) drum(x, y, 2.8, 4);
    for (let i = 0; i < STEPS; i++) {
      const y1 = D - 2 - i * 4.4, y0 = y1 - 4.4;
      items.push({ b: [SX + 3, y0, W - 5, y1], make: (p) => {
        const s = solid(p), [a, b] = rings(SX + 3, y0, W - 5, y1, 0.5, 0.5);
        put(s, prism(P, front, a, b, 0, ((i + 1) / STEPS) * (H1 + PL)));
        stairs.push(s.sil);
      } });
    }
  });

  // the upper floor, drawn once at its lowest and lifted as one group
  const up = mk("g", {}, g), Z = H1 + PL, edge = [];
  for (const b of PLATE) {
    const d = shell(P, PLATE, b, () => H1, () => Z);
    for (const k of d.skin) mk("path", { class: "fo", d: k }, up);
    edge.push(d.sil);
  }
  const plate = mk("path", { class: "nf sil", d: edge.join("") }, up);
  const wallsUp = floor(up, Z, H2, UPPER, (add) => {
    const { box, drum } = tools(add, Z);
    box(4, 18, 34, 42, 5.5, 2, flat(6, 20, 12.5, 29, 1.6, Z + 5.5) + flat(6, 31, 12.5, 40, 1.6, Z + 5.5) + open([P(17, 18.6, Z + 5.5), P(17, 42, Z + 5.5), P(17, 42, Z + 1)]));
    box(4, 46, 10, 52, 4, 0.8);
    box(18, 4, 50, 11, 11, 0.8, seg(P(34, 11, Z + 0.6), P(34, 11, Z + 10.4)) + seg(P(32.4, 11, Z + 4), P(32.4, 11, Z + 6.5)) + seg(P(35.6, 11, Z + 4), P(35.6, 11, Z + 6.5)));
    box(62, 4, 84, 13, 5, 2, flat(63.8, 5.6, 82.2, 11.4, 2.8, Z + 5));
    box(40, 52, 60, 62, 6, 1, flat(46, 54, 54, 58, 0.8, Z + 6));
    drum(50, 46.5, 2.8, 4);
  });

  const lift = spring(REST);
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(lift, dt);
    if (lift.x !== last) { last = lift.x; up.setAttribute("transform", `translate(0 ${(P(0, 0, last)[1] - P(0, 0, 0)[1]).toFixed(2)})`); }
    return m;
  });
  bag.add(B.unregister);

  let at = null;
  function move(p) {
    at = p && p[0] > 40 && p[0] < 360 ? p : null;
    // the pointer's height on the screen: 235 keeps the floor down, 85 lifts it all the way
    lift.t = at ? lerp(0.5, max, clamp((235 - at[1]) / 150, 0, 1)) : REST;
    for (const s of stairs) s.classList.toggle("hi", !at);
    for (const s of [plate, ...wallsUp]) s.classList.toggle("hi", !!at);
    read.textContent = at ? `${(lift.t / 10).toFixed(1)} m` : "rest";
    B.wake();
  }
  move(null);
  bag.add(pointer(stage, { move, leave: () => move(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; move(at); }, destroy: bag.dispose };
}

hairline({
  name: "duplexplan",
  means: "A home on two open floors joined by a stair: the higher the pointer, the higher the upper floor lifts off the rooms below.",
  rules: [1, 3, 5, 8],
  range: [40, 53, 66],
  tour: [[200, 190], [230, 130], [190, 90], null],
  mount,
});
