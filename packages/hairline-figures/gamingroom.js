/**
 * Gaming room: a two-wall room with honeycomb light tiles, a long desk with
 * three screens on one pole, a tower with its fans, and a high-backed chair.
 * The outer screens are on arms that fan up round the pole: the one on the
 * pointer's side climbs to the pointer's angle, the other follows most of the way.
 * At rest they sit low, a little uneven. The slider is how quickly they follow.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is on
 * the screens' plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The room's few kinds of part, all through one camera. */
function kit(C, S) {
  const P = proj(C), front = facing(C), Q = (p) => P(p[0], p[1], p[2]);
  const path = (g, cls, d) => mk("path", { class: cls, d }, g);
  const soft = (pts, r) => { const h = pts.map(Q); return poly(fillet(h, h.map(() => r), 3)); };
  const box = (g, x0, y0, z0, x1, y1, z1, r = 1.2) => {
    const b = Math.min(0.9, Math.min(x1 - x0, y1 - y0) * 0.25), [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(g);
    put(s, prism(P, front, o, i, z0, z1)); return s;
  };
  const drum = (g, x, y, z0, z1, r, n = 40) => {
    const at = (q) => circ(q, n).map((k) => ({ ...k, u: k.u + x, v: k.v + y })), s = solid(g);
    put(s, prism(P, front, at(r), at(r - Math.min(0.9, r * 0.3)), z0, z1)); return s;
  };
  const face = (g, pts, cls = "", r = 2) => path(g, cls, soft(pts, r));
  const onX = (g, y, x0, z0, x1, z1, cls, r) => face(g, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls, r);
  const line = (g, cls, ...pts) => path(g, "nf " + cls, open(pts.map(Q)));
  const rodD = (a, b, r) => poly(hull([a, b].flatMap((p) => { const [x, y] = Q(p); return circ(r * S, 20).map((k) => [x + k.u, y + k.v]); })));
  const rod = (g, a, b, r, cls = "sil") => path(g, cls, rodD(a, b, r));
  const ringD = (c, u, v, r, n = 36) => poly(Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, k = r * Math.cos(t), m = r * Math.sin(t);
    return P(c[0] + k * u[0] + m * v[0], c[1] + k * u[1] + m * v[1], c[2] + k * u[2] + m * v[2]);
  }));
  const ring = (g, c, u, v, r, cls = "") => path(g, cls, ringD(c, u, v, r));
  const room = (g, W, D, H) => {
    box(g, -4, -4, -5, W + 2, D + 2, 0, 2);
    box(g, -4, -4, 0, 0, D, H, 0.8); box(g, 0, -4, 0, W, 0, H, 0.8);
  };
  return { P, front, Q, path, soft, box, drum, face, onX, line, rod, rodD, ring, ringD, room };
}

const W = 114, D = 98, H = 58, DT = 19, CX = 48, YS = 13, ZS = 36, HW = 15.5, HH = 9, MAXA = 62;
const REST = [6, 13];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 2.08, C = Cam(45, 0.5, S);
  fit(C, [[-4, -4, H + 6], [W + 2, -4, 0], [-4, D + 2, 0], [W + 2, D + 2, -5]], 200, 164);
  const K = kit(C, S), { P } = K, g = mk("g", {}, svg);
  K.room(g, W, D, H);
  // left wall: honeycomb light tiles
  for (const [a, b] of [[0, 0], [1, 0.5], [2, 0], [2, 1], [3, 0.5], [1, -0.5]]) {
    const cy = 34 + a * 14, cz = 28 + b * 16.2;
    const hex = (x, r) => Array.from({ length: 6 }, (_, i) => [x, cy + r * Math.cos((i * Math.PI) / 3), cz + r * Math.sin((i * Math.PI) / 3)]);
    const h = hull(hex(0, 8.6).concat(hex(2, 8.6)).map(K.Q)); K.path(g, "sil", poly(fillet(h, h.map(() => 1.6), 3)));
    K.face(g, hex(2, 7.2), "nf lo", 1.6);
  }
  // the desk, the pole, the tower
  K.box(g, 10, 5, 0, 13, 31, DT); K.box(g, 83, 5, 0, 86, 31, DT); K.box(g, 7, 2, DT, 89, 34, DT + 3, 3);
  K.box(g, CX - 9, 6, DT + 3, CX + 9, 16, DT + 4.2, 2); K.drum(g, CX, 10, DT + 4, ZS, 1.5, 16);
  K.box(g, 93, 6, 0, 108, 34, 39, 1.6);
  K.onX(g, 34, 94.5, 2, 106.5, 37, "nf lo", 1.5);
  for (const z of [8.5, 19.5, 30.5]) { K.ring(g, [100.5, 34, z], [1, 0, 0], [0, 0, 1], 4.9, "sil"); K.ring(g, [100.5, 34, z], [1, 0, 0], [0, 0, 1], 1.5); }
  // screens: each a thin plate, turned in its own plane round the pole
  const plate = (u, v, o, w = HW, h = HH) => [[-w, -h], [w, -h], [w, h], [-w, h]].map(([a, b]) => [o[0] + a * u[0] + b * v[0], o[1], o[2] + a * u[2] + b * v[2]]);
  const mkS = () => ({ arm: mk("path", { class: "sil" }, g), sil: mk("path", { class: "sil" }, g), lip: mk("path", { class: "nf" }, g), shine: mk("path", { class: "nf lo" }, g) });
  function screen(s, deg, side) {
    const a = (deg * Math.PI) / 180, R = side ? 2 * HW + 2 : 0, u = [Math.cos(a), 0, side * Math.sin(a)], v = [-side * Math.sin(a), 0, Math.cos(a)];
    const o = [CX + side * R * Math.cos(a), YS - (side ? 3 : 0), ZS + R * Math.sin(a)];
    const f = plate(u, v, o), bk = f.map(([x, y, z]) => [x, y - 2, z]), h = hull(f.concat(bk).map(K.Q));
    s.arm.setAttribute("d", side ? K.rodD([CX, 7, ZS], [o[0], 7, o[2]], 1.1) : K.rodD([CX, 10, ZS], [CX, 12, ZS], 1.1));
    s.sil.setAttribute("d", poly(fillet(h, h.map(() => 2), 3)));
    s.lip.setAttribute("d", K.soft(plate(u, v, o, HW - 1.2, HH - 1.2), 1.6));
    const q = (x, z) => P(o[0] + x * u[0] + z * v[0], o[1], o[2] + x * u[2] + z * v[2]);
    s.shine.setAttribute("d", open([q(-9, -6), q(-1, 6)]));
  }
  const left = mkS(), right = mkS(), mid = mkS();
  screen(mid, 0, 0);
  const sides = [{ s: left, side: -1, sp: spring(REST[0]), drawn: NaN }, { s: right, side: 1, sp: spring(REST[1]), drawn: NaN }];
  // keyboard, mouse
  K.box(g, 34, 22, DT + 3, 60, 31, DT + 4.4, 1.2); K.box(g, 66, 24, DT + 3, 70, 30, DT + 5, 1.8);
  // the chair, its back to us: star base, column, seat, arms, tall shell
  const cx = 46, cy = 68;
  for (let i = 0; i < 5; i++) { const a = 0.5 + i * 1.2566, e = [cx + 12 * Math.cos(a), cy + 12 * Math.sin(a), 1.6]; K.rod(g, [cx, cy, 4], e, 1.1); K.rod(g, e, [e[0], e[1], 1.7], 1.7); }
  K.drum(g, cx, cy, 4, 14, 1.8, 16); K.box(g, cx - 11, cy - 13, 14, cx + 11, cy + 9, 18.5, 4);
  for (const x of [cx - 14, cx + 11]) { K.box(g, x + 0.8, cy - 3, 16, x + 2.2, cy, 26, 0.5); K.box(g, x, cy - 9, 26, x + 3, cy + 5, 28, 1.2); }
  const half = [[8, 17], [11, 22], [9, 30], [13, 37], [12.5, 45], [8, 48], [7, 56]], shell = half.concat(half.slice().reverse().map(([x, z]) => [-x, z]));
  const sh = (y, k = 1) => shell.map(([x, z]) => [cx + x * k, cy + y + (z - 17) * 0.12, 36 + (z - 36) * k]);
  K.face(g, sh(6), "sil", 4); K.face(g, sh(10), "sil", 4); K.face(g, sh(10, 0.86), "nf lo", 3);
  for (const s of [-1, 1]) K.face(g, [[cx + s * 2.5, cy + 13, 41], [cx + s * 8, cy + 13, 42], [cx + s * 7, cy + 13, 45], [cx + s * 2.5, cy + 13, 44.4]], "", 1.2);

  const draw = (e) => { if (Math.abs(e.sp.x - e.drawn) < 0.02) return; e.drawn = e.sp.x; screen(e.s, e.drawn, e.side); };
  const B = register(stage, (dt) => { let m = false; for (const e of sides) { if (stepS(e.sp, dt)) m = true; draw(e); } return m; });
  bag.add(B.unregister);
  const tune = (v) => { for (const e of sides) { e.sp.k = 100 * v; e.sp.c = 18 * Math.sqrt(v); } };
  function aim(p) {
    const side = p && p[0] > CX ? 1 : -1;
    const a = p ? clamp((Math.atan2(p[1] - ZS + 16, Math.abs(p[0] - CX)) * 180) / Math.PI, 8, MAXA) : 0;
    sides.forEach((e, k) => {
      e.sp.t = p ? (e.side === side ? a : a * 0.75) : REST[k];
      e.s.sil.classList.toggle("hi", e.side === side); e.s.lip.classList.toggle("hi", e.side === side);
    });
    read.textContent = p ? Math.round(a) + "°" : "rest";
    B.wake();
  }
  const o = P(0, YS, 0), ex = P(1, YS, 0), ez = P(0, YS, 1);
  bag.add(pointer(stage, {
    move: (p) => {
      const x = (p[0] - o[0]) / (ex[0] - o[0]), z = (p[1] - o[1] - x * (ex[1] - o[1])) / (ez[1] - o[1]);
      aim(z < -60 ? null : [x, z]);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  tune(value); aim(null);
  return { set: tune, destroy: bag.dispose };
}

hairline({
  name: "gamingroom",
  means: "A gaming room: three screens on one pole above the desk, the outer two fan up on their arms to the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[284, 118], [184, 68], [257, 90], null],
  mount,
});
