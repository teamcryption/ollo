/**
 * Photo studio: a roll of paper on two stands, drawn down behind a stool and
 * out across the floor in one seamless sweep, with a softbox, an umbrella
 * lamp and a camera on its tripod. The paper runs out to wherever the pointer
 * is along that sweep, or winds back up. At rest it passes under the stool.
 * The slider is how quickly the roll turns (a stiffer or softer spring).
 *
 * The pattern: one spring, on a length; the hit is on the wall and floor
 * planes the paper hangs in, which never move.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, unproj, spring, stepS, disposer, mk, pointer, put, register, solid,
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

const W = 112, D = 108, Y0 = 12, ZT = 76, R = 20, XA = 24, XB = 92;
const FALL = ZT - R, BEND = (Math.PI / 2) * R, REST = FALL + BEND + 34, MIN = 16, MAX = FALL + BEND + 64;
/** The paper's path: straight down, round the bend, out across the floor. */
const along = (s) => {
  if (s <= FALL) return [Y0, ZT - s];
  const a = (s - FALL) / R;
  return a < Math.PI / 2 ? [Y0 + R * (1 - Math.cos(a)), R * (1 - Math.sin(a))] : [Y0 + R + s - FALL - BEND, 0];
};

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 2, C = Cam(45, 0.5, S);
  fit(C, [[0, 0, ZT + 6], [W, 0, -5], [0, D, -5], [W, D, -5], [XA, Y0, ZT + 6]], 200, 166);
  const K = kit(C, S), { P } = K, g = mk("g", {}, svg);
  K.box(g, 0, 0, -5, W, D, 0, 5);
  // three legs and a post, for a lamp or the camera
  const tripod = (x, y, z, r, a0) => {
    for (let i = 0; i < 3; i++) { const a = a0 + (i * Math.PI * 2) / 3; K.rod(g, [x, y, r * 1.1], [x + r * Math.cos(a), y + r * Math.sin(a), 0.6], 0.8); }
    K.rod(g, [x, y, r * 0.6], [x, y, z], 0.9);
  };
  tripod(XA - 8, Y0, ZT, 9, 0.6); tripod(XB + 8, Y0, ZT, 9, 0.6);
  const sheet = mk("path", { class: "sil" }, g), bend = mk("path", { class: "nf lo" }, g), bar = mk("path", { class: "sil" }, g);
  K.rod(g, [XA - 8, Y0, ZT + 1], [XB + 8, Y0, ZT + 1], 1.3);
  K.rod(g, [XA, Y0, ZT + 1], [XB, Y0, ZT + 1], 4.2);
  // the softbox, aimed along +x at the stool
  tripod(10, 50, 46, 9, 0.3);
  const rect = (x, y, z, w, h, tilt) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + b * h * tilt, y + a * w, z + b * h]);
  const soft = rect(17, 50, 52, 14, 14, -0.25), bk = rect(5, 50, 55, 4, 4, -0.25);
  const sh = hull(soft.concat(bk).map(K.Q)); K.path(g, "sil", poly(fillet(sh, sh.map(() => 2), 3)));
  K.face(g, soft, "sil", 2.5); K.face(g, rect(17.2, 50, 52, 11.5, 11.5, -0.25), "nf lo", 2);
  // the stool
  for (const a of [3.93, 2.36, 5.5, 0.79]) K.rod(g, [62 + 5.5 * Math.cos(a), 48 + 5.5 * Math.sin(a), 20], [62 + 10 * Math.cos(a), 48 + 10 * Math.sin(a), 0.8], 1);
  K.path(g, "nf", K.ringD([62, 48, 8], [1, 0, 0], [0, 1, 0], 8.4));
  K.drum(g, 62, 48, 20, 23.5, 10);
  // the umbrella lamp, its back to us, aimed along -x
  tripod(103, 46, 44, 9, 0.2);
  const d = [-0.9, 0.1, -0.35], u = [0.11, 0.99, 0], v = [-0.36, 0.04, 0.93], c = [98, 46, 50], apex = [108, 45, 54];
  const rim = Array.from({ length: 8 }, (_, i) => { const t = (i / 8) * Math.PI * 2 + 0.2; return c.map((q, k) => q + 15 * (Math.cos(t) * u[k] + Math.sin(t) * v[k])); });
  K.rod(g, c.map((q, k) => q + d[k] * 8), apex, 0.7, "");
  const uh = hull(rim.concat([apex]).map(K.Q)); K.path(g, "sil", poly(fillet(uh, uh.map(() => 1.5), 3)));
  for (const r of rim) K.line(g, "lo", apex, r.map((q, k) => lerp(q, apex[k], 0.08)));
  // the camera on its tripod, looking back at the stool
  tripod(66, 98, 32, 11, 0.5);
  K.rod(g, [66, 88, 38], [66, 94, 38], 3.6); K.box(g, 58, 92, 32.5, 74, 99, 43, 1.6); K.box(g, 62, 92.5, 43, 70, 98, 46.5, 1.4);
  K.onX(g, 99, 60.5, 34.5, 69, 41, "nf lo", 1.5);

  const len = spring(REST); let drawn = NaN;
  function draw() {
    const s = clamp(len.x, MIN - 2, MAX + 1);
    if (Math.abs(s - drawn) < 0.02) return;
    drawn = s;
    const n = 40, pr = Array.from({ length: n + 1 }, (_, i) => along((s * i) / n)), e = along(s);
    sheet.setAttribute("d", poly(pr.map(([y, z]) => P(XA + 2, y, z)).concat(pr.reverse().map(([y, z]) => P(XB - 2, y, z)))));
    bend.setAttribute("d", s > FALL ? open([P(XA + 4, Y0, R), P(XB - 4, Y0, R)]) : "");
    bar.setAttribute("d", K.rodD([XA + 1, e[0], e[1] + 1.2], [XB - 1, e[0], e[1] + 1.2], 1.5));
  }
  const B = register(stage, (dt) => { const m = stepS(len, dt); draw(); return m; });
  bag.add(B.unregister);
  const tune = (q) => { len.k = 100 * q; len.c = 18 * Math.sqrt(q); };
  function aim(s) {
    len.t = s ?? REST; bar.classList.add("hi");
    read.textContent = s == null ? "rest" : Math.round(s * 2.5) + " cm";
    B.wake();
  }
  const o = P(0, Y0, 0), ex = P(1, Y0, 0), ez = P(0, Y0, 1);
  bag.add(pointer(stage, {
    move: (p) => {
      const x = (p[0] - o[0]) / (ex[0] - o[0]), z = (p[1] - o[1] - x * (ex[1] - o[1])) / (ez[1] - o[1]);
      const y = unproj(C, p[0], p[1], 0)[1];
      aim(clamp(z > R ? ZT - z : FALL + BEND * clamp(1 - z / R, 0, 1) + Math.max(0, y - Y0 - R), MIN, MAX));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  tune(value); aim(null);
  return { set: tune, destroy: bag.dispose };
}

hairline({
  name: "photostudio",
  means: "A photo studio: the paper backdrop unrolls down its stands and across the floor to wherever the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[265, 116], [265, 160], [141, 268], null],
  mount,
});
