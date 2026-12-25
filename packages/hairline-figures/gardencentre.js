/**
 * Garden centre: a glasshouse of two gabled bays, open at the front over its
 * benches of young plants, and a yard before it with a loaded trolley, a
 * stepped stand of pots, a clipped tree and a stack of terracotta. The roof's
 * vents are hinged under each ridge: the one nearest the pointer opens wide
 * to let the heat out, the rest less with distance. At rest one stands open,
 * bright. The slider is how far they open.
 *
 * The pattern: a falloff over a field (terrain), one spring per vent; the hit
 * is the nearest vent shut, measured to points that never move.
 */
const {
  Cam, circ, disposer, facing, fit, hull, lerp, mk, open, pointer, poly, prism,
  proj, put, rad, register, ringAt, rings, seg, solid, spring, stepS,
} = HL;

const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The ground: a slab, and the few builders everything on it is made with, all rounded and all opaque. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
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
  // the slab
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  return { C, P, front, g, line, box, loaf, lathe, tuft };
}

const X0 = 4, BAY = 53, Y0 = 2, Y1 = 50, EAVE = 46, RISE = 22, NV = 2, FAV = 3, WIDE = 58;
const REST = [5, 2, 3, 20];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, box, loaf, lathe, tuft } = kit(svg, 1.9, 116, 106, 72);
  let reach = value;
  const ridge = EAVE + RISE, X2 = X0 + 2 * BAY;
  const pot = (p, x, y, z, r, h) => { lathe(p, x, y, [[r * 0.7, z], [r * 0.95, z + h * 0.72]], 0); lathe(p, x, y, [[r * 1.1, z + h * 0.72], [r * 1.1, z + h]]); };
  const bush = (p, x, y, z, r) => { const c = P(x, y, z), b = (k) => poly(circ(1, 72).map((q, i) => { const m = r * k * C.S * (0.95 + 0.07 * Math.abs(Math.sin((i / 72) * Math.PI * 14))); return [c[0] + q.u * m, c[1] + q.v * m]; })); line(p, b(1), "sil"); line(p, b(0.62)); };
  const flower = (p, x, y, z, hs) => { for (const [a, h] of hs) { line(p, seg(P(x, y, z), P(x + a, y - a, z + h)), "nf sil"); const c = P(x + a, y - a, z + h); line(p, poly(circ(1, 30).map((q, i) => { const m = 4.6 * (0.72 + 0.4 * Math.abs(Math.sin((i / 30) * Math.PI * 5))); return [c[0] + q.u * m, c[1] + q.v * m]; })), "sil"); line(p, poly(circ(1.4, 12).map((q) => [c[0] + q.u, c[1] + q.v]))); } };

  // the glazed back and side walls, seen through the open front
  line(g, poly([P(X0, Y0, 0), P(X2, Y0, 0), P(X2, Y0, EAVE), P(X0, Y0, EAVE)]), "sil"); line(g, poly([P(X0, Y0, 0), P(X0, Y1, 0), P(X0, Y1, EAVE), P(X0, Y0, EAVE)]), "sil");
  line(g, [1, 2, 3, 4, 5, 6, 7].map((i) => seg(P(X0 + i * 13.25, Y0, 0), P(X0 + i * 13.25, Y0, EAVE))).join("") + [1, 2, 3].map((i) => seg(P(X0, Y0 + i * 12, 0), P(X0, Y0 + i * 12, EAVE))).join(""));
  // benches of young plants inside
  for (const x of [10, 62]) {
    for (const [a, b] of [[3, 27], [39, 27], [3, 43], [39, 43]]) box(g, x + a - 1, b - 1, x + a + 1, b + 1, 0, 11, 0.5, 0.4);
    box(g, x, 24, x + 42, 46, 11, 15, 1.2);
    for (const y of [30, 40]) for (let i = 0; i < 3; i++) { pot(g, x + 7 + i * 14, y, 15, 4, 6); tuft(g, x + 7 + i * 14, y, 20, [165, 15, 130, 50, 90], 8.4, 1.9); }
  }
  // the posts and the gutter
  for (const x of [X0, X0 + BAY, X2]) box(g, x - 1.4, Y1 - 1.4, x + 1.4, Y1 + 1.4, 0, EAVE, 0.6, 0.4);
  box(g, X2 - 1.4, Y0 - 1.4, X2 + 1.4, Y0 + 1.4, 0, EAVE, 0.6, 0.4);

  // two bays, far one first: both slopes, glazing bars, vents, then the gable
  const L = Math.hypot(BAY / 2, RISE), dx = BAY / 2 / L, dz = -RISE / L, vents = [];
  for (const k of [0, 1]) {
    const a = X0 + k * BAY, m = a + BAY / 2, b = a + BAY, on = (t, y) => P(m + dx * L * t, y, ridge + dz * L * t);
    line(g, poly([P(a, Y0 - 1, EAVE), P(m, Y0 - 1, ridge), P(m, Y1 + 1, ridge), P(a, Y1 + 1, EAVE)]), "sil");
    line(g, poly([on(0, Y0 - 1), on(1, Y0 - 1), on(1, Y1 + 1), on(0, Y1 + 1)]), "sil");
    line(g, [1, 2, 3, 4, 5].map((i) => seg(on(0, Y0 + i * 8), on(1, Y0 + i * 8))).join("") + seg(on(0.72, Y0), on(0.72, Y1)));
    line(g, poly([P(a, Y1 + 1, EAVE), P(m, Y1 + 1, ridge), P(b, Y1 + 1, EAVE)]), "sil");
    line(g, [1, 2, 3, 4, 5, 6, 7].map((i) => { const x = a + (i * BAY) / 8; return seg(P(x, Y1 + 1, EAVE), P(x, Y1 + 1, ridge - (Math.abs(x - m) / (BAY / 2)) * RISE)); }).join(""));
    box(g, a - 1, Y1 - 0.5, b + 1, Y1 + 2.5, EAVE - 3, EAVE, 0.6, 0.5);
    for (let j = 0; j < NV; j++) {
      const y0 = Y0 + 1 + j * 23.6, y1 = y0 + 22.4, p = mk("g", {}, g);
      line(p, poly([on(0.04, y0), on(0.86, y0), on(0.86, y1), on(0.04, y1)]), "nf");
      vents.push({ k, j, m, y0, y1, p, stay: line(p, "", "nf sil"), sil: line(p, "", "sil"), bars: line(p, ""), at: on(0.45, (y0 + y1) / 2), a: spring(REST[k * NV + j]), last: NaN });
    }
  }
  function draw(v, d) {
    const c = Math.cos(rad(d)), s = Math.sin(rad(d)), V = 0.82 * L, h = [v.m + dx * L * 0.04, ridge + dz * L * 0.04 + 0.6];
    const at = (t, y) => P(h[0] + V * t * (dx * c - dz * s), y, h[1] + V * t * (dz * c + dx * s)), n = (v.y0 + v.y1) / 2;
    v.sil.setAttribute("d", poly([at(0, v.y0), at(1, v.y0), at(1, v.y1), at(0, v.y1)]));
    v.bars.setAttribute("d", seg(at(0, n), at(1, n)) + seg(at(0.9, v.y0), at(0.9, v.y1)));
    v.stay.setAttribute("d", seg(P(v.m + dx * L * 0.6, v.y1 - 1, ridge + dz * L * 0.6), at(0.8, v.y1 - 1)));
  }

  // the yard: a stepped stand of pots
  box(g, 6, 62, 18, 98, 0, 18, 1.2); box(g, 18, 62, 30, 98, 0, 9, 1.2);
  for (const y of [68, 80, 92]) { pot(g, 12, y, 18, 4.6, 7); flower(g, 12, y, 25, [[-3, 8], [3, 9], [0, 13]]); }
  for (const y of [68, 80, 92]) { pot(g, 24, y, 9, 4.6, 7); tuft(g, 24, y, 15, [160, 20, 125, 55, 90], 8.6, 2.2); }
  // the trolley: a deck on four wheels, its push bar, and its load
  const wheel = (x, y) => { line(g, poly(hull([0, 2.4].flatMap((t) => circ(3.4, 18).map((q) => P(x + q.u, y + t, 3.4 + q.v))))), "sil"); line(g, poly(circ(1.6, 12).map((q) => P(x + q.u, y + 2.4, 3.4 + q.v)))); };
  wheel(52, 68); wheel(80, 68); box(g, 45, 66, 87, 90, 6, 9.4, 2, 1);
  wheel(52, 90); wheel(80, 90);
  for (const y of [68, 88]) loaf(g, [[47, y, 9, 1], [45, y, 31, 1]]);
  loaf(g, [[45, 68, 31, 1.3], [45, 88, 31, 1.3]]);
  pot(g, 57, 73, 9.4, 5.6, 9); bush(g, 57, 73, 25, 8.4); pot(g, 74, 73, 9.4, 5.6, 9); flower(g, 74, 73, 18, [[-4, 10], [4, 10], [0, 15]]);
  pot(g, 58, 84, 9.4, 5, 8); tuft(g, 58, 84, 17, [165, 15, 130, 50, 90], 10, 2.4); pot(g, 75, 84, 9.4, 5, 8); tuft(g, 75, 84, 17, [160, 20, 120, 60], 10, 2.2);
  // a clipped tree by the gate, and stacked terracotta
  pot(g, 107, 72, 0, 7, 11); loaf(g, [[107, 72, 10, 1.1], [107, 72, 22, 1.1]]); bush(g, 107, 72, 29, 10);
  for (let i = 0; i < 3; i++) pot(g, 101, 95, i * 4, 5.4, 8);

  const B = register(stage, (dt) => {
    let m = false;
    for (const v of vents) { if (stepS(v.a, dt)) m = true; if (v.a.x !== v.last) draw(v, v.last = v.a.x); }
    return m;
  });
  bag.add(B.unregister);

  function pick(p) {
    const d = vents.map((v) => (p ? Math.hypot(p[0] - v.at[0], p[1] - v.at[1]) : 0)), act = p ? d.indexOf(Math.min(...d)) : FAV, o = vents[act];
    vents.forEach((v, i) => {
      v.a.t = p ? WIDE * reach * Math.max(0.3, 1 - 0.1 * (Math.abs(v.j - o.j) + 1.4 * Math.abs(v.k - o.k))) : REST[i];
      v.sil.classList.toggle("hi", i === act);
    });
    read.textContent = p ? Math.round(o.a.t) + "°" : "rest";
    B.wake();
  }
  pick(null);
  bag.add(pointer(stage, { move: pick, leave: () => pick(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "gardencentre",
  means: "A garden centre: the glasshouse roof vent nearest the pointer opens wide, and the others open less with distance.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.9, 1],
  tour: [[189, 92], [275, 130], [224, 78], null],
  mount,
});
