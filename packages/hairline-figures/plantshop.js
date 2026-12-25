/**
 * Plant shop: four planters hang on cords from a rail under a wide window,
 * trailing over a potting bench; a ladder of shelves and a tall leafy plant
 * stand by the other wall. The planter the pointer comes to is let down on
 * its cord for watering, and the others follow, less with distance. At rest
 * they hang at uneven heights, one of them bright. The slider is how far they
 * come down.
 *
 * The pattern: a falloff along a row (terrain), one spring per planter; they
 * are picked by their cords' screen x, which never moves.
 */
const {
  Cam, circ, disposer, facing, fillet, fit, hull, lerp, mk, open, pointer,
  poly, prism, proj, put, rad, register, ringAt, rings, rrect, seg, solid,
  spring, stepS,
} = HL;

const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room: a slab and two back walls, and its few builders, all rounded and all opaque. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const wire = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  // a soft solid: the hull of balls [x, y, z, r]
  const loaf = (p, balls, cls = "sil") => line(p, poly(hull(balls.flatMap(([x, y, z, r]) => { const c = P(x, y, z); return circ(r * S, 28).map((q) => [c[0] + q.u, c[1] + q.v]); }))), cls);
  // a turned solid: its profile [r, z] from the foot up, smoothed, then its mouth
  const lathe = (p, x, y, prof, mouth = 1) => {
    const c = P(x, y, 0), up = P(x, y, 1)[1] - c[1], R = [];
    prof.forEach(([r, z], i) => { const q = prof[i + 1]; if (!q) R.push([r, z]); else for (let k = 0; k < 6; k++) { const t = k / 6, e = (1 - Math.cos(t * Math.PI)) / 2; R.push([lerp(r, q[0], e), lerp(z, q[1], t)]); } });
    const arc = ([r, z], a) => Array.from({ length: 13 }, (_, i) => { const t = a + (i / 12) * Math.PI; return [c[0] + r * S * Math.cos(t), c[1] + z * up + r * S * 0.5 * Math.sin(t)]; });
    const side = (s) => R.map(([r, z]) => [c[0] + s * r * S, c[1] + z * up]), top = R[R.length - 1];
    const el = line(p, poly([...arc(R[0], 0), ...side(-1), ...arc(top, Math.PI), ...side(1).reverse()]), "sil");
    if (mouth) line(p, poly(ringAt(P, disc(x, y, top[0] * 0.82), top[1])));
    return el;
  };
  // a leaf in the picture plane: from a, at an angle, so long and so wide, with its rib
  const leaf = (p, a, deg, len, w, cls = "") => {
    const c = Math.cos(rad(deg)) * S, s = -Math.sin(rad(deg)) * S, at = (u, v) => [a[0] + u * c - v * s, a[1] + u * s + v * c];
    const e = Array.from({ length: 9 }, (_, i) => i / 8), h = (t) => w * Math.sin(Math.PI * t ** 0.8);
    line(p, poly([...e.map((t) => at(t * len, h(t))), ...e.slice(1, -1).reverse().map((t) => at(t * len, -h(t)))]), cls);
    line(p, seg(at(len * 0.1, 0), at(len * 0.75, 0)));
  };
  const tuft = (p, x, y, z, degs, len, w) => degs.forEach((d, i) => leaf(p, P(x, y, z), d, len * (i % 2 ? 0.86 : 1), w));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 5).map((q) => P(q.u, q.v, z)));
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { P, g, line, wire, box, loaf, lathe, leaf, tuft, fy, top };
}

const XS = [42, 64, 86, 107], Y = 34, RAIL = 92, REST = [8, 1, 13, 4], FAV = 2, DROP = [44, 40, 42, 38], SHARE = [1, 0.7, 0.44, 0.24];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, wire, box, loaf, lathe, leaf, tuft, fy, top } = kit(svg, 1.7, 116, 102, 92);
  let reach = value;
  const pot = (p, x, y, z, r, h) => { lathe(p, x, y, [[r * 0.7, z], [r * 0.95, z + h * 0.72]], 0); lathe(p, x, y, [[r * 1.1, z + h * 0.72], [r * 1.1, z + h]]); };

  // the shop window in the back wall, and its sill
  line(g, fy(0, 18, 26, 110, 78, 2), "");
  line(g, [41, 64, 87].map((x) => seg(P(x, 0, 26), P(x, 0, 78))).join("") + seg(P(18, 0, 62), P(110, 0, 62)), "nf");
  box(g, 15, 0, 113, 6, 22, 26, 1, 0.6);

  // the shelves on the left wall, filled from the floor up
  for (const y of [10, 62]) box(g, 0, y, 15, y + 2.6, 0, 76, 0.8, 0.5);
  [2, 28, 54].forEach((z, k) => {
    box(g, 0, 10, 16, 64.6, z, z + 2.6, 1, 0.6);
    const t = z + 2.6;
    [20, 37, 54].forEach((y, i) => {
      pot(g, 9, y, t, 5, 8);
      const kind = (k * 2 + i) % 3;
      if (kind === 0) { loaf(g, [[9, y, t + 10, 3], [9, y, t + 16, 3]]); loaf(g, [[9, y + 4, t + 13, 1.2], [9, y + 4, t + 15, 1.2]]); wire(g, [[9, y, t + 9], [9, y, t + 18]]); }
      else if (kind === 1) tuft(g, 9, y, t + 8, [165, 15, 135, 45, 90], 10, 1.8);
      else for (const [a, b, r] of [[-3.4, 10.4, 3], [3.4, 10.4, 3], [0, 13.6, 3.6]]) loaf(g, [[9, y + a, t + b, r]]);
    });
  });

  // the big plant in its basket, leaves opening from the stem
  lathe(g, 18, 84, [[7, 0], [10, 6], [9, 15]]); wire(g, Array.from({ length: 13 }, (_, i) => { const a = rad(-45 + i * 15); return [18 + 9.6 * Math.cos(a), 84 + 9.6 * Math.sin(a), 8]; }));
  wire(g, [[18, 84, 14], [18, 84, 50]], "nf sil");
  for (const [z, d, l] of [[48, 90, 21], [44, 48, 20], [44, 132, 20], [36, 18, 20], [36, 162, 20], [26, -6, 17], [26, 186, 17], [30, 62, 17], [30, 118, 17]]) leaf(g, P(18, 84, z), d, l, 5.6, "sil");

  // the rail on its two arms
  for (const x of [28, 112]) box(g, x - 1.4, 0, x + 1.4, Y + 1, RAIL - 3, RAIL, 0.6, 0.4);
  loaf(g, [[25, Y, RAIL, 1.5], [115, Y, RAIL, 1.5]]);

  // a planter at cord length 0: ring, three cords, a round bowl, crown and trails
  const down = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const planters = XS.map((x, k) => {
    const cord = line(g, "", "nf sil"), p = mk("g", {}, g), z = RAIL - 18, r = k % 2 ? 8 : 9;
    line(p, [0.5, 2.6, 4.7].map((a) => seg(P(x, Y, RAIL), P(x + r * Math.cos(a), Y + r * Math.sin(a), z))).join(""), "nf");
    tuft(p, x, Y, z - 1, k % 2 ? [160, 20, 140, 40, 115, 65, 90] : [170, 10, 145, 35, 90], k % 2 ? 12 : 11, k % 2 ? 1.6 : 2.8);
    const sil = lathe(p, x, Y, [[3, z - 12], [r * 0.86, z - 7], [r, z]], 0);
    [[-0.9, 17, 1], [-0.35, 25, -1], [0.3, 20, 1], [0.9, 27, -1]].slice(k % 2 ? 1 : 0).forEach(([u, len, s], j) => {
      const L = len - (k * j) % 3 * 3, at = (t) => { const a = P(x, Y, z - 1 + 3 * Math.sin(Math.min(1, t * 4) * Math.PI) * 0.5 - t * L); return [a[0] + u * r * 1.7 * (1 + 0.1 * t) + Math.sin(t * 7 + j) * 1.4, a[1] + (1 - Math.abs(u)) * 7]; };
      line(p, open(Array.from({ length: 12 }, (_, i) => at(i / 11))), "nf");
      for (let i = 1; i <= 4; i++) leaf(p, at(i / 4.2), (i + j) % 2 ? -35 : 215, 4.8, 1.7);
      leaf(p, at(1), -90 + s * 10, 4.8, 1.7);
    });
    return { cord, p, sil, x, sx: P(x, Y, 50)[0], d: spring(REST[k]), last: NaN };
  });
  function draw(o, d) {
    o.p.setAttribute("transform", `translate(0 ${(d * down).toFixed(2)})`);
    o.cord.setAttribute("d", seg(P(o.x, Y, RAIL), P(o.x, Y, RAIL - d)));
  }

  // the potting bench: a low tray top with soil, pots and a trowel
  for (const [x, y] of [[52, 72], [104, 72], [52, 92], [104, 92]]) box(g, x - 1.8, y - 1.8, x + 1.8, y + 1.8, 0, 18, 0.7, 0.5);
  box(g, 50, 70, 106, 94, 5, 7.4, 1, 0.6); box(g, 48, 68, 108, 96, 17, 21, 1.6);
  for (const [x, n] of [[58, 3], [100, 1]]) for (let i = 0; i < n; i++) pot(g, x, 78, 21 + i * 4, 5.4, 8);
  tuft(g, 100, 78, 29, [160, 20, 130, 50, 90], 11, 2.4);
  line(g, top(21, 67, 73, 91, 91, 2), ""); loaf(g, [[74, 82, 20, 3], [80, 82, 22, 3.6], [86, 83, 20, 2.6]]);
  loaf(g, [[82, 80, 30, 1.2], [80, 82, 25, 1]]);

  const B = register(stage, (dt) => {
    let m = false;
    for (const o of planters) { if (stepS(o.d, dt)) m = true; if (o.d.x !== o.last) draw(o, o.last = o.d.x); }
    return m;
  });
  bag.add(B.unregister);

  function pick(p) {
    const act = p ? planters.reduce((a, o, i) => (Math.abs(p[0] - o.sx) < Math.abs(p[0] - planters[a].sx) ? i : a), 0) : FAV;
    planters.forEach((o, i) => {
      o.d.t = p ? 3 + DROP[i] * reach * SHARE[Math.abs(i - act)] : REST[i];
      o.sil.classList.toggle("hi", i === act);
    });
    read.textContent = p ? Math.round(planters[act].d.t * 2) + " cm" : "rest";
    B.wake();
  }
  pick(null);
  bag.add(pointer(stage, { move: pick, leave: () => pick(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "plantshop",
  means: "A plant shop cut open: the hanging planter nearest the pointer comes down on its cord, the others less.",
  rules: [1, 3, 5, 8],
  range: [0.35, 0.9, 1],
  tour: [[202, 110], [258, 130], [285, 150], null],
  mount,
});
