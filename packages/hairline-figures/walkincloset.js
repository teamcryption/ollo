/**
 * Walk-in closet: dresses and shirts hang along one wall, heels stand on
 * shelves along the other, and an island of six drawers stands in the middle
 * with a handbag on it. The drawer nearest the pointer slides out furthest and
 * the rest follow by distance, while the clothes part on their rails. At rest one top drawer is ajar, bright. The
 * slider is how far the drawers run.
 *
 * The pattern: a falloff over a small grid, one spring per drawer; the hit is
 * on the drawers' shut faces, which never move.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, flatDot, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room: a slab with two back walls, and the few builders everything in it is made with. */
function kit(svg, S, W, D, H, cy = 166, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H]], 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, 0.3 * Math.min(x1 - x0, y1 - y0)));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a round that tapers, and a round ended bar between two world points
  const cone = (p, x, y, r0, r1, z0, z1) => line(p, poly(hull(ringAt(P, disc(x, y, r0), z0).concat(ringAt(P, disc(x, y, r1), z1)))), "sil");
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 20).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (p, a, b, r, cls = "sil") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  // flat shapes on the planes y = y and x = x, and on a top
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  const shape = (pts, r = 2) => poly(fillet(pts.map((q) => P(...q)), Array(pts.length).fill(r), 4));
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, line, box, cyl, cone, pill, fy, fx, top, shape };
}

const X0 = 32, X1 = 88, Y0 = 42, Y1 = 64, TOP = 34, CW = 27, RH = 9.6;
const REST = [0, 1, 0, 3, 8, 1.5], RUN = 23;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, box, cyl, pill, fy, top, shape } = kit(svg, 1.82, 108, 98, 88);
  let reach = value, over = null;

  // the hanging wall: garments face the near end of the rail, far one first
  const clothes = [];
  const hung = (y, i) => { const c = { i, y, g: mk("g", {}, g), s: spring(0), last: 0 }; clothes.push(c); return c.g; };
  const dress = (i, y, z, l, w) => {
    const g = hung(y, i);
    line(g, shape([[7.5, y, z], [9.5, y, z], [13.5 + w, y, z - 3], [13, y, z - l * 0.45], [15.5 + w, y, z - l], [2, y, z - l], [4.4, y, z - l * 0.45], [3, y, z - 3]], 3), "");
    line(g, open([P(8.5, y, z), P(8.5, y, z + 2.6)]), "nf");
  };
  const shirt = (i, y, z, l) => {
    const g = hung(y, i);
    line(g, shape([[7, y, z], [10, y, z], [16, y, z - 3.5], [16, y, z - l], [2, y, z - l], [2, y, z - 3.5]], 3), "");
    line(g, open([P(8.5, y, z), P(8.5, y, z + 2.6)]), "nf");
  };
  box(g, 0, 2, 18, 4, 0, 66, 0.6);
  for (let i = 0; i < 7; i++) dress(i, 8 + i * 5.6, 60, [44, 38, 46, 40, 47, 37, 45][i], [1, 0, 2, 0, 1, 1, 0][i]);
  line(g, seg(P(8.5, 4, 62.6), P(8.5, 47, 62.6)), "nf sil");
  box(g, 0, 47, 18, 49, 0, 66, 0.6);
  for (let i = 0; i < 7; i++) shirt(i, 53.4 + i * 5.6, 28, 22);
  line(g, seg(P(8.5, 49, 30.6), P(8.5, 92, 30.6)), "nf sil");
  box(g, 0, 49, 18, 92, 33, 35, 0.6);
  for (let i = 0; i < 7; i++) shirt(i, 53.4 + i * 5.6, 60, [23, 21, 23, 20, 23, 22, 23][i]);
  line(g, seg(P(8.5, 49, 62.6), P(8.5, 92, 62.6)), "nf sil");
  box(g, 0, 92, 18, 94, 0, 66, 0.6);
  box(g, 0, 2, 18, 94, 66, 68, 0.6);
  // hat boxes along the top
  for (const [y, r, h] of [[14, 7, 9], [32, 8, 12], [80, 7.5, 10]]) { cyl(g, 9, y, r, 68, 68 + h); cyl(g, 9, y, r + 0.7, 68 + h - 3, 68 + h); }
  box(g, 3, 48, 16, 66, 68, 77);

  // the shoe wall: a case of heels, every pair in profile
  box(g, 26, 0, 28, 14, 0, 72, 0.6);
  for (let s = 0; s < 4; s++) {
    const z = 4 + s * 18;
    box(g, 28, 0, 102, 14, z - 2, z, 0.6);
    for (let i = 0; i < 4 && s < 3; i++) {
      const x = 33 + i * 17.4;
      for (const [o, y] of [[0, 10]]) line(g, shape([[x + o, y, z], [x + o + 1, y, z], [x + o + 1.6, y, z + 4], [x + o + 7, y, z + 0.1], [x + o + 13, y, z], [x + o + 12.4, y, z + 2.4], [x + o + 7, y, z + 3.6], [x + o + 2, y, z + 9], [x + o - 0.6, y, z + 10]], 1.2), "");
    }
  }
  box(g, 102, 0, 104, 14, 0, 62, 0.6);
  for (const [x, w] of [[33, 16], [56, 18], [82, 15]]) {
    line(g, open(Array.from({ length: 13 }, (_, i) => { const a = i * Math.PI / 12; return P(x + w / 2 + w * 0.28 * Math.cos(a), 8, 68 + 6 * Math.sin(a)); })), "nf sil");
    box(g, x, 4, x + w, 12, 58, 68, 2);
  }

  // the island and its drawers: lower rows first, far column first
  line(g, top(0, 24, 34, 98, 92, 6));
  box(g, X0, Y0, X1, Y1, 0, TOP - 2);
  const drawers = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    const x = X0 + 1 + c * CW, z = 1.4 + r * (RH + 0.6), k = r * 2 + c;
    drawers.push({ x, z, at: P(x + CW / 2, Y1, z + RH / 2), g: mk("g", {}, g), s: spring(REST[k]), last: NaN });
  }
  for (const d of drawers) { d.b = solid(d.g); d.in = line(d.g, "", ""); d.fold = line(d.g, ""); d.f = solid(d.g); d.h = line(d.g, "", "nf"); }
  const lid = mk("g", {}, g);
  box(lid, X0 - 1.5, Y0 - 1.5, X1 + 1.5, Y1 + 1.5, TOP - 2, TOP, 2, 1);
  // a handbag and a jewellery dish on it
  line(lid, open(Array.from({ length: 13 }, (_, i) => { const a = i * Math.PI / 12; return P(48 + 5 * Math.cos(a), 52, TOP + 11 + 8 * Math.sin(a)); })), "nf sil");
  box(lid, 39, 48, 57, 56, TOP, TOP + 12, 3);
  line(lid, shape([[40, 56, TOP + 11.4], [56, 56, TOP + 11.4], [48, 56, TOP + 4]], 3));
  cyl(lid, 74, 53, 6, TOP, TOP + 2.4, 1.2);
  pill(lid, [74, 53, TOP + 3], [74, 53, TOP + 3], 1.5);
  const front = HL.facing(C);

  function draw(d) {
    const y = Y1 + d.last, [a, b] = rings(d.x + 1, Y1 - 1, d.x + CW - 1, y + 1, 0.6, 0.4), [e, f] = rings(d.x + 0.4, y - 0.4, d.x + CW - 0.4, y + 1.6, 0.8, 0.5);
    const open2 = d.last > 2.4;
    put(d.b, prism(P, front, a, b, d.z + 1, d.z + RH - 1));
    d.in.setAttribute("d", open2 ? top(d.z + RH - 1, d.x + 2.4, Y1, d.x + CW - 2.4, y - 1, 0.6) : "");
    d.fold.setAttribute("d", open2 ? [8.6, 14, 19.4].map((u) => seg(P(d.x + u, Y1 + 0.6, d.z + RH - 1), P(d.x + u, y - 1.6, d.z + RH - 1))).join("") : "");
    put(d.f, prism(P, front, e, f, d.z, d.z + RH));
    d.h.setAttribute("d", seg(P(d.x + CW / 2 - 4, y + 1.6, d.z + RH * 0.6), P(d.x + CW / 2 + 4, y + 1.6, d.z + RH * 0.6)));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const d of drawers) {
      if (stepS(d.s, dt)) m = true;
      if (d.s.x !== d.last) { d.last = d.s.x; draw(d); }
    }
    for (const c of clothes) {
      if (stepS(c.s, dt)) m = true;
      if (c.s.x === c.last) continue;
      c.last = c.s.x;
      const a = P(0, 0, 0), b = P(0, c.last, 0);
      c.g.setAttribute("transform", `translate(${(b[0] - a[0]).toFixed(2)} ${(b[1] - a[1]).toFixed(2)})`);
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    over = p;
    let k = -1;
    const far = (c) => Math.hypot(p[0] - c.at[0], (p[1] - c.at[1]) * 1.6);
    if (p) drawers.forEach((d, i) => { if (k < 0 || far(d) < far(drawers[k])) k = i; });
    drawers.forEach((d, i) => {
      // lower drawers run further, so a deep one still shows under a shallow one
      d.s.t = p ? RUN * reach * Math.max(0.22, 1 - Math.hypot((d.x - drawers[k].x) * 0.8, (d.z - drawers[k].z) * 2) / 44) : REST[i];
      d.f.sil.classList.toggle("hi", i === (p ? k : 4));
    });
    // the clothes part on their rails, where the pointer stands along the island
    const cut = p ? clamp(Math.round((290 - p[0]) / 26), 2, 5) : 0;
    for (const c of clothes) c.s.t = p ? (c.i < cut ? -c.i * 3 - 1.4 : (6 - c.i) * 3 + 1.6) : 0;
    read.textContent = p ? Math.round(drawers[k].s.t * 2) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "walkincloset",
  means: "A walk-in closet: the island's drawers slide out, the one at the pointer furthest, and the clothes part on their rails.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.15],
  tour: [[150, 214], [201, 214], [190, 236], null],
  mount,
});
