/**
 * Apiary: eight box hives in three rows on a flowering meadow, with the
 * keeper's shed and a tree behind. The pointer picks a hive: its roof lifts
 * to show the frames hanging inside, and the roofs round it lift less with
 * distance, spreading out from it. At rest one roof is off, bright. The
 * slider is the stagger.
 *
 * The pattern: one of many on a ground field, each on a tween.
 */
const { Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid } = HL;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// the ground: a soft, uneven outline
const land = (cx, cy, rx, ry, b) => Array.from({ length: 72 }, (_, i) => {
  const a = (i / 72) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), w = 1 + 0.018 * Math.sin(3 * a + 1) + 0.014 * Math.sin(5 * a);
  return { u: cx + Math.sign(c) * Math.abs(c) ** 0.5 * (rx * w - b), v: cy + Math.sign(s) * Math.abs(s) ** 0.5 * (ry * w - b), nu: c, nv: s };
});
const LIFT = 22, FAV = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[6, 6, 0], [150, 122, -7], [152, 10, -7], [4, 120, -7], [26, 10, 46], [70, 8, 52]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), W3 = (a) => a.map((q) => P(...q));
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  const face = (a, cls = "", p = g) => path(poly(W3(a)), cls, p);
  const lines = (ls, cls = "nf lo", p = g) => path(ls.map((l) => open(W3(l))).join(""), cls, p);
  const form = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };
  const box = (x0, y0, x1, y1, z0, z1, r, b, p = g) => { const e = solid(p); put(e, form(x0, y0, x1, y1, z0, z1, r, b)); return e; };
  const cyl = (x, y, r, z0, z1, p = g, b = 1) => { const e = solid(p); put(e, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return e; };
  // a gabled shed, its ridge along y, its gable toward the viewer
  const gable = (x0, y0, x1, y1, z0, zw, zr, o = 2) => {
    const m = (x0 + x1) / 2, e = zw - ((zr - zw) / (m - x0)) * o;
    face([[x0 - o, y0 - o, e], [m, y0 - o, zr], [m, y1 + o, zr], [x0 - o, y1 + o, e]]);
    face([[x0, y1, z0], [x1, y1, z0], [x1, y1, zw], [m, y1, zr], [x0, y1, zw]]);
    face([[x1, y0, z0], [x1, y1, z0], [x1, y1, zw], [x1, y0, zw]]);
    face([[m, y0 - o, zr], [x1 + o, y0 - o, e], [x1 + o, y1 + o, e], [m, y1 + o, zr]], "sil");
    face([[x0 - o, y1 + o, e], [m, y1 + o, zr], [x1 + o, y1 + o, e], [x1 + o, y1 + o, e - 1.8], [m, y1 + o, zr - 2], [x0 - o, y1 + o, e - 1.8]]);
  };
  // a round, lobed crown on a short trunk
  const tree = (x, y, h, r, n = 9, fruit = 0) => {
    const [cx, cy] = P(x, y, h), [bx, by] = P(x, y, 0), k = C.S || 1.5, R = r * k;
    path(`M${bx - 3} ${by}Q${bx - 1.5} ${by - 8} ${cx - 2} ${cy}L${cx + 2} ${cy}Q${bx + 1.5} ${by - 8} ${bx + 3} ${by}Z`, "");
    let d = "";
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2 + 0.3, q = [cx + R * Math.cos(a), cy + R * 0.82 * Math.sin(a)], s = R * 0.42; d += i ? `A${s} ${s} 0 0 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)}` : `M${q[0].toFixed(1)} ${q[1].toFixed(1)}`; }
    path(d + "Z", "sil");
    path(`M${cx - R * 0.5} ${cy - R * 0.1}q${R * 0.2} ${-R * 0.35} ${R * 0.5} ${-R * 0.2}M${cx + R * 0.05} ${cy + R * 0.35}q${R * 0.3} ${R * 0.1} ${R * 0.45} ${-R * 0.2}`, "nf lo");
    for (let i = 0; i < fruit; i++) mk("circle", { cx: cx + R * 0.72 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / fruit), cy: cy + R * 0.6 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / fruit), r: 1.5, class: "dot m" }, g);
  };
  put(solid(g), prism(P, front, land(77, 64, 76, 62, 0), land(77, 64, 76, 62, 2), -6, 0));
  tree(72, 12, 34, 14, 9);
  // the keeper's shed
  gable(12, 12, 40, 44, 0, 19, 34, 2.5);
  face([[19, 44, 0], [31, 44, 0], [31, 44, 15], [19, 44, 15]]);
  lines([[[25, 44, 0], [25, 44, 15]], [[19, 44, 1], [25, 44, 14]], [[33, 10, 26.5], [33, 46, 26.5]]]);
  face([[40, 22, 7], [40, 33, 7], [40, 33, 14], [40, 22, 14]]);
  lines([[[40, 27.5, 7], [40, 27.5, 14]]]);

  // flowers: a stem, two leaves and a round head
  const flower = (x, y, h, r) => {
    const [a, b] = P(x, y, 0);
    path(`M${a} ${b}q1 ${-h / 2} 0 ${-h}M${a} ${b - 2}q-4 0 -5 -4M${a} ${b - 3}q4 0 5 -4`, "nf lo");
    let d = "";
    for (let i = 0; i <= 5; i++) { const t = (i / 5) * Math.PI * 2 - 1.57, q = `${(a + r * Math.cos(t)).toFixed(1)} ${(b - h + r * Math.sin(t)).toFixed(1)}`; d += i ? `A${r * 0.62} ${r * 0.62} 0 0 1 ${q}` : "M" + q; }
    path(d + "Z", ""); mk("circle", { cx: a, cy: b - h, r: 1.1, class: "dot m" }, g);
  };
  const bed = [[100, 13, 12, 3.4], [112, 18, 9, 3], [122, 12, 13, 3.4], [136, 20, 10, 3.2], [14, 62, 11, 3.2], [22, 72, 9, 3], [12, 82, 12, 3.4], [24, 92, 10, 3.2], [14, 102, 12, 3.4], [30, 112, 9, 3.2], [44, 116, 12, 3.4], [58, 114, 9, 3], [72, 118, 12, 3.4], [90, 115, 10, 3.2], [106, 118, 12, 3.4], [122, 114, 9, 3], [140, 108, 12, 3.4], [145, 92, 9, 3], [146, 74, 12, 3.4], [143, 56, 10, 3.2], [146, 38, 12, 3.4]];
  const drawBed = (near) => bed.filter(([x, y]) => (x > 138 || y > 106) === near).sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach((q) => flower(...q));
  drawBed(false);

  // the hives, far to near: stand, boxes, frames, roof
  const hives = [], TALL = [1, 0, 1, 0, 1, 0, 1, 0, 1];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const k = j * 3 + i;
    if (!k) continue; // the far corner stays open, so the shed shows
    const x = 60 + i * 33, y = 36 + j * 30, top = TALL[k] ? 27 : 19, s = 8.5;
    hives.push({ k, i, j, x, y, top, s, t: tween(0), last: NaN });
  }
  hives.sort((a, b) => a.x + a.y - b.x - b.y);
  for (const h of hives) {
    const { x, y, s, top } = h;
    for (const [dx, dy] of [[-6, 6], [6, 6], [6, -6]]) lines([[[x + dx, y + dy, 0], [x + dx, y + dy, 4]]], "nf");
    box(x - s, y - s, x + s, y + s + 3, 3, 5, 1, 0.8);
    box(x - s, y - s, x + s, y + s, 5, top, 1.2, 1.4);
    const seams = [];
    for (let z = 12; z < top - 2; z += 7.5) seams.push([[x - s + 0.8, y + s, z], [x + s - 0.2, y + s, z], [x + s, y + s - 0.2, z], [x + s, y - s + 0.8, z]]);
    for (let z = 16; z < top; z += 7.5) seams.push([[x - 2, y + s, z], [x + 2, y + s, z]], [[x + s, y - 2, z], [x + s, y + 2, z]]);
    for (let q = -5.6; q < 6; q += 2.8) seams.push([[x + q, y - 6, top], [x + q, y + 6, top]]);
    lines(seams);
    lines([[[x - 4, y + s, 6.4], [x + 4, y + s, 6.4]]], "nf");
    h.roof = solid(g);
    h.mid = P(x, y, top + 2);
  }
  drawBed(true);

  function draw(h, v) {
    const r = h.s + 1.4, z = h.top - 1.4 + v;
    put(h.roof, form(h.x - r, h.y - r, h.x + r, h.y + r, z, z + 5, 1.2, 1.3));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const h of hives) { const v = tval(h.t, now); if (v !== h.last) { h.last = v; draw(h, v); } if (!tdone(h.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);
  function hit([x, y]) {
    let best = -1, dist = 46;
    for (const h of hives) { const d = Math.hypot(x - h.mid[0], y - h.mid[1] - 8); if (d < dist) { dist = d; best = h.k; } }
    return best;
  }
  const gap = (h, k) => Math.hypot(h.i - (k % 3), h.j - Math.floor(k / 3));
  let act = -2;
  function set(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const h of hives) {
      const d = gap(h, a < 0 ? FAV : a);
      tset(h.t, a < 0 ? (h.k === FAV ? 11 : 0) : LIFT * [1, 0.5, 0.2, 0.08][Math.min(3, Math.round(d))], now, from < 0 ? 0 : gap(h, from) * stag);
      h.roof.sil.classList.toggle("hi", h.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : LIFT * 2 + " cm";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "apiaryfield",
  means: "An apiary in a meadow: the roof of the hive under the pointer lifts to show its frames, and the roofs round it lift less.",
  rules: [1, 2, 3, 5],
  range: [0, 60, 110],
  tour: [[218, 158], [255, 151], [221, 197], null],
  mount,
});
