/**
 * Backstage dressing room: a bulb mirror over a dressing table on one wall, a
 * folding screen with a robe thrown over it, and a costume rail on castors
 * along the other wall: a ball gown, a tailcoat, a tutu, a cape. The pointer
 * rolls the rail along the floor and the costumes swing as it goes. At rest
 * the rail stands by the corner, the ball gown bright. The slider is how far
 * it may roll.
 *
 * The pattern: one continuous value, a spring drawn by the pointer, and a
 * second spring for the swing; the hit is on the rail's upright plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, r2, rings, rrect, seg, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The scene's slab, its two back walls when H is given, and the few builders. X(x), Y(y), Z(z) are the flat planes. */
function kit(svg, S, W, D, H, top = H, T = 4) {
  const C = Cam(45, 0.5, S), t = H ? T : 0;
  fit(C, [[-t, D, -4], [W, -t, -4], [W, D, -4], [-t, -t, top], [-t, D, H], [W, -t, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
  const path = (M, ...pts) => open(pts.map((q) => M(q[0], q[1])));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a round bar between two world points
  const rod = (p, a, b, r = 0.8, cls = "sil") => line(p, poly(hull([a, b].flatMap((q) => { const c = P(...q); return circ(r * S, 12).map((k) => [c[0] + k.u, c[1] + k.v]); }))), cls);
  // a flat outline given a thickness: each edge from the near copy or the far one, by the side it faces
  const slab = (p, Mn, Mf, pts, r = 2) => {
    const at = (M) => fillet(pts.map((q) => M(q[0], q[1])), pts.map(() => r), 4);
    const a = at(Mn), b = at(Mf), v = [a[0][0] - b[0][0], a[0][1] - b[0][1]];
    const area = a.reduce((s, q, i) => { const n = a[(i + 1) % a.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0);
    let crease = "";
    const out = a.flatMap((q, i) => {
      const j = (i + 1) % a.length, n = ((a[j][1] - q[1]) * v[0] - (a[j][0] - q[0]) * v[1]) * Math.sign(area);
      if (n > 0) return [q, a[j]];
      crease += seg(q, a[j]);
      return [b[i], b[j]];
    }), s = solid(p);
    put(s, { sil: poly(out), crease });
    return s;
  };
  box(g, -t, -t, W, D, -4, 0, 3, 1.4);
  if (H) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  // the pointer on an upright plane: [y, z] on x = x, or [x, z] on y = y
  const o = P(0, 0, 0), kx = P(1, 0, 0)[0] - o[0], ky = P(1, 0, 0)[1] - o[1], kz = o[1] - P(0, 0, 1)[1];
  const onX = (p, x) => { const y = x - (p[0] - o[0]) / kx; return [y, (o[1] + (x + y) * ky - p[1]) / kz]; };
  // slides a group by a world offset
  const move = (el, x, y, z) => { const q = P(x, y, z); el.setAttribute("transform", `translate(${r2(q[0] - o[0])} ${r2(q[1] - o[1])})`); };
  return { P, g, X, Y, line, rect, oval, path, box, cyl, rod, slab, onX, move };
}

const RX = 24, TOP = 62, LEN = 52, REST = 10;
/** Half outlines, from the collar round to the hem, as [half width, drop from the rail]. */
const CUT = [
  { y: 6, t: [[3, -5], [9, -7], [13, -30], [15, -50]] },
  { y: 18, t: [[4, -5], [9, -7], [14, -27], [10, -28], [8, -16], [7.4, -28], [9, -50], [3, -50]] },
  { y: 31, t: [[4, -5], [6.4, -8], [4.6, -20], [17, -24], [15, -31], [6, -28]] },
  { y: 46, t: [[4, -5], [7, -8], [4.6, -20], [12, -32], [18, -54]] },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, X, Y, line, rect, oval, path, box, cyl, rod, slab, onX, move } = kit(svg, 1.74, 116, 112, 80);
  let reach = value, over = null;

  // the bulb mirror, and the dressing table under it
  const W = Y(0);
  line(g, rect(W, 35, 30, 77, 72, 4), "sil"); line(g, rect(W, 41, 33, 71, 66, 2), "");
  line(g, path(W, [47, 44], [58, 60]) + path(W, [52, 42], [60, 54]));
  for (let i = 0; i < 5; i++) for (const [u, v] of [[38, 36 + i * 7.6], [74, 36 + i * 7.6], ...(i && i < 4 ? [[38 + i * 9, 69]] : [])]) line(g, oval(W, u, v, 1.9), "");
  box(g, 36, 2, 46, 20, 0, 24, 1.2, 0.8); box(g, 68, 2, 78, 20, 0, 24, 1.2, 0.8);
  for (const z of [4, 11, 18]) for (const x of [36, 68]) line(g, rect(Y(20), x + 1.6, z - 2, x + 8.4, z + 3.4));
  box(g, 33, 0, 81, 22, 24, 27, 1.6, 1);
  cyl(g, 42, 9, 2.6, 27, 33, 0.6); cyl(g, 48, 13, 1.8, 27, 31, 0.5); cyl(g, 72, 10, 3.4, 27, 29.6, 0.8);
  // the stool, round and buttoned
  for (const [x, y] of [[53, 32], [61, 32], [57, 41]]) rod(g, [x, y, 0.6], [x, y, 13], 0.9);
  cyl(g, 57, 36, 8, 13, 18, 1.6);

  // the folding screen past the table, a robe thrown over it
  const zig = [[92, 29], [103, 25], [106, 12], [114, 4]];
  for (let i = 0; i < 3; i++) {
    const [a, b] = [zig[i], zig[i + 1]], M = (t, z) => P(lerp(a[0], b[0], t), lerp(a[1], b[1], t), z);
    const pts = [M(0, 0), M(1, 0), M(1, 54), ...[0.8, 0.5, 0.2].map((t) => M(t, 54 + 5 * Math.sin(t * Math.PI))), M(0, 54)];
    line(g, poly(fillet(pts, pts.map(() => 1), 3)), "sil");
    line(g, poly([M(0.16, 5), M(0.84, 5), M(0.84, 52), M(0.16, 52)]) + seg(M(0.16, 20), M(0.84, 20)));
    if (i === 1) {
      const robe = [M(0.1, 56.6), M(0.5, 59.6), M(0.9, 56.6), M(0.94, 22), M(0.6, 19), M(0.3, 21), M(0.04, 18)];
      line(g, poly(fillet(robe, robe.map(() => 2.4), 4)), "sil"); line(g, open([M(0.34, 54), M(0.3, 24)]) + open([M(0.66, 54), M(0.64, 22)]));
    }
  }

  // a trunk for the props with a top hat on it
  box(g, 84, 72, 108, 92, 0, 15, 1.6, 1); line(g, path(Y(92), [86, 10.5], [106, 10.5]) + rect(Y(92), 94, 8.6, 98, 12.4));
  line(g, path(X(108), [74, 10.5], [90, 10.5]));
  cyl(g, 96, 82, 8, 15, 16.2, 0); cyl(g, 96, 82, 4.8, 16.2, 25, 0.8);

  // the rail, drawn with its far end at y = 0 and rolled along the wall
  const r = mk("g", {}, g);
  const end = (y) => {
    for (const x of [RX - 9, RX + 9]) rod(r, [x, y, 1.8], [x + 1, y, 1.8], 1.5);
    rod(r, [RX - 10, y, 4.4], [RX + 10, y, 4.4], 1.1); rod(r, [RX, y, 4.4], [RX, y, TOP], 1);
  };
  end(0);
  rod(r, [RX, 0, 4.4], [RX, LEN, 4.4], 1);
  rod(r, [RX, 0, TOP], [RX, LEN, TOP], 1);
  const items = CUT.map(({ y, t }, i) => {
    const e = mk("g", {}, r);
    const s = solid(e), trim = line(e, ""), hook = line(e, "", "nf");
    return { y, i, s, trim, hook, pts: t.concat(t.slice().reverse().map(([u, z]) => [-u, z])).concat([[0, -8.5]]) };
  });
  end(LEN);

  let drawn = NaN, sway = NaN;
  function dress(it, a) {
    // each costume hangs from its hook and leans along the rail
    const lean = (dy) => (u, z) => P(RX + u, it.y + dy - z * a * -0.018, TOP + z), M = lean(1.1), L = (...q) => path(M, ...q);
    const s = slab(it.s.g, M, lean(-1.1), it.pts, 2.2);
    it.s.sil.setAttribute("d", s.sil.getAttribute("d")); it.s.cr.setAttribute("d", s.cr.getAttribute("d")); s.g.remove();
    it.hook.setAttribute("d", path(lean(0), [0, -8], [0, -3], [1.6, -0.4], [0, 1.6], [-1.6, 0]));
    it.trim.setAttribute("d", [
      () => L([0, -9], [0, -49]) + L([4, -10], [7, -49]) + L([-4, -10], [-7, -49]),
      () => L([0, -9], [0, -27]) + L([-7.4, -28], [7.4, -28]) + L([-4, -5], [0, -18], [4, -5]),
      () => L([-4.6, -20], [4.6, -20]) + [-10, -5, 0, 5, 10].map((u) => L([u * 0.4, -21], [u, -27])).join(""),
      () => L([-4.6, -20], [0, -22], [4.6, -20]) + L([-2, -23], [-7, -52]) + L([2, -23], [7, -52]) + L([-14.4, -44], [-7, -41], [0, -44], [7, -41], [14.4, -44]),
    ][it.i]());
  }
  const y = spring(REST), sw = spring(0);
  const B = register(stage, (dt) => {
    const m = stepS(y, dt);
    sw.t = m ? clamp((y.t - y.x) / 4, -6, 6) : 0;
    const n = stepS(sw, dt);
    if (y.x !== drawn) { drawn = y.x; move(r, 0, drawn, 0); }
    if (sw.x !== sway) { sway = sw.x; for (const it of items) dress(it, sway); }
    return m || n;
  });
  bag.add(B.unregister);
  items[3].s.sil.classList.add("hi");
  function aim(p) {
    over = p;
    y.t = p ? clamp(onX(p, RX)[0] - LEN / 2, 4, REST + reach) : REST;
    read.textContent = p ? Math.round((y.t - 4) * 3) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "dressingroomstar",
  means: "A backstage dressing room with a bulb mirror: the costume rail rolls along after the pointer, the gowns swinging.",
  rules: [1, 3, 5, 8],
  range: [18, 42, 46],
  tour: [[160, 157], [124, 175], [116, 179], null],
  mount,
});
