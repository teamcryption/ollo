/**
 * Community garden: six raised beds before a shed, with a water butt under
 * its gutter and a bench by the path. Each bed has its own crop: climbing
 * beans, sunflowers, sweetcorn, cabbages, carrots and pumpkins. Crops grow
 * toward the pointer: the bed under it stands full height, bright, and the
 * others by how near they are. At rest the beans are up and the rest are
 * young. The slider is how far the growing reaches.
 *
 * The pattern: a falloff over a field (terrain); the hit is on the beds'
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, ringAt, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.5, BW = 36, BD = 25, XS = [8, 52, 96], YS = [48, 85], Z = 12, MAX = [40, 36, 34, 12, 17, 12];
const REST = [1, 0.62, 0.5, 0.8, 0.55, 0.7];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, 0], [140, 0, 0], [0, 118, 0], [140, 118, 0], [20, 18, 52]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 1.2, to = g) => { const s = solid(to); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s.sil; };
  const line = (pts, cls = "nf lo", to = g) => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, to);
  const face = (pts, cls = "", to = g) => mk("path", { d: poly(pts.map((p) => P(...p))), class: cls }, to);

  box(0, 0, 140, 118, 0, 4, 7, 2);
  // the shed: gable to the near side, its door and window on the long wall
  face([[8, 34, 4], [44, 34, 4], [44, 34, 30], [8, 34, 30]], "sil");
  face([[44, 34, 4], [44, 8, 4], [44, 8, 30], [44, 21, 42], [44, 34, 30]], "sil");
  face([[5, 37, 28], [47, 37, 28], [47, 21, 43], [5, 21, 43]], "sil");
  face([[47, 37, 28], [47, 21, 43], [47, 5, 28], [47, 5, 30.6], [47, 21, 45.6], [47, 37, 30.6]], "");
  for (const x of [15.5, 26, 36.5]) line([[x, 37, 28], [x, 21, 43]]);
  face([[14, 34, 4], [26, 34, 4], [26, 34, 24], [14, 34, 24]]);
  line([[14.5, 34, 8], [25.5, 34, 20]]);
  face([[31, 34, 14], [40, 34, 14], [40, 34, 23], [31, 34, 23]]); line([[35.5, 34, 14], [35.5, 34, 23]]);
  face([[44, 16, 14], [44, 26, 14], [44, 26, 25], [44, 16, 25]]); line([[44, 21, 14], [44, 21, 25]]);
  // the water butt on its stand, with hoops and a tap
  box(50, 10, 68, 28, 4, 8);
  put(solid(g), prism(P, front, disc(59, 19, 8), disc(59, 19, 6.4), 8, 29));
  for (const z of [13, 24]) line(disc(59, 19, 8, 48).filter((q) => front(q)).sort((a, b) => (a.u - a.v) - (b.u - b.v)).map((q) => [q.u, q.v, z]));
  // the bench, facing the beds
  for (const x of [84, 116]) box(x, 12, x + 3, 25, 4, 12, 0.8, 0.6);
  box(82, 10, 121, 13, 18, 27, 1, 0.8);
  box(82, 12, 121, 26, 12, 15, 1.4, 1);
  line([[83, 19, 15], [120, 19, 15]]);

  // each crop draws itself at height h
  const leaf = (a, m, t, w) => { const [p, q, r] = [a, m, t].map((k) => P(...k)), nx = -(r[1] - p[1]), ny = r[0] - p[0], n = Math.hypot(nx, ny) || 1, arc = (e) => Array.from({ length: 9 }, (_, i) => { const k = i / 8, b = e * Math.sin(k * Math.PI); return [(1 - k) ** 2 * p[0] + 2 * k * (1 - k) * q[0] + k * k * r[0] + nx / n * b, (1 - k) ** 2 * p[1] + 2 * k * (1 - k) * q[1] + k * k * r[1] + ny / n * b]; }); return poly(arc(w).concat(arc(-w).reverse())); };
  const side = (x, y, o, z) => [x + o * 0.707, y - o * 0.707, z];
  const oval = (x, y, z, r, h, n = 24) => { const q = []; for (let k = -2; k <= 4; k++) { const t = rad(k * 22.5); q.push(...ringAt(P, disc(x, y, r * Math.cos(t), n), z + h * (0.4 + 0.6 * Math.sin(t)))); } return poly(hull(q)); };
  const CROPS = [
    (x, y, h) => { // beans on a wigwam of canes
      const top = [x, y, Z + h], d = [[-11, -7], [11, -7], [-11, 7], [11, 7], [0, 9]].map(([a, b]) => open([P(x + a, y + b, Z), P(x - a * 0.14, y - b * 0.14, Z + h * 1.1)])).join("");
      const out = [[d, "nf"]];
      for (const [a, b, s] of [[-11, 7, -1], [11, 7, 1], [0, 9, 1], [11, -7, 1], [-11, -7, -1]]) for (const k of [0.2, 0.45, 0.7]) { const p = [x + a * (1 - k), y + b * (1 - k), Z + h * k], r = 3 + h * 0.07; out.push([leaf(p, side(p[0], p[1], s * r * 0.6, p[2] + 2), side(p[0], p[1], s * r, p[2] - 1.5), 2.6), ""]); }
      return out;
    },
    (x, y, h) => [-11, 11, 0].flatMap((o, i) => { // sunflowers
      const a = x + o, b = y + [-4, -4, 5][i], H = Z + h * [0.92, 0.86, 1][i], r = 2.2 + h * 0.13, c = P(a, b, H);
      const petals = poly(Array.from({ length: 60 }, (_, k) => { const t = k / 60 * Math.PI * 2, q = r * S * (1 + 0.2 * Math.cos(10 * t)); return [c[0] + q * Math.cos(t), c[1] + q * Math.sin(t)]; }));
      return [[open([P(a, b, Z), c]), "nf"], [leaf([a, b, Z + h * 0.3], side(a, b, 4, Z + h * 0.46), side(a, b, 8, Z + h * 0.34), 2.2), ""], [leaf([a, b, Z + h * 0.42], side(a, b, -4, Z + h * 0.58), side(a, b, -8, Z + h * 0.46), 2.2), ""], [petals, ""], [poly(circ(r * S * 0.5, 20).map((q) => [c[0] + q.u, c[1] + q.v])), ""]];
    }),
    (x, y, h) => [[-12, -5], [0, -5], [12, -5], [-6, 6], [7, 6]].flatMap(([o, p]) => { // sweetcorn
      const a = x + o, b = y + p, w = 3 + h * 0.2;
      return [[open([P(a, b, Z), P(a, b, Z + h)]), "nf"], ...[[0.15, 1], [0.28, -1], [0.5, 1], [0.62, -1]].map(([k, s]) => [leaf([a, b, Z + h * k], side(a, b, s * w * 0.5, Z + h * (k + 0.34)), side(a, b, s * w, Z + h * (k + 0.1)), 1.5), ""]), [leaf([a, b, Z + h * 0.8], [a, b, Z + h * 0.95], [a, b, Z + h * 1.1], 1.7), ""]];
    }),
    (x, y, h) => [[-11, -5], [1, -5], [12, -5], [-7, 6], [6, 6]].flatMap(([o, p]) => { // cabbages
      const a = x + o, b = y + p, r = 2.4 + h * 0.3, c = P(a, b, Z + h * 0.42);
      const frill = poly(Array.from({ length: 48 }, (_, k) => { const t = k / 48 * Math.PI * 2, q = (r + 1.6) * S * (1 + 0.08 * Math.cos(7 * t)); return [c[0] + q * 1.15 * Math.cos(t), c[1] + q * 0.75 * Math.sin(t) + 1]; }));
      return [[frill, ""], [oval(a, b, Z + h * 0.2, r * 0.82, h * 0.75), ""], [leaf([a + 2, b + 2, Z + h * 0.3], side(a, b, 1.5, Z + h * 0.8), [a, b, Z + h * 0.93], 0.4), "nf lo"]];
    }),
    (x, y, h) => [[-12, -5], [-2, -5], [9, -5], [-7, 6], [4, 6], [14, 6]].flatMap(([o, p]) => { // carrots: shoulders and feathery tops
      const a = x + o, b = y + p;
      return [...[-1, 1, -0.45, 0.45].map((s) => [leaf([a, b, Z + 2], side(a, b, s * 3, Z + h * 0.8), side(a, b, s * (2 + h * 0.3), Z + h * (1 - 0.3 * Math.abs(s))), 1.3), ""]), [oval(a, b, Z, 2, 3.4, 14), ""]];
    }),
    (x, y, h) => [[-10, -3, 1], [9, -4, 0.85], [0, 6, 1.1]].flatMap(([o, p, k]) => { // pumpkins
      const a = x + o, b = y + p, r = (1.8 + h * 0.42) * k, v = h * 0.85 * k, c = P(a, b, Z + v * 0.42);
      return [[oval(a, b, Z, r, v), ""], ...[-0.45, 0.45].map((s) => [open([-1, -0.5, 0, 0.5, 1].map((t) => [c[0] + s * r * S * Math.cos(t * 1.35), c[1] - 1 + t * v * 0.52 * S])), "nf lo"]), [leaf([a, b, Z + v * 0.95], side(a, b, 0.5, Z + v * 1.15), side(a, b, 2.4, Z + v * 1.3), 0.9), ""]];
    }),
  ];
  const beds = CROPS.map((crop, k) => {
    const x0 = XS[k % 3], y0 = YS[k < 3 ? 0 : 1], el = mk("g", {}, g);
    const sil = box(x0, y0, x0 + BW, y0 + BD, 4, Z, 1.6, 2.4, el), x = x0 + BW / 2, y = y0 + BD / 2;
    line([[x0 + 1, y0 + BD, 8], [x0 + BW - 1, y0 + BD, 8]], "nf lo", el); line([[x0 + BW, y0 + BD - 1, 8], [x0 + BW, y0 + 1, 8]], "nf lo", el);
    const parts = crop(x, y, 10).map(([, c]) => mk("path", { class: c }, el));
    return { k, x, y, sil, crop, parts, h: spring(REST[k]), last: NaN };
  });

  const B = register(stage, (dt) => {
    let moving = false;
    for (const b of beds) {
      if (stepS(b.h, dt)) moving = true;
      if (b.h.x === b.last) continue;
      b.last = b.h.x;
      b.crop(b.x, b.y, MAX[b.k] * b.h.x).forEach(([d], i) => b.parts[i].setAttribute("d", d));
    }
    return moving;
  });
  bag.add(B.unregister);

  let over = null;
  function aim() {
    let best = 0;
    if (over) {
      const d = beds.map((b) => Math.hypot(b.x - over[0], b.y - over[1]));
      best = d.indexOf(Math.min(...d));
      beds.forEach((b, k) => { b.h.t = k === best ? 1 : clamp(1 - d[k] / reach, 0.22, 0.9); });
    } else beds.forEach((b, k) => { b.h.t = REST[k]; });
    beds.forEach((b, k) => b.sil.classList.toggle("hi", k === best));
    read.textContent = over ? Math.round(MAX[best] * 5) + " cm" : "rest";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, { move: (p) => { over = unproj(C, p[0], p[1], Z); aim(); }, leave: () => { over = null; aim(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; if (over) aim(); }, destroy: bag.dispose };
}

hairline({
  name: "communitygarden",
  means: "Six raised beds, a shed, a water butt and a bench: the crops grow tall in the bed nearest the pointer.",
  rules: [1, 3, 5, 8],
  range: [45, 80, 130],
  tour: [[270, 185], [200, 225], [130, 190], null],
  mount,
});
