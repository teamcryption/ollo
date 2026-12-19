/**
 * Amusement park: one small park with a big wheel, a castle, a striped
 * merry-go-round tent and a coaster track that loops across the front. The
 * wheel turns until its bright cabin points at the pointer, the cabins hanging
 * level all the way, and the coaster train runs along its track with it. At
 * rest the bright cabin rides high on the left. The slider is how quickly the
 * wheel follows.
 *
 * The pattern: a continuous aim (a spring on an angle, always the short way
 * round); the hit is the bearing from the fixed hub.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 136, S = 1.56, N = 10, HUB = [42, 42, 58], R = 41, REST = 124, D = Math.SQRT1_2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -5], [L, 0, -5], [0, L, -5], [L, L, -5], [HUB[0], HUB[1], HUB[2] + R + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => { const s = solid(to), [a, b] = rings(x0, y0, x1, y1, r, 1); put(s, prism(P, front, a, b, z0, z1)); return s; };
  const drum = (to, x, y, q, z0, z1) => { const s = solid(to), at = (c) => ({ ...c, u: c.u + x, v: c.v + y }); put(s, prism(P, front, circ(q, 40).map(at), q > 3 ? circ(q - 1, 40).map(at) : null, z0, z1)); return s; };
  const ring = (x, y, q, z) => circ(q, 48).map((c) => P(x + c.u, y + c.v, z));
  const cone = (to, x, y, q, z0, z1) => mk("path", { class: "sil", d: poly(hull([...ring(x, y, q, z0), ...ring(x, y, 0.6, z1)])) }, to);
  const bar = (to, a, b, r, cls = "") => { const pts = [P(...a), P(...b)].flatMap(([x, y]) => Array.from({ length: 12 }, (_, i) => [x + r * S * Math.cos(i * Math.PI / 6), y + r * S * Math.sin(i * Math.PI / 6)])); return mk("path", { class: cls, d: poly(hull(pts)) }, to); };
  // upright things that face the viewer stand on the diagonal: u to the right, out toward the eye
  const V = (c, u, z, out = 0) => P(c[0] + (u + out) * D, c[1] + (out - u) * D, z);
  const disc = (c, q, z, out = 0) => circ(q, 64).map((k) => V(c, k.u, z + k.v, out));
  const g = mk("g", {}, svg);
  box(g, 0, 0, L, L, -5, 0, 9);

  // the big wheel: far legs, the turning wheel, near legs
  const leg = (out, r) => { for (const k of [-1, 1]) bar(g, [HUB[0] + (k * 20 + out * 1.6) * D, HUB[1] + (out * 1.6 - k * 20) * D, 0], [HUB[0] + out * D, HUB[1] + out * D, HUB[2]], r); };
  leg(-5, 1.3);
  mk("path", { class: "sil nf", d: poly(disc(HUB, R, HUB[2])) }, g);
  mk("path", { class: "nf", d: poly(disc(HUB, R - 4, HUB[2])) }, g);
  const spokes = mk("path", { class: "nf lo" }, g);
  leg(5, 1.5);
  mk("path", { class: "sil", d: poly(disc(HUB, 5, HUB[2], 6)) }, g);
  const cabins = Array.from({ length: N }, () => ({ body: mk("path", { class: "sil" }, g), sill: mk("path", { class: "nf lo" }, g) }));
  cabins[0].body.classList.add("hi");

  // the castle: keep and four round towers under pointed roofs
  const tower = (x, y, q, h, t) => { drum(g, x, y, q, 0, h); cone(g, x, y, q + 2.2, h - 1, h + t); mk("path", { class: "", d: poly(fillet([V([x, y], -1.6, h - 14, q), V([x, y], 1.6, h - 14, q), V([x, y], 1.6, h - 7, q), V([x, y], -1.6, h - 7, q)], [1, 1, 3, 3])) }, g); };
  const K = [108, 34];
  tower(K[0] - 15, K[1] - 15, 6, 44, 20);
  box(g, K[0] - 14, K[1] - 14, K[0] + 14, K[1] + 14, 0, 30);
  drum(g, K[0], K[1], 9, 30, 52); cone(g, K[0], K[1], 11.5, 51, 80);
  tower(K[0] + 15, K[1] - 15, 6, 36, 18);
  tower(K[0] - 15, K[1] + 15, 6, 36, 18);
  const gate = (a, b, x) => mk("path", { class: "", d: poly([[-5, 0], [-5, 11], [-3.6, 14.4], [0, 16], [3.6, 14.4], [5, 11], [5, 0]].map(([u, z]) => x ? P(a, b + u, z) : P(b + u, a, z))) }, g);
  gate(K[1] + 14, K[0] + 1, 0);
  tower(K[0] + 15, K[1] + 15, 6, 36, 18);

  // the merry-go-round: deck, poles and a striped tent
  const M = [32, 108];
  drum(g, ...M, 20, 0, 4);
  for (const a of [200, 250, 160, 290, 110, 340, 20, 75]) { const x = M[0] + 16 * Math.cos(rad(a)), y = M[1] + 16 * Math.sin(rad(a)); bar(g, [x, y, 4], [x, y, 26], 0.8); }
  drum(g, ...M, 21, 24, 29);
  cone(g, ...M, 21, 29, 48);
  mk("path", { class: "nf lo", d: [-28, -4, 20, 45, 70, 94, 118].map((a) => open([P(...M, 48), P(M[0] + 21 * Math.cos(rad(a)), M[1] + 21 * Math.sin(rad(a)), 29)])).join("") }, g);

  // the coaster: a hump, a loop and a hump along the front, as one ribbon
  const F = [103, 103], Z = 17, LR = 15, raw = [];
  const flat = (a, b, hump) => { for (let i = 0; i <= 30; i++) { const t = i / 30; raw.push([a + (b - a) * t, Z - 8 + hump * Math.sin(Math.PI * t) ** 2]); } };
  flat(-44, 0, 17);
  for (let i = 1; i < 60; i++) { const a = i * Math.PI / 30; raw.push([LR * Math.sin(a) * 1.0, Z - 8 + LR * 1.12 * (1 - Math.cos(a))]); }
  flat(0, 44, 13);
  const path = raw.map(([u, z], i) => V(F, u, z, i / raw.length * 5));
  const post = (u, z) => { bar(g, [F[0] + (u + 2) * D, F[1] + (2 - u) * D, 0], [F[0] + (u + 2) * D, F[1] + (2 - u) * D, z], 0.9); };
  for (const [u, z] of [[-43, 7], [-33, 15], [-22, 24], [-11, 15], [11, 13], [22, 19], [33, 13], [43, 7]]) post(u, z);
  const normal = (i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / d, -(b[0] - a[0]) / d]; };
  const ribbon = (i0, i1) => { const a = [], b = []; for (let i = i0; i <= i1; i++) { const [nx, ny] = normal(i), p = path[i]; a.push([p[0] + nx * 2.3, p[1] + ny * 2.3]); b.unshift([p[0] - nx * 2.3, p[1] - ny * 2.3]); } return poly(a.concat(b)); };
  mk("path", { class: "sil", d: ribbon(0, 61) }, g);
  mk("path", { class: "sil", d: ribbon(59, path.length - 1) }, g);
  mk("path", { class: "fo", d: poly([[-4, -1.9], [4, -1.9], [4, 1.9], [-4, 1.9]].map(([a, b]) => [path[60][0] + a, path[60][1] + b])) }, g);
  const cars = [0, 1, 2].map(() => mk("path", { class: "sil" }, g));

  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) }), ang = spring(REST, opt(value));
  const hub = V(HUB, 0, HUB[2]);
  let last = NaN, over = false;
  function draw() {
    if (ang.x === last) return;
    last = ang.x;
    const tip = (i, q) => { const a = rad(ang.x + i * 360 / N); return [q * Math.cos(a), HUB[2] + q * Math.sin(a)]; };
    spokes.setAttribute("d", cabins.map((_, i) => open([tip(i, 5), tip(i, R - 4)].map(([u, z]) => V(HUB, u, z)))).join(""));
    cabins.forEach((c, i) => {
      const [u, z] = tip(i, R - 1), q = [[-5, 0], [5, 0], [5.6, -5], [4, -10], [-4, -10], [-5.6, -5]].map(([a, b]) => V(HUB, u + a, z + b + 3, 5));
      c.body.setAttribute("d", poly(fillet(q, [3, 3, 2, 4, 4, 2])));
      c.sill.setAttribute("d", open([V(HUB, u - 5, z - 2, 5), V(HUB, u + 5, z - 2, 5)]));
    });
    const s = ((ang.x - REST) / 360 + 10.16) % 1, end = path.length - 1;
    cars.forEach((c, k) => {
      const f = clamp(6 + s * (end - 12) - (k - 1) * 4.6, 1, end - 1), i = Math.floor(f), t = f - i, p = [0, 1].map((j) => path[i][j] + (path[i + 1][j] - path[i][j]) * t), [nx, ny] = normal(i);
      const at = (a, b) => [p[0] - ny * a + nx * b, p[1] + nx * a + ny * b];
      c.setAttribute("d", poly(fillet([at(-4.6, 1), at(4.6, 1), at(4.6, 8), at(-4.6, 10)], [1.5, 1.5, 3, 2])));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);
  function turn(to) {
    ang.t += ((to - ang.t) % 360 + 540) % 360 - 180;
    read.textContent = over ? Math.round((to + 360) % 360) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([x, y]) => { if (Math.hypot(x - hub[0], y - hub[1]) < 8) return; over = true; turn(Math.atan2((hub[1] - y) / 0.866, x - hub[0]) * 180 / Math.PI); },
    leave: () => { over = false; turn(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); turn(REST);
  return { set: (v) => Object.assign(ang, opt(v)), destroy: bag.dispose };
}

hairline({
  name: "themepark",
  means: "An amusement park: the big wheel turns to bring its bright cabin to the pointer, and the coaster train runs with it.",
  rules: [3, 4, 6, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 50], [270, 130], [150, 170], null],
  mount,
});
