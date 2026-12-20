/**
 * Oyster farm: three tidal racks of mesh bags on a flat, a grower's shed on
 * stilts and a flat boat. The nearer the pointer comes to the racks the
 * further the tide falls, baring their legs, the boat settling with it; the
 * bags nearest the pointer lift off the rack. At rest the tide is half out,
 * one bag bright. The slider is how far the tide drops.
 *
 * The pattern: one level on a spring, and a field of parts above it.
 */
const { Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// the ground: a soft, uneven outline
const land = (cx, cy, rx, ry, b) => Array.from({ length: 72 }, (_, i) => {
  const a = (i / 72) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), w = 1 + 0.018 * Math.sin(3 * a + 1) + 0.014 * Math.sin(5 * a);
  return { u: cx + Math.sign(c) * Math.abs(c) ** 0.5 * (rx * w - b), v: cy + Math.sign(s) * Math.abs(s) ** 0.5 * (ry * w - b), nu: c, nv: s };
});
const HIGH = 15, MID = 10, RZ = 12, N = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let drop = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[6, 6, 0], [150, 122, -7], [152, 10, -7], [4, 120, -7], [24, 10, 56]], 200, 166);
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
  put(solid(g), prism(P, front, land(77, 64, 76, 62, 0), land(77, 64, 76, 62, 2), -7, 0));
  const sea = solid(g), shore = land(77, 64, 72, 58, 0), shoreIn = land(77, 64, 72, 58, 1.6);
  const rip = mk("g", {}, g);
  const wave = (x, y, n) => { const a = P(x, y, 0); return `M${a[0]} ${a[1]}` + "q4 -2.6 8 0t8 0".repeat(n); };
  path([[20, 92, 1], [34, 110, 1], [112, 112, 2], [122, 100, 1], [14, 74, 1], [46, 60, 1]].map((q) => wave(...q)).join(""), "nf lo", rip);

  // the shed on its stilts
  const stilts = path("", ""), SX = [[10, 12], [40, 12], [10, 46], [40, 46]];
  box(6, 8, 44, 54, 20, 22.5, 1);
  gable(11, 12, 39, 44, 22.5, 39, 53, 2.5);
  face([[19, 44, 22.5], [29, 44, 22.5], [29, 44, 36], [19, 44, 36]]);
  lines([[[24, 44, 22.5], [24, 44, 36]]]);
  face([[39, 20, 28], [39, 31, 28], [39, 31, 35], [39, 20, 35]]);
  lines([[[39, 25.5, 28], [39, 25.5, 35]], [[33, 10, 46], [33, 46, 46]]]);
  const ladder = path("", "nf");

  // the racks, far to near: legs, table, bags
  const racks = [16, 43, 70].map((y0) => {
    const legs = path("", ""), top = solid(g), bags = [];
    for (let i = 0; i < N; i++) { const x0 = 56 + i * 20.5, e = solid(g), net = path("", "nf lo"); bags.push({ e, net, x0, y0, cx: x0 + 9, cy: y0 + 7, z: spring(0) }); }
    return { y0, legs, top, bags };
  });
  const all = racks.flatMap((r) => r.bags), FAV = 5;

  // the boat, flat, with its bow to the right
  const boat = mk("g", {}, g), BO = [[36, 96], [84, 96], [100, 105], [84, 114], [36, 114]];
  const hullRing = (k, z) => BO.map(([x, y]) => P(66 + (x - 66) * k, 105 + (y - 105) * k, z));
  path(poly(HL.fillet(hull(hullRing(0.92, 0).concat(hullRing(1, 7))), Array(12).fill(2.5))), "sil", boat);
  path(poly(hullRing(0.9, 7)), "", boat);
  lines([[[40, 111, 4], [82, 111, 4]], [[50, 97.5, 7], [50, 112.5, 7]], [[56, 97.5, 7], [56, 112.5, 7]]], "nf lo", boat);
  cyl(72, 105, 5.5, 4, 11, boat);
  path([[70, 104], [74, 104], [72, 107]].map((q) => { const a = P(...q, 12); return `M${a[0] - 3} ${a[1]}a3 2.2 0 1 0 6 0a3 2.2 0 1 0 -6 0`; }).join(""), "", boat);
  box(32, 102, 37, 108, 2, 13, 1.2, 0.8, boat);

  const w = spring(MID);
  let last = NaN;
  const post = (x, y, z0, z1, t = 1.3) => { const a = P(x, y, z0), b = P(x, y, z1); return poly([[a[0] - t, a[1]], [b[0] - t, b[1]], [b[0] + t, b[1]], [a[0] + t, a[1]]]); };
  function draw() {
    const v = w.x;
    if (v !== last) {
      last = v;
      put(sea, prism(P, front, shore, shoreIn, 0, v));
      const up = P(0, 0, v)[1] - P(0, 0, 0)[1];
      rip.setAttribute("transform", `translate(0 ${up.toFixed(2)})`);
      boat.setAttribute("transform", `translate(0 ${(up * 0.96).toFixed(2)})`);
      stilts.setAttribute("d", SX.map(([x, y]) => post(x, y, v, 20, 1.8)).join(""));
      let d = open([P(45, 36, 22), P(47, 36, v)]) + open([P(45, 43, 22), P(47, 43, v)]);
      for (let z = v + 3; z < 20; z += 4) d += open([P(46, 36, z), P(46, 43, z)]);
      ladder.setAttribute("d", d);
      for (const r of racks) {
        let l = "";
        if (v < RZ - 1.5) for (const y of [r.y0 + 1, r.y0 + 13]) for (const x of [56, 83, 109, 136]) l += post(x, y, v, RZ - 1);
        r.legs.setAttribute("d", l);
        put(r.top, v < RZ ? form(54, r.y0 - 1, 138, r.y0 + 15, Math.max(v, RZ - 1.6), RZ, 1, 0.9) : { sil: "", crease: "" });
      }
    }
    for (const b of all) {
      const z0 = Math.max(v, RZ + b.z.x), z1 = RZ + 6 + b.z.x, x1 = b.x0 + 18, y1 = b.y0 + 14;
      put(b.e, form(b.x0, b.y0, x1, y1, z0, z1, 3, 1.4));
      const n = [];
      for (let i = 1; i < 5; i++) n.push(open([P(b.x0 + i * 3.6, b.y0 + 1.6, z1), P(b.x0 + i * 3.6, y1 - 1.6, z1)]));
      for (let i = 1; i < 4; i++) n.push(open([P(b.x0 + 1.6, b.y0 + i * 3.5, z1), P(x1 - 1.6, b.y0 + i * 3.5, z1)]));
      b.net.setAttribute("d", n.join(""));
    }
  }
  const B = register(stage, (dt) => {
    let m = stepS(w, dt);
    for (const b of all) m = stepS(b.z, dt) || m;
    draw();
    return m;
  });
  bag.add(B.unregister);
  const mids = all.map((b) => P(b.cx, b.cy, RZ + 6)), mid = P(96, 50, RZ);
  let at = null;
  function aim(p) {
    at = p;
    let best = FAV;
    if (p) all.forEach((_, i) => { if (Math.hypot(p[0] - mids[i][0], p[1] - mids[i][1]) < Math.hypot(p[0] - mids[best][0], p[1] - mids[best][1])) best = i; });
    const near = p ? clamp(1.25 - Math.hypot(p[0] - mid[0], p[1] - mid[1]) / 130, 0, 1) : 0;
    w.t = p ? HIGH - near * drop : MID;
    all.forEach((b, i) => {
      const q = p ? clamp(1 - Math.hypot(p[0] - mids[i][0], p[1] - mids[i][1]) / 85, 0, 1) : 0;
      b.z.t = p ? 13 * near * q * q : i % 3 === 2 ? 0.8 : 0;
      b.e.sil.classList.toggle("hi", i === best);
    });
    read.textContent = p ? Math.round(w.t * 10) + " cm" : "rest";
    B.wake();
  }
  aim(null); draw();
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { drop = v; aim(at); }, destroy: bag.dispose };
}

hairline({
  name: "oysterfarm",
  means: "An oyster farm: near the racks the tide falls away to bare their legs, the boat settling with it, and the closest mesh bags lift.",
  rules: [1, 3, 5, 6],
  range: [8, 13.5, 14.5],
  tour: [[254, 178], [170, 175], [290, 200], null],
  mount,
});
