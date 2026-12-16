/**
 * Zoning model: a street grid of sixteen city lots on a board, towers on
 * podiums, paired slabs, corner blocks, and one square left as a park. The
 * masses extrude toward the pointer: the lot under it to its full height and
 * bright, its neighbours stepping down by distance. At rest a skyline climbs to
 * one bright tower. The slider is the reach, in lots.
 *
 * The pattern: a continuous field (terrain) over sixteen lots; the hit is on a
 * fixed plane at the height of the low blocks.
 */
const {
  Cam, clamp, fillet, fit, open, poly, proj, r2, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, LOT = 26, ST = 9, PITCH = LOT + ST, W = N * PITCH + ST, C0 = 1.62, FLOOR = 6, FULL = 72;
// each kind of lot: its masses, far to near, as [x0, y0, x1, y1, share of the height]
const KIND = {
  t: [[0, 0, 26, 26, 0.26], [5, 5, 20, 20, 1]],
  s: [[0, 0, 26, 10, 1], [0, 16, 26, 26, 0.6]],
  l: [[0, 0, 11, 26, 0.85], [11, 0, 26, 11, 0.5]],
  q: [[0, 0, 12, 12, 0.9], [14, 0, 26, 12, 0.55], [0, 14, 12, 26, 0.65], [14, 14, 26, 26, 0.35]],
};
const PLAN = ["ltsq", "stlt", "qtpl", "lsqs"];
const REST = [[0.5, 0.72, 0.42, 0.3], [0.4, 0.5, 0.36, 0.26], [0.3, 0.34, 0, 0.18], [0.2, 0.24, 0.16, 0.12]], FAV = 1;
const falloff = (u) => (u <= 1 ? 0.12 + 0.7 * (1 - u) ** 1.4 : 0.12);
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
  const C = Cam(45, 0.5, C0);
  fit(C, [[0, 0, FULL], [W, W, -5], [W, 0, -5], [0, W, -5]], 200, 168);
  const P = proj(C), g = mk("g", {}, svg);
  const tree = (x, y, z, r, parent) => {
    const t = mk("g", {}, parent), [cx, cy] = P(x, y, z + r * 1.5), q = r * C0;
    mk("path", { class: "nf sil", d: seg(P(x, y, z), P(x, y, z + r)) }, t);
    mk("ellipse", { class: "sil", cx: r2(cx), cy: r2(cy), rx: r2(q), ry: r2(q) }, t);
    const arc = [];
    for (let i = 0; i <= 10; i++) { const a = 0.15 + i * 0.13; arc.push([cx + q * 0.68 * Math.cos(a), cy + q * 0.68 * Math.sin(a)]); }
    mk("path", { class: "nf lo", d: open(arc) }, t);
    return t;
  };

  // the board, and the dashes down the middle of each street
  put(solid(g), extrude(P, round(rect(0, 0, W, W), 4), -5, 0));
  let d = "";
  for (let i = 1; i < N; i++) for (let j = 0; j < N; j++) {
    const a = i * PITCH + ST / 2, b = j * PITCH + ST + 5;
    for (const c of [b, b + 10]) d += seg(P(a, c, 0), P(a, c + 6, 0)) + seg(P(c, a, 0), P(c + 6, a, 0));
  }
  mk("path", { class: "nf lo", d }, g);

  const lots = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) lots.push({ i, j, k: j * N + i, x: ST + i * PITCH, y: ST + j * PITCH, kind: PLAN[j][i], rest: REST[j][i] });
  lots.sort((p, q) => p.i + p.j - q.i - q.j);
  for (const t of lots) {
    t.sp = spring(t.rest, { eps: 0.002 });
    t.drawn = NaN;
    if (t.kind === "p") {
      t.parts = [];
      t.lawn = solid(g);
      put(t.lawn, extrude(P, round(rect(t.x, t.y, t.x + LOT, t.y + LOT), 5), 0, 2));
      for (const [x, y, r] of [[7, 7, 5], [20, 8, 4], [7, 20, 4], [19, 20, 5.5]]) tree(t.x + x, t.y + y, 2, r, g);
      continue;
    }
    t.parts = KIND[t.kind].map(([x0, y0, x1, y1, f]) => {
      const el = solid(g);
      return { f, el, box: [t.x + x0, t.y + y0, t.x + x1, t.y + y1], ring: round(rect(t.x + x0, t.y + y0, t.x + x1, t.y + y1), 1.2), bands: mk("path", { class: "nf lo" }, el.g) };
    });
  }
  function draw(t) {
    const h = clamp(t.sp.x, 0, 1) * FULL;
    if (h === t.drawn) return;
    t.drawn = h;
    for (const { f, el, box: [x0, y0, x1, y1], ring, bands } of t.parts) {
      const z1 = 3 + h * f;
      put(el, extrude(P, ring, 0, z1));
      let b = "";
      for (let z = z1 - FLOOR; z > 2; z -= FLOOR) b += open([P(x0 + 1, y1, z), P(x1 - 1, y1, z), P(x1, y1 - 1, z), P(x1, y0 + 1, z)]);
      bands.setAttribute("d", b);
    }
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const t of lots) { if (stepS(t.sp, dt)) m = true; draw(t); }
    return m;
  });
  bag.add(B.unregister);

  let over = null, reach = value;
  function retarget() {
    const far = (t) => Math.hypot(over[0] - t.x - LOT / 2, over[1] - t.y - LOT / 2) / PITCH;
    const hit = over && lots.reduce((p, q) => (far(q) < far(p) ? q : p));
    for (const t of lots) {
      t.sp.t = !over ? t.rest : t === hit ? 1 : falloff(far(t) / reach);
      const on = over ? t === hit : t.k === FAV;
      for (const p of t.parts) p.el.sil.classList.toggle("hi", on);
      if (t.lawn) t.lawn.sil.classList.toggle("hi", on);
    }
    read.textContent = !hit ? "rest" : hit.lawn ? "park" : Math.round((3 + FULL * Math.max(...hit.parts.map((p) => p.f))) / FLOOR) + " floors";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 10); over = q[0] > -8 && q[0] < W + 14 && q[1] > -8 && q[1] < W + 14 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "zoningblocks",
  means: "A zoning model of sixteen city lots: the blocks extrude taller toward the pointer, round one open park.",
  rules: [1, 3, 5, 6],
  range: [1.5, 2.6, 4],
  tour: [[200, 141], [240, 201], [120, 221], null],
  mount,
});
