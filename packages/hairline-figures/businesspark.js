/**
 * Business park: three low office blocks round a pond, a path from each door
 * to the walk along the water. The pointer picks a block: its roof lifts off
 * to show the rooms on the top floor, and the other roofs follow a little,
 * staggered from it. At rest one roof is raised, bright. The slider is the
 * stagger.
 *
 * The pattern: one of a few round a centre; the hit is the block's rest
 * middle on screen, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 150, G = 4, FAV = 0, UP = 32, MX = 97, MY = 97, PR = 27;
// x0, y0, x1, y1, corner, height, offices
const BLOCKS = [[10, 10, 64, 64, 26, 35, 24], [84, 10, 140, 46, 4, 24, 18], [10, 84, 46, 140, 16, 24, 12]];
const REST = [5, 0, 2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.56);
  fit(C, [[0, 0, 0], [L, 0, 0], [L, L, 0], [0, L, 0], [36, 36, G + 35 + UP + 14]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, L, L, 16, 2);
  put(solid(g), prism(P, front, br, bi, 0, G));
  const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const line = (d, cls = "nf", to = g) => mk("path", { class: cls, d }, to);

  // the paths, then the walk round the water painted over their ends
  const path = (a, b, c, d) => line(seg(P(a, b, G), P(c, d, G)));
  path(62, 33, 90, 70); path(60, 41, 83, 72);
  path(107, 46, 107, 70); path(116, 46, 116, 72);
  path(46, 107, 70, 107); path(46, 116, 72, 116);
  path(92, 130, 92, L - 2); path(102, 130, 102, L - 2);
  line(poly(ringAt(P, disc(MX, MY, PR + 8, 64), G)), "");
  line(poly(ringAt(P, disc(MX, MY, PR, 64), G)), "sil");
  line(open(ringAt(P, disc(MX, MY, PR - 2, 64).filter((q) => q.nu + q.nv < -0.3).sort((a, b) => (a.u - a.v) - (b.u - b.v)), G - 1.6)), "nf lo");
  for (const r of [6, 12]) line(poly(ringAt(P, disc(MX + 2, MY + 2, r, 40), G - 1)), "nf lo");
  // the fountain's jets
  for (const s of [-1, 1]) {
    const p = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; const [x, y] = P(MX + 2, MY + 2, G - 1 + 56 * t * (1 - t * 0.98)); p.push([x + s * 11 * t, y]); }
    line(open(p), "nf");
  }

  function tree(x, y, h, w) {
    const [cx, b] = P(x, y, G), k = C.S, p = [];
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; p.push([cx + Math.cos(a) * w * k, b - (h + Math.sin(a) * w * 1.15) * k]); }
    line(seg([cx, b], [cx, b - h * k]));
    line(poly(p), "sil");
  }

  function block([x0, y0, x1, y1, r, h, n], k) {
    const el = mk("g", {}, g), top = G + h, FL = 11;
    const pair = (m, b) => [rrect(x0 - m, y0 - m, x1 + m, y1 + m, r + m, 12), rrect(x0 - m + b, y0 - m + b, x1 + m - b, y1 + m - b, Math.max(1, r + m - b), 12)];
    const [o, i] = pair(0, 2);
    put(solid(el), prism(P, front, o, null, G, top));
    // ribbon windows round the faces, one band a floor, with their mullions
    const face = run(o, front);
    let w = "";
    for (let z = G + 2; z < top - 8; z += FL) {
      w += open(ringAt(P, face, z)) + open(ringAt(P, face, z + 8));
      const pts = [], lo = ringAt(P, face, z), hi = ringAt(P, face, z + 8);
      for (let j = 1; j < lo.length; j++) { const m = Math.max(1, Math.round(Math.hypot(lo[j][0] - lo[j - 1][0], lo[j][1] - lo[j - 1][1]) / 13)); for (let q = 0; q < m; q++) pts.push([lo, hi].map((s) => [s[j - 1][0] + ((s[j][0] - s[j - 1][0]) * q) / m, s[j - 1][1] + ((s[j][1] - s[j - 1][1]) * q) / m])); }
      let last = -99;
      for (const [a, b] of pts) if (Math.abs(a[0] - last) > 9) { w += seg(a, b); last = a[0]; }
    }
    line(w, "nf lo", el);
    // the door, on the side of the water
    const dr = k === 0 ? [[63.4, 32], [61, 46]] : k === 1 ? [[118, 46], [105, 46]] : [[46, 105], [46, 118]];
    line(poly([P(...dr[0], G), P(...dr[1], G), P(...dr[1], G + 9), P(...dr[0], G + 9)]), "", el);
    line(seg(P((dr[0][0] + dr[1][0]) / 2, (dr[0][1] + dr[1][1]) / 2, G), P((dr[0][0] + dr[1][0]) / 2, (dr[0][1] + dr[1][1]) / 2, G + 9)), "nf", el);
    // the top floor, open: the wall's thickness, the far skirting, partitions and desks
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, z = top - 8;
    line(poly(ringAt(P, o, top)), "", el);
    line(poly(ringAt(P, i, top)), "", el);
    const wall = (a, b, c, d) => line(poly([P(a, b, z + 2), P(c, d, z + 2), P(c, d, top), P(a, b, top)]), "", el);
    const desk = (a, b) => { const [q, e] = rings(a - 5, b - 3.5, a + 5, b + 3.5, 1, 0.8); put(solid(el), prism(P, front, q, e, z + 3, z + 6)); };
    desk(cx - (x1 - x0) * 0.2, cy - (y1 - y0) * 0.2);
    if (x1 - x0 >= y1 - y0) { wall(cx, y0 + 2, cx, cy + 4); desk(cx + (x1 - x0) * 0.24, cy - 2); } else { wall(x0 + 2, cy, cx + 4, cy); desk(cx, cy + (y1 - y0) * 0.22); }
    // the roof: an overhanging slab with its plant housing
    const rf = mk("g", {}, el), [ro, ri] = pair(2.5, 2);
    const slab = solid(rf), hut = solid(rf), pv = line("", "nf lo", rf);
    const hr = k === 0 ? [disc(cx, cy, 11, 40), disc(cx, cy, 9.4, 40)] : rings(cx - 9, cy - 8, cx + 9, cy + 8, 2, 1.4);
    const draw = (s) => {
      const t = top + s;
      put(slab, prism(P, front, ro, ri, t, t + 3.5));
      put(hut, prism(P, front, hr[0], hr[1], t + 3.5, t + 10));
      let d = "";
      if (k === 1) for (const e of [-20, 15]) for (const q of [0, 5]) d += seg(P(cx + e + q, cy - 10, t + 3.5), P(cx + e + q, cy + 10, t + 3.5));
      if (k === 2) for (const e of [-18, 14]) for (const q of [0, 4]) d += seg(P(cx - 9, cy + e + q, t + 3.5), P(cx + 9, cy + e + q, t + 3.5));
      pv.setAttribute("d", d);
    };
    return { k, n, slab, hut, draw, s: tween(REST[k]), last: NaN, mid: P(cx, cy, G + h * 0.75) };
  }

  tree(74, 14, 14, 7); tree(14, 73, 13, 6.5);
  const items = BLOCKS.map(block);
  tree(139, 62, 13, 6.5); tree(62, 138, 12, 6);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) {
      const s = tval(it.s, now);
      if (s !== it.last) { it.last = s; it.draw(s); }
      if (!tdone(it.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const d = items.map((it) => Math.hypot(it.mid[0] - sx, (it.mid[1] - sy) * 1.3)), i = d.indexOf(Math.min(...d));
    return d[i] < 85 ? i : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const it of items) {
      const dd = Math.abs(it.k - a);
      tset(it.s, a < 0 ? REST[it.k] : dd === 0 ? UP : 7, now, from < 0 || it.k === from ? 0 : stag * (1 + (dd > 1 ? 1 : 0)));
      it.slab.sil.classList.toggle("hi", it.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : items[a].n + " offices";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "businesspark",
  means: "Three office blocks round a pond: the roof of the block under the pointer lifts to show its rooms, and the others follow a little.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[200, 110], [290, 150], [110, 150], null],
  mount,
});
