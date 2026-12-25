/**
 * Demolition site: a four-storey block broken down in steps to the ground, its
 * rooms laid open, rubble at its foot, and a crawler crane with a ball on its
 * cable. The pointer swings the ball on a spring; when it reaches the broken
 * edge the top storey comes down and loose lumps drop to the rubble. At rest the ball
 * is drawn back from the wall. The slider is how far the ball may swing back.
 *
 * The pattern: a spring for the swing, a staggered tween for each lump; the
 * hit is the pointer's screen x, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, lerp, open, poly, proj, seg, spring, stepS, tween, tset, tval, tdone,
  disposer, mk, pointer, register,
} = HL;

const D = Math.PI / 180, TIP = [24, 2, 104], LEN = 66, RB = 9.5, HIT = -33, REST = 24, Y0 = -26, Y1 = 24, FH = 20;
// the broken outline of the block, in x and z, from its sound end to its foot
const EDGE = [[-72, 0], [-72, 82], [-50, 82], [-48, 77], [-42, 79], [-40, 61], [-31, 62], [-28, 57], [-21, 59], [-19, 41], [-11, 42], [-8, 36], [-3, 38], [-1, 20], [6, 21], [8, 15], [12, 13], [13, 0]];
// the same outline once the ball has brought the top storey and the steps down
const DOWN = [[-72, 0], [-72, 62], [-61, 62], [-59, 57], [-53, 59], [-51, 41], [-42, 42], [-39, 37], [-32, 39], [-30, 21], [-20, 22], [-17, 16], [-9, 18], [-7, 6], [2, 7], [6, 4], [11, 3], [12, 0]];
const roofAt = (EDGE, x) => { const i = EDGE.findIndex((p, k) => k > 1 && p[0] >= x), a = EDGE[i - 1], b = EDGE[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); };
// loose lumps: where each sits, where it lands, its half size and its turn
const LUMPS = [[[-35, 8, 61], [22, 18, 0], 6, 0.5], [[-15, -8, 41], [26, -12, 0], 6.5, 1.1], [[-13, 14, 41], [34, 4, 0], 5, 0.2], [[3, 4, 20], [20, 2, 6], 5.5, 0.8]];
const at = (cx, cy, a = 0) => (x, y, z) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a), z];
/** The faces of a box in the local frame T; `marks` are outlines lying on one face, by its name. The top may be inset by `i`. */
function boxF(T, x0, y0, x1, y1, z0, z1, marks = [], i = 0) {
  const q = (n, ...p) => ({ n, p: p.map((v) => T(...v)) });
  const a = [x0, y0, z0], b = [x1, y0, z0], c = [x1, y1, z0], d = [x0, y1, z0];
  const A = [x0 + i, y0 + i, z1], B = [x1 - i, y0 + i, z1], D = [x0 + i, y1 - i, z1], E = [x1 - i, y1 - i, z1];
  const fs = [q("top", A, B, E, D), q("+x", b, c, E, B), q("-x", a, d, D, A), q("+y", c, d, D, E), q("-y", a, b, B, A)];
  for (const [n, u0, v0, u1, v1] of marks) {
    const f = fs.find((g) => g.n === n), w = { "+x": x1, "-x": x0, "+y": y1, "-y": y0 }[n];
    (f.m ??= []).push([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => (n[1] === "x" ? T(w, u, v) : T(u, w, v))));
  }
  return fs;
}
/** A convex body: one silhouette, the dim creases between the faces that show (never a vertical one), the marks on them. */
function body(par, P, r = 1.2) {
  const g = mk("g", {}, par), sil = mk("path", { class: "sil" }, g), cr = mk("path", { class: "nf lo" }, g), mark = mk("path", { class: "nf" }, g);
  const draw = (faces) => {
    const all = faces.flatMap((f) => f.p), mid = [0, 1, 2].map((j) => all.reduce((s, q) => s + q[j], 0) / all.length);
    const h = hull(all.map((q) => P(...q))), seen = new Map(), lines = [], marks = [];
    for (const { p, m } of faces) {
      const [u, v] = [1, 2].map((j) => p[j].map((c, t) => c - p[0][t]));
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const out = Math.sign(n.reduce((s, c, t) => s + c * (p[0][t] - mid[t]), 0));
      if (out * (n[0] * 0.612 + n[1] * 0.612 + n[2] * 0.5) <= 1e-6) continue;
      for (const o of m ?? []) marks.push(poly(o.map((q) => P(...q))));
      p.forEach((s, j) => {
        const e = p[(j + 1) % p.length], k = [s, e].map((q) => q.map((c) => c.toFixed(1)).join()).sort().join("|");
        if (seen.has(k) && Math.hypot(s[0] - e[0], s[1] - e[1]) > 2) lines.push(seg(P(...s), P(...e)));
        seen.set(k, 1);
      });
    }
    sil.setAttribute("d", poly(fillet(h, h.map(() => r))));
    cr.setAttribute("d", lines.join("")); mark.setAttribute("d", marks.join(""));
  };
  return { g, sil, draw, of: (faces) => { draw(faces); return { g, sil }; } };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 1.5, C = Cam(45, 0.5, S);
  fit(C, [[-80, -84, -5], [56, -84, -5], [56, 36, -5], [-80, 36, -5], [24, 2, 108], [-72, Y0, 82]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg), W = at(0, 0);
  body(g, P, 5).of(boxF(W, -80, -84, 56, 36, -5, 0));

  // the crane, standing behind: two tracks, the turning house, the cab, the lattice boom
  const track = (x) => body(g, P, 5).of(boxF(W, x, -80, x + 10, -38, 0, 10, [], 1.5));
  track(4); track(34);
  body(g, P, 2).of(boxF(W, 8, -78, 40, -44, 10, 27));
  body(g, P, 2).of(boxF(W, 29, -56, 43, -40, 10, 33, [["+x", -53, 19, -43, 29], ["+y", 31.5, 19, 40.5, 29]]));
  const a = [24, -46, 24], n = 9, rail = [], lace = [];
  const on = (t, s) => P(a[0] + s * 4 * (1 - t * 0.6), lerp(a[1], TIP[1], t), lerp(a[2], TIP[2], t));
  for (const s of [-1, 1]) rail.push(seg(on(0, s), on(1, s)));
  for (let i = 0; i <= n; i++) lace.push(on(i / n, i % 2 ? 1 : -1));
  const boom = mk("g", {}, g);
  mk("path", { class: "nf lo", d: open(lace) }, boom);
  mk("path", { class: "nf sil", d: rail.join("") }, boom);
  mk("path", { class: "nf", d: seg(P(24, -72, 27), P(...TIP)) }, boom);

  // the block: the broken steps from far to near, then the wall that faces us
  const steps = EDGE.map(() => ["sil", "nf", "nf lo"].map((c) => mk("path", { class: c }, g)));
  const wall = mk("path", { class: "sil" }, g), floorEl = mk("path", { class: "nf lo" }, g), winEl = mk("path", { class: "nf" }, g);
  function block(t) {
    const E = EDGE.map(([x, z], i) => [lerp(x, DOWN[i][0], t), lerp(z, DOWN[i][1], t)]), wins = [], floors = [];
    for (let i = 1; i < E.length - 1; i++) {
      const [x, z] = E[i], [u, w] = E[i + 1], d = ["", "", ""], r = (y, v) => P(lerp(x, u, (z - v) / (z - w)), y, v);
      if ((z - w) * 0.612 + (u - x) * 0.5 > 0) d[0] = poly([P(x, Y0, z), P(u, Y0, w), P(u, Y1, w), P(x, Y1, z)]);
      // a tall break lays two rooms open: the opening, and the corner inside it
      if (z - w > 11) for (const [p, q] of [[Y0 + 4, -3], [1, Y1 - 4]]) {
        d[1] += poly([r(p, w + 2), r(q, w + 2), r(q, z - 4), r(p, z - 4)]);
        d[2] += seg(r(p, w + 2), r(p + 7, w + 6)) + seg(r(p + 7, w + 6), r(p + 7, z - 4)) + seg(r(p + 7, w + 6), r(q, w + 6));
      }
      d.forEach((v, j) => steps[i][j].setAttribute("d", v));
    }
    wall.setAttribute("d", poly(E.map(([x, z]) => P(x, Y1, z))));
    for (let f = 0; f < 4; f++) {
      const z = f * FH, end = E.findIndex((p, i) => i > 1 && p[1] < z);
      for (let x = -67; x < 6; x += 12) if (Math.min(roofAt(E, x), roofAt(E, x + 7)) > z + 17) wins.push(poly([P(x, Y1, z + 6), P(x + 7, Y1, z + 6), P(x + 7, Y1, z + 15), P(x, Y1, z + 15)]));
      if (f && E[2][1] > z) floors.push(seg(P(-72, Y1, z), P(E[end - 1][0], Y1, z)));
    }
    floorEl.setAttribute("d", floors.join("")); winEl.setAttribute("d", wins.join(""));
  }
  const heap = [[19, -20, 5, 0.4], [32, -20, 4, 1], [18, -6, 7, 0.9], [30, 12, 5, 0.3], [20, 22, 5.5, 1.2], [42, 22, 3.5, 0.6], [32, 26, 3.5, 0.2]];
  for (const [x, y, r, t] of heap) body(g, P, 1.4).of(boxF(at(x, y, t), -r, -r * 0.8, r, r * 0.8, 0, r * 1.2, [], r * 0.25));
  const fall = tween(0), lumps = LUMPS.map((l) => ({ l, tw: tween(0), b: body(g, P, 1.4), drawn: NaN }));
  const cable = mk("path", { class: "nf sil hi" }, g), ball = mk("ellipse", { class: "sil hi", rx: RB * S, ry: RB * S }, g);
  const cap = mk("path", { class: "nf" }, g);
  body(g, P, 1).of(boxF(W, 21, -1, 27, 5, 102, 107));

  const sp = spring(REST);
  let drawn = NaN, fell = NaN, over = null, back = value;
  function draw(now) {
    const k = tval(fall, now);
    if (k !== fell) { fell = k; block(k); }
    for (const o of lumps) {
      const t = tval(o.tw, now);
      if (t === o.drawn) continue;
      o.drawn = t;
      const [p, q, r, w] = o.l, z = p[2] + (q[2] - p[2]) * t * t;
      o.b.draw(boxF(at(lerp(p[0], q[0], t), lerp(p[1], q[1], t), w + t * 1.6), -r, -r * 0.8, r, r * 0.8, z, z + r * 1.4, [], r * 0.2));
    }
    if (Math.abs(sp.x - drawn) < 0.01) return;
    drawn = sp.x;
    const s = Math.sin(drawn * D), c = Math.cos(drawn * D), e = P(TIP[0] + s * LEN, TIP[1], TIP[2] - c * LEN), f = P(TIP[0] + s * (LEN - RB - 1), TIP[1], TIP[2] - c * (LEN - RB - 1));
    cable.setAttribute("d", seg(P(...TIP), f));
    ball.setAttribute("cx", e[0]); ball.setAttribute("cy", e[1]);
    cap.setAttribute("d", open([-1, -0.5, 0, 0.5, 1].map((k) => [e[0] + k * RB * S * 0.8, e[1] + RB * S * (0.22 - 0.22 * k * k)])));
  }
  const B = register(stage, (dt, now) => { const m = stepS(sp, dt); draw(now); return m || !tdone(fall, now) || lumps.some((o) => !tdone(o.tw, now)); });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over === null ? REST : clamp(over, HIT, 34 * back);
    const now = performance.now(), hit = over !== null && sp.t < -14;
    tset(fall, hit ? 1 : 0, now, 120);
    lumps.forEach((o, i) => tset(o.tw, hit ? 1 : 0, now, Math.abs(i - 1) * 60));
    read.textContent = over === null ? "rest" : `${Math.round(sp.t)}°`;
    B.wake();
  }
  const x0 = P(...TIP)[0], per = P(TIP[0] + LEN * Math.sin(20 * D), 0, 0)[0] - P(TIP[0], 0, 0)[0];
  bag.add(pointer(stage, {
    move: (p) => { over = ((p[0] - x0) / per) * 20; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { back = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "demolitionsite",
  means: "A half-demolished block and a wrecking ball: the ball swings to the pointer, and the broken floors come down when it strikes.",
  rules: [1, 2, 5, 8],
  range: [0.7, 1, 1.2],
  tour: [[150, 150], [230, 200], [280, 200], null],
  mount,
});
