/**
 * Theatre seating plan: an open-top auditorium. Curved stalls in three blocks
 * fan out from a stage framed by its arch and drawn curtains, with a raised
 * balcony of two rows behind them. The row under the pointer rises and the rows
 * round it follow by distance. At rest the rake climbs gently to the back, the
 * third row bright. The slider is the reach, in rows.
 *
 * The pattern: a continuous field (terrain) over rows; the hit tests each row
 * on its own resting top.
 */
const {
  Cam, fillet, fit, open, poly, proj, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CY = -12, TH = 3, SH = 8, LIFT = 24, FAV = 2;
const ROWS = [
  { r: 40, z: 1, n: [4, 5, 4] }, { r: 51, z: 3, n: [5, 6, 5] }, { r: 62, z: 5, n: [6, 7, 6] }, { r: 73, z: 7, n: [7, 8, 7] },
  { r: 91, z: 15, n: [8, 10, 8] }, { r: 102, z: 18, n: [9, 11, 9] },
];
const SPANS = [[38, 65], [69, 111], [115, 142]];
// the house is laid out along y, then turned to face the eye, so every seat back shows
const Q = Math.SQRT1_2, turn = ([x, y]) => [(x + y) * Q, (y - x) * Q];
const falloff = (u) => (u >= 1 ? 0 : (1 - u) ** 1.6);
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
  const C = Cam(45, 0.5, 2.0);
  const at = (r, a) => [r * Math.cos(a * Math.PI / 180), CY + r * Math.sin(a * Math.PI / 180)];
  const arc = (r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => at(r, a0 + ((a1 - a0) * i) / n));
  const band = (r0, r1, a0, a1) => arc(r0, a0, a1).concat(arc(r1, a1, a0));
  const SLAB = [[-52, -34], [52, -34], [60, 8], ...arc(114, 34, 146, 48), [-60, 8]];
  fit(C, [...SLAB.map((p) => [...turn(p), -5]), [...turn([-48, -14]), 46], [...turn([48, -14]), 46]], 200, 166);
  const P0 = proj(C), P = (x, y, z) => P0(...turn([x, y]), z), g = mk("g", {}, svg);
  const solidOn = (pts, z0, z1, o = g) => { const s = solid(o); put(s, extrude(P0, pts.map(turn), z0, z1)); return s; };
  const block = (b, r, z0, z1, o) => solidOn(round(rect(...b), r), z0, z1, o);
  const lines = (d, o = g) => mk("path", { class: "nf lo", d }, o);

  // the floor; the stage, its back wall, the arch and the two drawn curtains
  solidOn(SLAB, -5, 0);
  block([-46, -32, 46, -28], 0.8, 0, 34);
  solidOn([[-46, -28], [46, -28], [46, 6], ...arc(26, 50, 130, 16).map(([x, y]) => [x * 1.5, y + 2]), [-46, 6]], 0, 6);
  const face = (x, z) => P(x, -14, z), arch = [];
  for (let i = 0; i <= 20; i++) { const a = Math.PI * (i / 20); arch.push([35 * Math.cos(a), 29 + 9 * Math.sin(a)]); }
  block([-46, -18, -35, -14], 0.8, 6, 34);
  const top = [[-46, 6], [-46, 46], [46, 46], [46, 6], [35, 6], ...arch, [-35, 6]];
  const back = [P(-46, -18, 46), P(46, -18, 46), P(46, -18, 6), P(46, -14, 6), face(46, 46), face(-46, 46)];
  mk("path", { class: "sil", d: poly(fillet(back, back.map(() => 1.5), 4)) }, g);
  mk("path", { class: "sil", d: poly(fillet(top.map((q) => face(...q)), top.map((_, i) => (i === 1 || i === 2 ? 2 : 0)), 4)) }, g);
  // the curtains: swagged to each side, their folds falling from the arch
  for (const s of [-1, 1]) {
    const edge = [[6, 37.6], [12, 27], [22, 18], [28, 14], [29, 6]].map(([x, z]) => face(s * x, z));
    const out = arch.filter(([x]) => s * x > 6).sort((p, q) => s * (q[0] - p[0])).map((q) => face(...q));
    mk("path", { class: "sil", d: poly([...edge, face(s * 35, 6), ...out]) }, g);
    lines([[14, 36.6, 25, 20, 31, 6], [22, 34.6, 28.5, 20, 33, 6]].map(([a, b, c, d, e, f]) => open([face(s * a, b), face(s * c, d), face(s * e, f)])).join(""));
  }

  // the rows, front to back: a riser in three blocks, and the seat backs standing along it, each with a rounded top
  const rows = ROWS.map((r, k) => ({ ...r, k, blocks: [], sp: spring(0, { eps: 0.002 }), drawn: NaN }));
  for (const r of rows) {
    if (r.k === 4) {
      // the balcony's own floor, standing clear of the stalls on its curved wall
      solidOn(band(84, 111, 35, 145), 0, 12);
      // the way in to the stalls, through doors under the balcony
      let d = "";
      for (const a of [48, 62, 76, 90, 104, 118, 132]) d += open([[-1, 0], [-1, 6], [-0.7, 8.2], [0, 9], [0.7, 8.2], [1, 6], [1, 0]].map(([t, z]) => P(...at(111, a + t * 2.4), z)));
      lines(d);
    }
    const o = mk("g", {}, g);
    SPANS.forEach(([a0, a1], b) => r.blocks.push({ a0, a1, n: r.n[b], step: solid(o), seats: mk("path", { class: "sil" }, o), cr: lines("", o) }));
    // the two far blocks of a row first, the middle one, nearest, last
    r.blocks.push(r.blocks.splice(1, 1)[0]);
  }
  function draw(r) {
    const e = r.sp.x;
    if (e === r.drawn) return;
    r.drawn = e;
    const z = r.z + e * LIFT, base = r.k < 4 ? 0 : 12;
    for (const b of r.blocks) {
      put(b.step, extrude(P0, band(r.r - 7, r.r + TH, b.a0, b.a1).map(turn), base, z));
      const w = (b.a1 - b.a0) / b.n, pt = (a, h) => { const q = at(r.r + TH - 0.6, a); return P(q[0], q[1], z + h); };
      let d = "", c = "";
      for (let i = 0; i < b.n; i++) {
        const l = b.a0 + w * (i + 0.08), m = b.a0 + w * (i + 0.92), f = (t) => l + (m - l) * t;
        d += poly([pt(l, 0), pt(l, SH - 2.4), pt(f(0.1), SH - 0.8), pt(f(0.3), SH), pt(f(0.7), SH), pt(f(0.9), SH - 0.8), pt(m, SH - 2.4), pt(m, 0)]);
        c += open([pt(f(0.2), 2.2), pt(f(0.8), 2.2)]);
      }
      b.seats.setAttribute("d", d);
      b.cr.setAttribute("d", c);
    }
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const r of rows) { if (stepS(r.sp, dt)) m = true; draw(r); }
    return m;
  });
  bag.add(B.unregister);

  // the hit: each row on the plane of its own resting seats, the one the pointer lands nearest
  function hit(p) {
    let best = null, bd = 14;
    for (const r of rows) {
      const [u, v] = unproj(C, p[0], p[1], r.z + SH / 2), x = (u - v) * Q, y = (u + v) * Q, a = Math.atan2(y - CY, x) * 180 / Math.PI;
      const d = Math.abs(Math.hypot(x, y - CY) - r.r - TH);
      if (a > 28 && a < 152 && d < bd) { bd = d; best = r; }
    }
    return best;
  }
  let over = null, reach = value;
  function retarget() {
    for (const r of rows) {
      r.sp.t = over ? falloff(Math.abs(r.k - over.k) / reach) : 0;
      for (const b of r.blocks) b.seats.classList.toggle("hi", r.k === (over ? over.k : FAV));
    }
    read.textContent = over ? over.n.reduce((p, q) => p + q) + " seats" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => { over = hit(p); retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "theatreseating",
  means: "A theatre's curved stalls and balcony facing the stage: the row under the pointer rises and its neighbours follow.",
  rules: [1, 3, 5, 6],
  range: [1, 2.4, 4],
  tour: [[200, 177], [120, 180], [200, 218], null],
  mount,
});
