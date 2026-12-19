/**
 * Land plots: a slab of ground cut into eight parcels by a winding road. Two
 * are built on, some have trees, and every one has a stake at each corner with
 * a line run round them. The parcel under the pointer rises out of the ground,
 * its stakes stand up and its edge is bright; the ones beside it lift by
 * distance. At rest one empty plot stands proud. The slider is the lift.
 *
 * The pattern: a continuous field (terrain) over eight plates; the hit is on
 * the plane of the parcels' resting tops, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, proj, r2, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 152, D = 116, TH = 5, ROAD = 8, C0 = 1.94;
const CUT = [[4, 42, 74, 112, 148], [4, 36, 78, 110, 148]], REST = [[0.1, 0.22, 0.12, 0.04], [0.16, 0.06, 0.55, 0.18]], FAV = 6;
const mid = (x) => 58 + 12 * Math.sin((x / W) * Math.PI * 2);
const falloff = (u) => (u <= 1 ? 0.5 * (1 - u) ** 1.3 : 0);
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
const round = (pts, r) => fillet(pts, pts.map(() => r), 4);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, C0);
  fit(C, [[0, 0, 40], [W, D, -6], [W, 0, -6], [0, D, -6], [W, 0, 34], [0, D, 20]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg), O = P(0, 0, 0);
  const tree = (x, y, z, r, parent) => {
    const t = mk("g", {}, parent), [cx, cy] = P(x, y, z + r * 1.5), q = r * C0;
    mk("path", { class: "nf sil", d: seg(P(x, y, z), P(x, y, z + r)) }, t);
    mk("ellipse", { class: "sil", cx: r2(cx), cy: r2(cy), rx: r2(q), ry: r2(q) }, t);
    const arc = [];
    for (let i = 0; i <= 10; i++) { const a = 0.15 + i * 0.13; arc.push([cx + q * 0.68 * Math.cos(a), cy + q * 0.68 * Math.sin(a)]); }
    mk("path", { class: "nf lo", d: open(arc) }, t);
    return t;
  };
  const cabin = (x, y, parent) => {
    const X = x + 20, Y = y + 14, m = y + 7, h = 9, r = 17, s = solid(parent);
    const pts = hull([...rect(x, y, X, Y).flatMap(([u, v]) => [P(u, v, TH), P(u, v, TH + h)]), P(x, m, TH + r), P(X, m, TH + r)]);
    put(s, { sil: poly(fillet(pts, pts.map(() => 1.5), 4)), crease: open([P(x, Y, TH + h), P(X, Y, TH + h), P(X, m, TH + r)]) });
    mk("path", { class: "nf lo", d: open([P(x + 4, Y, TH), P(x + 4, Y, TH + 6), P(x + 8, Y, TH + 6), P(x + 8, Y, TH)]) + poly([P(x + 12, Y, TH + 3), P(x + 17, Y, TH + 3), P(x + 17, Y, TH + 6.5), P(x + 12, Y, TH + 6.5)]) }, s.g);
  };

  // the slab, and the road's centre line on it
  put(solid(g), extrude(P, round(rect(0, 0, W, D), 3), -6, 0));
  let line = "";
  for (let x = 5; x < W - 5; x += 11) line += seg(P(x, mid(x), 0), P(x + 6, mid(x + 6), 0));
  mk("path", { class: "nf lo", d: line }, g);

  // the parcels, far to near: each follows the road along one side
  const lots = [];
  for (const side of [0, 1]) for (let i = 0; i < 4; i++) {
    const x0 = CUT[side][i] + 1.5, x1 = CUT[side][i + 1] - 1.5, off = side ? ROAD : -ROAD, flat = side ? D - 4 : 4, curve = [];
    for (let s = 0; s <= 10; s++) { const x = x0 + ((x1 - x0) * s) / 10; curve.push([x, mid(x) + off]); }
    const raw = [[x0, flat], [x1, flat], ...curve.reverse()], n = raw.length;
    const ring = fillet(raw, raw.map((_, k) => (k < 3 || k === n - 1 ? 2.5 : 0.4)), 4);
    let area = 0;
    raw.forEach((p, k) => { const q = raw[(k + 1) % n]; area += (p[0] * q[1] - q[0] * p[1]) / 2; });
    const k = side * 4 + i, s = side ? 1 : -1, ins = 4;
    const pins = [[x0 + ins, flat - s * ins], [x1 - ins, flat - s * ins], [x1 - ins, mid(x1 - ins) + off + s * ins], [x0 + ins, mid(x0 + ins) + off + s * ins]];
    lots.push({ k, side, x0, x1, ring, pins, cx: (x0 + x1) / 2, cy: (flat + mid((x0 + x1) / 2) + off) / 2, m2: Math.round(Math.abs(area) / 30) * 10, rest: REST[side][i] });
  }
  lots.sort((p, q) => p.cx + p.cy - q.cx - q.cy);
  for (const t of lots) {
    t.el = solid(g);
    t.on = mk("g", {}, t.el.g);
    if (t.k === 1) cabin(t.cx - 9, t.cy - 12, t.on);
    if (t.k === 4) cabin(t.cx - 8, t.cy - 8, t.on);
    if (t.k === 0) { tree(t.cx - 8, t.cy - 6, TH, 5, t.on); tree(t.cx + 5, t.cy + 8, TH, 6.5, t.on); }
    if (t.k === 3) tree(t.cx + 4, t.cy - 4, TH, 6.5, t.on);
    if (t.k === 7) { tree(t.cx - 2, t.cy - 8, TH, 5.5, t.on); tree(t.cx + 6, t.cy + 9, TH, 5, t.on); }
    t.line = mk("path", { class: "nf lo" }, t.el.g);
    t.posts = mk("path", { class: "nf sil" }, t.el.g);
    t.dots = t.pins.map(() => flatDot(t.el.g, C, 1.5, "dot m"));
    t.sp = spring(t.rest, { eps: 0.002 });
    t.drawn = NaN;
  }
  function draw(t) {
    const z = clamp(t.sp.x, 0, 1.4) * 20;
    if (z === t.drawn) return;
    t.drawn = z;
    put(t.el, extrude(P, t.ring, 0, TH + z));
    t.on.setAttribute("transform", `translate(0 ${r2(P(0, 0, z)[1] - O[1])})`);
    const h = 2.5 + 0.45 * z, tops = t.pins.map((p) => P(p[0], p[1], TH + z + h));
    t.posts.setAttribute("d", t.pins.map((p, i) => seg(P(p[0], p[1], TH + z), tops[i])).join(""));
    t.line.setAttribute("d", poly(t.pins.map((p) => P(p[0], p[1], TH + z + h * 0.7))));
    t.dots.forEach((e, i) => place(e, tops[i]));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const t of lots) { if (stepS(t.sp, dt)) m = true; draw(t); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const side = over && over[1] > mid(over[0]) ? 1 : 0;
    const hit = over && lots.find((t) => t.side === side && over[0] >= t.x0 - 1.5 && over[0] < t.x1 + 1.5);
    for (const t of lots) {
      t.sp.t = !over ? t.rest : t === hit ? lift : lift * falloff(Math.hypot(over[0] - t.cx, over[1] - t.cy) / 85);
      const on = over ? t === hit : t.k === FAV;
      t.el.sil.classList.toggle("hi", on);
      t.posts.classList.toggle("hi", on);
    }
    read.textContent = hit ? hit.m2 + " m\u00b2" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TH);
      over = x > -6 && x < W + 10 && y > -6 && y < D + 10 ? [clamp(x, 4, W - 4.1), clamp(y, 0, D)] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { lift = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "landplots",
  means: "Eight land plots along a winding road: the plot under the pointer rises with its corner stakes.",
  rules: [1, 3, 5, 9],
  range: [0.6, 1, 1.3],
  tour: [[174, 127], [271, 174], [124, 199], null],
  mount,
});
