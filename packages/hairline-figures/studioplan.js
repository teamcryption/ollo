/**
 * Studio floor plan: an open-top cutaway of a one-room flat. A bed, a
 * kitchen run along the back, a sofa on its rug and a bathroom in the
 * corner stand on the slab; the walls between and around them are plan
 * lines that swell up into real walls near the pointer and sink flat away
 * from it. At rest the back walls stand and the front ones are cut low, and
 * the front door is bright. The slider is how far the swell reaches.
 *
 * The pattern: a height field on the ground plane (terrain), read by walls.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, open, poly, prism, proj, ringAt, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 112, D = 84, T = 3.6, HI = 25, LOW = 1.4;
// walls [x0, y0, x1, y1, share of the height]: sills stand at .4, the doorways are gaps
const WALLS = [
  [0, 0, W, T, 1], [0, T, T, 14, 1], [0, 14, T, 38, 0.4], [0, 38, T, D, 1],
  [T, D - T, 34, D, 1], [34, D - T, 66, D, 0.4], [66, D - T, W, D, 1],
  [W - T, T, W, 46, 1], [W - T, 62, W, D - T, 1],
  [72, T, 72 + T, 18, 1], [72, 30, 72 + T, 38, 1], [72 + T, 38 - T, W - T, 38, 1],
];
const PANES = [[T / 2, 14, T / 2, 38], [34, D - T / 2, 66, D - T / 2]];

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
  let reach = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[0, 0, HI], [W, 0, HI], [0, D, HI], [W, D, -4], [0, D, -4], [W, 0, -4]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-3, -3, W + 3, D + 3, 3, 1.4);
  put(solid(g), prism(P, front, sr, si, -4, 0));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(60, 47, 98, 75, 13, 10), 0)) }, g);

  const items = [];
  const box = (x0, y0, x1, y1, z1, r, more) => items.push({ b: [x0, y0, x1, y1], make: (p) => {
    const [a, i] = rings(x0, y0, x1, y1, r, 0.8), s = solid(p);
    put(s, prism(P, front, a, i, 0, z1));
    if (more) mk("path", { class: "nf lo", d: more }, s.g);
  } });
  const flat = (r, z) => poly(ringAt(P, r, z));
  const disc = (x, y, r, z) => flat(circ(r, 16).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), z);
  // kitchen: fridge, counter with sink and hob
  box(5, 5, 17, 17, 17, 1.4, seg(P(5.5, 17, 10), P(16.5, 17, 10)) + seg(P(14.5, 17, 12), P(14.5, 17, 15)));
  box(18, 5, 68, 16, 8, 1, flat(rrect(24, 7.4, 36, 13.6, 1.6, 4), 8) + disc(50, 10.5, 2.5, 8) + disc(58, 10.5, 2.5, 8)
    + [30.5, 43, 55.5].map((x) => seg(P(x, 16, 0.5), P(x, 16, 6.8))).join(""));
  // bed: mattress, two pillows, the fold of the cover
  box(5, 45, 45, 75, 6.5, 2.4, flat(rrect(7.5, 48, 15.5, 58.5, 2, 4), 6.5) + flat(rrect(7.5, 61.5, 15.5, 72, 2, 4), 6.5)
    + open([P(20, 46, 6.5), P(20, 75, 6.5), P(20, 75, 1)]));
  // sofa: seat with a back and arms, and the round table before it
  box(62, 62, 92, 67.4, 5, 1.4, seg(P(77, 62.8, 5), P(77, 67.4, 5)));
  box(62, 67.6, 92, 72, 10, 1.4);
  items.push({ b: [70, 49, 82, 59], make: (p) => put(solid(p), prism(P, front, circ(5, 16).map((q) => ({ ...q, u: q.u + 77, v: q.v + 54 })), circ(4.2, 16).map((q) => ({ ...q, u: q.u + 77, v: q.v + 54 })), 0, 4.5)) });
  // bathroom: tub and basin
  box(78, 5, 106.6, 17, 6, 2, flat(rrect(80, 6.8, 104.6, 15.2, 3.8, 6), 6));
  box(97, 23, 107, 32, 7, 1.4, disc(102, 27.5, 2.8, 7));

  const walls = [];
  for (const b of WALLS) items.push({ b, make: (p) => {
    const w = mk("g", {}, p);
    walls.push({ b, skins: [0, 1, 2].map(() => mk("path", { class: "fo" }, w)), lo: mk("path", { class: "nf lo" }, w), sil: mk("path", { class: "nf sil" }, w), pane: b[4] < 1 ? mk("path", { class: "nf lo" }, w) : null });
  } });
  // the front door, standing open into the room
  let door;
  items.push({ b: [94, 46, W - T, 47.6], make: (p) => { door = mk("path", { class: "sil" }, p); } });
  for (const it of order(items)) it.make(g);

  const px = spring(20), py = spring(10), amt = spring(0), R = spring(value);
  const restH = (x, y) => LOW + (HI - 5) * Math.pow(clamp(1.04 - (x / W * 0.5 + y / D * 0.62) * 1.12, 0, 1), 1.1);
  const bump = (d, r) => { const u = clamp(d / r, 0, 1); return LOW + (HI - LOW) * Math.pow(1 - u * u, 2); };
  const H = (x, y) => lerp(restH(x, y), bump(Math.hypot(x - px.x, y - py.x), R.x), amt.x);
  let last = "";
  function draw() {
    const key = [px.x, py.x, amt.x, R.x].map((v) => v.toFixed(3)).join();
    if (key === last) return;
    last = key;
    for (const w of walls) {
      const s = shell(P, WALLS, w.b, () => 0, (x, y, f) => H(x, y) * f);
      w.skins.forEach((el, i) => el.setAttribute("d", s.skin[i]));
      w.sil.setAttribute("d", s.sil);
      w.lo.setAttribute("d", s.lo);
      if (w.pane) {
        const [x0, y0, x1, y1] = PANES[w.b[0] === 0 ? 0 : 1];
        const q = (t, f) => { const x = lerp(x0, x1, t), y = lerp(y0, y1, t); return P(x, y, H(x, y) * f); };
        w.pane.setAttribute("d", open([0, 0.25, 0.5, 0.75, 1].map((t) => q(t, 0.96))) + seg(q(0.5, 0.4), q(0.5, 0.96)));
      }
    }
    const a = H(W - T, 46.8), b = H(94, 46.8);
    door.setAttribute("d", poly([P(94, 46.8, 0), P(W - T, 46.8, 0), P(W - T, 46.8, Math.max(a * 0.9, 9)), P(94, 46.8, Math.max(b * 0.9, 9))]));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of [px, py, amt, R]) m = stepS(s, dt) || m;
    draw();
    return m;
  });
  bag.add(B.unregister);

  const gap = (b, x, y) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3]));
  function move(p) {
    const [x, y] = p ? unproj(C, p[0], p[1], 0) : [-99, -99];
    const on = x > -9 && x < W + 9 && y > -9 && y < D + 9;
    let pick = null, d = 0;
    if (on) {
      pick = walls.reduce((m, w) => (gap(w.b, x, y) < gap(m.b, x, y) ? w : m));
      d = gap(pick.b, x, y);
      if (amt.t === 0 && amt.x < 0.02) { px.x = x; py.x = y; }
      px.t = x; py.t = y;
    }
    amt.t = on ? 1 : 0;
    for (const w of walls) w.sil.classList.toggle("hi", w === pick);
    door.classList.toggle("hi", !pick);
    read.textContent = pick ? `${(bump(d, reach) * pick.b[4] / 10).toFixed(1)} m` : "rest";
    B.wake();
  }
  move(null);
  bag.add(pointer(stage, { move, leave: () => move(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; R.t = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "studioplan",
  means: "A one-room flat as an open plan: its walls rise from flat plan lines near the pointer and sink away from it.",
  rules: [3, 5, 6, 8],
  range: [45, 72, 110],
  tour: [[120, 120], [260, 120], [200, 200], null],
  mount,
});
