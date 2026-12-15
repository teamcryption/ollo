/**
 * Podcast studio: a corner lined with foam wedges, a table with two tub
 * chairs behind it, and two microphones on jointed arms clamped to the
 * table's edge. Both arms swing on their own spring to bring the microphones
 * round to the pointer, the nearer one bright. At rest each hangs before its
 * chair. The slider is how quickly the arms follow (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is on
 * the table's plane, which never moves.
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

const W = 110, D = 110, H = 54, TT = 24;
const ARMS = [{ c: [38, 82], rest: -1.85, lo: -3.1, hi: 0.7 }, { c: [86, 40], rest: -2.95, lo: -4.3, hi: -0.6 }], FAV = 0;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 2.08, C = Cam(45, 0.5, S);
  fit(C, [[-4, -4, H], [W + 2, -4, 0], [-4, D + 2, 0], [W + 2, D + 2, -5]], 200, 164);
  const K = kit(C, S), { P } = K, g = mk("g", {}, svg);
  K.room(g, W, D, H);
  // left wall: foam tiles, each a low pyramid
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
    const y = 11 + i * 18, z = 13 + j * 18, q = [[0, y, z], [0, y + 17, z], [0, y + 17, z + 17], [0, y, z + 17]], a = [4, y + 8.5, z + 8.5];
    K.face(g, q, "", 1.5);
    for (const c of q) K.line(g, "lo", c.map((v, k) => lerp(v, a[k], 0.12)), a);
  }
  // right wall: the recording lamp, and a shelf with books and a plant
  K.box(g, 28, 0, 36, 52, 4, 46, 1.5); K.onX(g, 4, 30.5, 38.2, 49.5, 43.8, "nf lo", 2);
  K.box(g, 66, 0, 28, 102, 9, 30.5);
  K.box(g, 72, 2, 30.5, 75, 8, 43); K.box(g, 75.6, 2, 30.5, 79, 8, 40); K.box(g, 79.6, 2, 30.5, 82, 8, 44);
  for (const [dx, dz] of [[-6, 10], [6, 10], [-3, 14], [3.5, 14]]) K.rod(g, [93, 5, 36], [93 + dx, 5, 35 + dz], 1.7, "");
  K.drum(g, 93, 5, 30.5, 37, 3.8, 28);
  // a tub chair: foot, seat, and a back bent round it
  const chair = (cx, cy, yaw) => {
    const arc = (r, z) => Array.from({ length: 17 }, (_, i) => { const t = yaw + Math.PI + lerp(-1.65, 1.65, i / 16); return P(cx + r * Math.cos(t), cy + r * Math.sin(t), z); });
    K.drum(g, cx, cy, 0, 2, 7); K.drum(g, cx, cy, 2, 12, 1.6, 16);
    const hi = arc(13, 35), lo = arc(13, 12), ih = arc(10.5, 35), il = arc(10.5, 17);
    K.path(g, "sil", poly(hull(hi.concat(lo))));
    K.path(g, "", poly(ih.concat(il.reverse())));
    K.drum(g, cx, cy, 12, 17, 10.4);
    K.path(g, "sil", poly(hi.concat(ih.slice().reverse())));
  };
  K.ring(g, [63, 63, 0], [1, 0, 0], [0, 1, 0], 44, "nf lo");
  chair(64, 19, Math.PI / 2); chair(19, 64, 0);
  // the table, its mixer and a mug
  K.box(g, 52, 52, 0, 74, 74, 2, 6); K.box(g, 57, 57, 2, 69, 69, TT, 3);
  K.box(g, 34, 34, TT, 92, 92, TT + 3, 12);
  K.box(g, 64, 66, TT + 3, 82, 80, TT + 6, 1.6);
  for (const x of [68, 73, 78]) K.drum(g, x, 73, TT + 6, TT + 8, 1.5, 14);
  K.drum(g, 52, 84, TT + 3, TT + 10, 3, 28);

  const arms = ARMS.map((a, k) => {
    const G = mk("g", {}, g), [x, y] = a.c;
    K.drum(G, x, y, TT + 3, TT + 6, 3.4, 28);
    const p = (cls) => mk("path", { class: cls }, G);
    return { ...a, k, G, sp: spring(a.rest), drawn: NaN, low: p("sil"), up: p("sil"), joint: p("sil"), drop: p("sil"), mic: p("sil"), band: p("nf"), pop: p("") };
  });
  function draw(a) {
    const t = a.sp.x;
    if (Math.abs(t - a.drawn) < 1e-3) return;
    a.drawn = t;
    const u = [Math.cos(t), Math.sin(t)], at = (r, z) => [a.c[0] + r * u[0], a.c[1] + r * u[1], z], set = (e, d) => e.setAttribute("d", d);
    set(a.low, K.rodD(at(0, TT + 6), at(-9, TT + 27), 1)); set(a.up, K.rodD(at(-9, TT + 27), at(24, TT + 31), 1));
    set(a.joint, K.rodD(at(-9, TT + 27), at(-9, TT + 27.1), 2.1)); set(a.drop, K.rodD(at(24, TT + 31), at(24, TT + 25), 0.8));
    set(a.mic, K.rodD(at(24, TT + 21), at(24, TT + 13), 4.3));
    const [mx, my] = P(...at(24, TT + 17)), r = 4.3 * 2.08;
    set(a.band, open(Array.from({ length: 13 }, (_, i) => { const q = (i / 12) * Math.PI; return [mx - r * Math.cos(q), my + r * 0.5 * Math.sin(q)]; })));
    set(a.pop, K.ringD(at(31.5, TT + 16), [-u[1], u[0], 0], [0, 0, 1], 5));
    const far = u[0] + u[1] < 0;
    if (far !== a.far) { a.far = far; if (far) a.drop.before(a.pop); else a.band.after(a.pop); }
  }
  const B = register(stage, (dt) => { let m = false; for (const a of arms) { if (stepS(a.sp, dt)) m = true; draw(a); } return m; });
  bag.add(B.unregister);
  let over = null;
  const tune = (v) => { for (const a of arms) { a.sp.k = 100 * v; a.sp.c = 18 * Math.sqrt(v); } };
  function retarget() {
    let near = FAV, bd = Infinity;
    for (const a of arms) {
      if (!over) { a.sp.t = a.rest; continue; }
      const dx = over[0] - a.c[0], dy = over[1] - a.c[1], d = Math.hypot(dx, dy), mid = (a.lo + a.hi) / 2;
      if (d < bd) { bd = d; near = a.k; }
      if (d > 5) a.sp.t = clamp(mid + wrap(Math.atan2(dy, dx) - mid), a.lo, a.hi);
    }
    for (const a of arms) for (const e of [a.mic, a.up, a.low]) e.classList.toggle("hi", a.k === near);
    read.textContent = over ? Math.round(Math.abs(arms[near].sp.t - arms[near].rest) * 180 / Math.PI) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], TT + 3); over = Math.hypot(x - 63, y - 63) > 110 ? null : [x, y]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  tune(value); retarget();
  return { set: tune, destroy: bag.dispose };
}

hairline({
  name: "podcastroom",
  means: "A podcast corner with foam walls: two microphone arms swing round over the table to follow the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 210], [110, 200], [320, 190], null],
  mount,
});
