/**
 * Food delivery app: a giant phone lies on its back with the map standing on
 * its glass: a burger place with the burger on its roof, a winding route, and a
 * house under a map pin. The scooter rides the route to the point nearest the
 * pointer; the burger comes apart in layers as it leaves and the pin rises as
 * it nears. At rest the scooter, its box bright, is out on the road. The slider
 * is how far the burger and the pin open.
 *
 * The pattern: one part on a track, with the far ends answering its place.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The builders: boxes, rounds, extrusions, marks on a face. */
function kit(C) {
  const P = proj(C), front = facing(C);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1);
  const box = (p, ...a) => { const s = solid(p); put(s, boxD(...a)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const shell = (pts, r = 1.2) => { const h = hull(pts); return poly(fillet(h, Array(h.length).fill(r), 3)); };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  return { P, front, line, boxD, box, cyl, shell, fy, fx, top };
}

/** A street through corner points, its corners rounded by r: at(s) gives the place and the heading, near(x, y) the closest s. */
function route(pts, r) {
  const q = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const toward = (e) => { const l = Math.hypot(e[0] - b[0], e[1] - b[1]), k = Math.min(r, l / 2) / l; return [b[0] + (e[0] - b[0]) * k, b[1] + (e[1] - b[1]) * k]; };
    const u = toward(a), v = toward(c);
    for (let k = 0; k <= 10; k++) { const t = k / 10, w = 1 - t; q.push([0, 1].map((j) => w * w * u[j] + 2 * w * t * b[j] + t * t * v[j])); }
  }
  q.push(pts[pts.length - 1]);
  const len = [0];
  for (let i = 1; i < q.length; i++) len.push(len[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const L = len[len.length - 1];
  const at = (s) => {
    const d = clamp(s, 0, 1) * L;
    let i = 1;
    while (i < q.length - 1 && len[i] < d - 1e-6) i++;
    const t = (d - len[i - 1]) / (len[i] - len[i - 1] || 1), dx = q[i][0] - q[i - 1][0], dy = q[i][1] - q[i - 1][1];
    return { x: q[i - 1][0] + dx * t, y: q[i - 1][1] + dy * t, a: Math.atan2(dy, dx) };
  };
  const all = Array.from({ length: 161 }, (_, k) => at(k / 160));
  const near = (x, y) => all.reduce((m, p, k) => { const d = Math.hypot(p.x - x, p.y - y); return d < m[0] ? [d, k / 160] : m; }, [1e9, 0])[1];
  const side = (w) => all.map((p) => [p.x - Math.sin(p.a) * w, p.y + Math.cos(p.a) * w]);
  const ribbon = (w) => [...side(w), ...side(-w).reverse()];
  const from = (s0, s1) => Array.from({ length: 81 }, (_, k) => at(s0 + (s1 - s0) * k / 80)).map((p) => [p.x, p.y]);
  return { at, near, ribbon, from };
}

const ROAD = route([[30, 68], [78, 68], [112, 44], [164, 44]], 26);
const REST = 0.42, G = 8, K = 0.866, LAYERS = [[0, 3.6, 13, 0.12], [3.6, 5, 14.5, 0.4], [5, 8, 13, 0.65], [8, 9.2, 14.2, 0.9], [9.2, 18, 13.4, 1.3]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.52);
  fit(C, [[4, 4, 8], [4, 92, 0], [178, 4, 0], [174, 90, 0], [20, 10, 60], [156, 12, 62]], 200, 166);
  const { P, line, box, cyl, shell, fy, fx, top } = kit(C), g = mk("g", {}, svg);
  const flat = (pts, z = G) => pts.map(([x, y]) => P(x, y, z));

  // the phone and the map on its glass
  box(g, 0, 0, 180, 94, 0, G, 15, 1.6);
  line(g, top(G, 5, 5, 175, 89, 11), "");
  line(g, top(G, 8.5, 39, 11.5, 55, 1.5), "lo");
  for (const [a, b] of [[[64, 5.6], [64, 60]], [[64, 76], [64, 88.4]], [[122, 5.6], [122, 36]], [[122, 52], [122, 88.4]], [[16, 81], [174, 81]]]) line(g, seg(P(...a, G), P(...b, G)));
  box(g, 130, 58, 166, 76, G, G + 1.6, 3, 1);
  box(g, 72, 12, 112, 30, G, G + 1.6, 3, 1);
  for (const [x, y, r] of [[81, 20, 5.4], [93, 22, 6.4], [104, 19, 4.8]]) {
    cyl(g, x, y, 1, G + 1.6, G + 6, 0);
    const c = P(x, y, G + 10);
    line(g, poly(circ(r * C.S, 24).map((q) => [c[0] + q.u, c[1] + q.v])), "sil");
  }
  line(g, poly(flat(ROAD.ribbon(4.6))), "lo");
  line(g, open(flat(ROAD.from(0.01, 0.99))), "nf dash");

  // the burger place
  box(g, 16, 12, 56, 42, G, G + 24, 1.4);
  box(g, 14.5, 10.5, 57.5, 43.5, G + 24, G + 27, 1.8, 1.2);
  line(g, fy(42, 20, G + 0.5, 29, G + 14), "");
  line(g, fy(42, 33, G + 4, 52, G + 14), "");
  line(g, fx(56, 17, G + 5, 37, G + 18), "");
  line(g, seg(P(56, 27, G + 5), P(56, 27, G + 18)));
  line(g, shell([P(17, 42, G + 22), P(55, 42, G + 22), P(17, 50, G + 16.5), P(55, 50, G + 16.5), P(17, 50, G + 14), P(55, 50, G + 14)], 1), "sil");
  line(g, seg(P(17.6, 50, G + 16.5), P(54.6, 50, G + 16.5)));
  for (let k = 1; k < 6; k++) line(g, open([P(17 + k * 6.33, 42.3, G + 21.8), P(17 + k * 6.33, 50, G + 16.5), P(17 + k * 6.33, 50, G + 14.4)]));
  const BZ = G + 27, layers = LAYERS.map(([z0, z1, r, k], i) => {
    const b = mk("g", {}, g);
    if (i < 4) cyl(b, 36, 27, r, BZ + z0, BZ + z1, i === 1 || i === 3 ? 0 : 1);
    else {
      const ring = (q, z) => ringAt(P, disc(36, 27, q, 40), z);
      line(b, poly(hull([[1, 0], [1.02, 0.25], [0.93, 0.5], [0.74, 0.75], [0.45, 0.94], [0.1, 1]].flatMap(([q, z]) => ring(r * q, BZ + z0 + (z1 - z0) * z)))), "sil");
      for (const [x, y, z] of [[36, 34, 7.2], [43, 30, 6.8], [31, 36, 5.6], [39, 25, 8.6], [44, 35, 4.2]]) line(b, seg(P(x - 0.9, y, BZ + z0 + z), P(x + 0.9, y - 0.6, BZ + z0 + z)), "nf");
    }
    return { g: b, k };
  });

  // the house, and the pin over it
  box(g, 137, 12, 163, 32, G, G + 14, 1);
  line(g, fy(32, 146, G + 0.5, 153, G + 10), "");
  line(g, fx(163, 18, G + 4, 27, G + 11), "");
  line(g, shell([[134.5, 10, 13], [134.5, 34, 13], [165.5, 10, 13], [165.5, 34, 13], [134.5, 22, 25], [165.5, 22, 25]].map(([x, y, z]) => P(x, y, G + z)), 1.2), "sil");
  line(g, open([P(135.6, 22, G + 24.6), P(165, 22, G + 24.6), P(165, 33, G + 13.8)]));
  const pin = mk("g", {}, g), tip = P(150, 22, G + 27), pc = [tip[0], tip[1] - 22];
  line(pin, poly(Array.from({ length: 41 }, (_, k) => { const a = (150 + k * 6) * Math.PI / 180; return [pc[0] + 11.5 * Math.cos(a), pc[1] + 11.5 * Math.sin(a)]; }).concat([[tip[0] + 1, tip[1] - 0.6], [tip[0] - 1, tip[1] - 0.6]])), "sil");
  line(pin, poly(circ(4.4, 24).map((q) => [pc[0] + q.u, pc[1] + q.v])), "");

  // the scooter: convex pieces along its own length u, width v
  const bike = mk("g", {}, svg);
  const PIECES = [
    { w: [-1.6, 1.6], c: [-12, 5.4, 5.4] }, { w: [-1.6, 1.6], c: [13, 5.4, 5.4] },
    { w: [-3.6, 3.6], p: [[-18, 10], [-17, 16], [-3, 17], [0, 7], [-6, 5.5], [-13, 8]] },
    { w: [-4, 4], p: [[-4, 5], [-4, 8], [9, 8], [10, 5]] },
    { w: [-1.6, 1.6], p: [[7, 11], [9, 14], [18, 12.4], [18.5, 9.6], [12, 11.4]] },
    { w: [-4.4, 4.4], p: [[8, 6], [5, 24], [8, 25.5], [12.5, 9], [11, 6]] },
    { w: [-7, 7], p: [[4, 25], [4, 27.4], [6.6, 27.4], [6.6, 25]] },
    { w: [-2.4, 2.4], p: [[6, 23.6], [6, 29], [10, 28.6], [10.4, 24.4]] },
    { w: [-3.4, 3.4], p: [[-9, 17], [-8, 19.6], [0, 19.6], [1, 17]] },
    { w: [-7, 7], p: [[-22, 18], [-22, 33], [-8, 33], [-8, 18]], lid: 1 },
  ].map((q) => ({ ...q, p: q.p || circ(q.c[2], 22).map((s) => [q.c[0] + s.u, q.c[1] + s.v]), el: line(bike, "", "sil"), face: line(bike, "") }));
  PIECES[9].el.classList.add("hi");

  const pos = spring(REST);
  let last = NaN;
  function draw(s) {
    if (s === last) return;
    last = s;
    const { x, y, a } = ROAD.at(0.09 + 0.82 * s), c = Math.cos(a), n = Math.sin(a), W = (u, v, z) => P(x + u * c - v * n, y + u * n + v * c, G + z);
    for (const q of PIECES) {
      const [v0, v1] = q.w;
      q.el.setAttribute("d", shell(q.p.flatMap(([u, z]) => [W(u, v0, z), W(u, v1, z)]), 1));
      if (q.c) q.face.setAttribute("d", poly(circ(2, 14).map((o) => W(q.c[0] + o.u, v1, q.c[1] + o.v))));
      if (q.lid) q.face.setAttribute("d", open([W(-21, 6.6, 32.4), W(-8.4, 6.6, 32.4), W(-8.4, -6, 32.4)]) + open([W(-21.4, 7, 28.6), W(-8, 7, 28.6), W(-8, -6.4, 28.6)]));
    }
    for (const l of layers) l.g.setAttribute("transform", `translate(0 ${(-l.k * reach * s * 14 * K).toFixed(2)})`);
    pin.setAttribute("transform", `translate(0 ${(-reach * s * 14).toFixed(2)})`);
  }
  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(pos.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    pos.t = p ? clamp((ROAD.near(...unproj(C, p[0], p[1], G + 8)) - 0.09) / 0.82, 0, 1) : REST;
    read.textContent = p ? Math.round((1 - pos.t) * 18) + " min" : "rest";
    B.wake();
  }
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "fooddeliveryapp",
  means: "Food delivery on a giant phone: the scooter rides the route to the pointer, from the burger place to the pin over the house.",
  rules: [1, 3, 4, 8],
  range: [0.3, 1, 1.2],
  tour: [[100, 154], [190, 195], [268, 218], null],
  mount,
});
