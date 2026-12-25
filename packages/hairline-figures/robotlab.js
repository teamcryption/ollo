/**
 * Robotics lab: a two-wall lab. A robot arm stands on its plinth, a walking
 * robot hangs by a strap from its test stand, and a course of steps and a
 * ramp runs along the front; a wide screen and a window are on the walls.
 * The pointer is where the arm should reach: turret, shoulder and elbow each
 * follow on a spring. At rest the arm leans over a ball on the course's
 * first step, its forearm and gripper bright. The slider is how quickly the joints follow.
 *
 * The pattern: a continuous aim (springs on joint angles from a two-link
 * reach); the hit is on a fixed plane over the floor.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.8, BASE = [-24, -4], SH = 25, L1 = 42, L2 = 39, HZ = 22, WALL = 74;
const REST = [-22, 37];
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
/** Turret, shoulder and forearm angles that put the wrist over [x, y]. */
function solve(x, y) {
  const dx = x - BASE[0], dy = y - BASE[1], h = Math.max(20, Math.hypot(dx, dy)), dz = HZ + 9 - SH, r = Math.min(Math.hypot(h, dz), L1 + L2 - 1);
  const a = Math.atan2(dz, h) + Math.acos(clamp((L1 * L1 + r * r - L2 * L2) / (2 * L1 * r), -1, 1));
  return [Math.atan2(dy, dx), a, a - Math.PI + Math.acos(clamp((L1 * L1 + L2 * L2 - r * r) / (2 * L1 * L2), -1, 1))];
}

/** Small builders on one camera: boxes, round posts, round bars, lines and flat outlines. */
function kit(C, P) {
  const front = facing(C);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.6, b = 0.9) => { const s = solid(to); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const cyl = (s, x, y, r, z0, z1, b = 0.9) => { put(s, prism(P, front, at(circ(r, 28), x, y), at(circ(r - b, 28), x, y), z0, z1)); return s; };
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * C.S * Math.cos(i * Math.PI / 8), b + r * C.S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const flat = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: poly(pts.map((q) => P(...q))) }, to);
  return { box, cyl, bar, line, flat };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-66, -50, -4], [66, 56, -4], [66, -50, -4], [-66, 56, -4], [-66, -50, WALL], [66, -50, WALL]], 200, 166);
  const P = proj(C), { box, cyl, bar, line, flat } = kit(C, P);
  const g = mk("g", {}, svg);
  box(g, -66, -50, 66, 56, -4, 0, 4, 2);
  box(g, -66, -50, 66, -46, 0, WALL, 1.5);
  box(g, -66, -50, -62, 56, 0, WALL, 1.5);
  // the wall screen with its plotted gait, and the window with a mullion
  flat(g, rrect(-44, 34, 8, 62, 2, 3).map((q) => [q.u, -46, q.v]), "nf");
  line(g, Array.from({ length: 37 }, (_, i) => [-39 + i * 1.17, -46, 48 + 7 * Math.sin(i * 0.52)]));
  flat(g, rrect(0, 24, 44, 58, 2, 3).map((q) => [-62, q.u, q.v])); line(g, [[-62, 22, 24], [-62, 22, 58]]); line(g, [[-62, 0, 41], [-62, 44, 41]]);

  // the walking robot on its stand: post and boom behind, then the body from the feet up
  const RX = 38, RY = -18, b = (pts, r, cls = "sil") => mk("path", { class: cls, d: bar(pts, r) }, g);
  box(g, RX - 18, -42, RX + 18, -4, 0, 4, 3, 1.4);
  box(g, RX - 3, -40, RX + 3, -34, 4, 68, 1.4);
  for (const s of [-1, 1]) {
    box(g, RX + s * 6 - 3.2, RY - 4, RX + s * 6 + 3.2, RY + 7, 5, 8, 1.6);
    b([[RX + s * 6, RY, 9], [RX + s * 6, RY + 3, 18]], 2); b([[RX + s * 6, RY + 3, 18], [RX + s * 5, RY, 27]], 2.5);
  }
  box(g, RX - 8, RY - 4, RX + 8, RY + 4, 26, 31, 2);
  b([[RX - 12, RY, 45], [RX - 14, RY + 1, 35]], 2.2); b([[RX - 14, RY + 1, 35], [RX - 13, RY + 10, 31]], 1.8);
  box(g, RX - 10, RY - 6, RX + 10, RY + 5, 31, 48, 4, 1.4);
  flat(g, rrect(RX - 5, 36, RX + 5, 43, 2, 3).map((q) => [q.u, RY + 5, q.v]));
  b([[RX + 12, RY, 45], [RX + 14, RY + 1, 35]], 2.2); b([[RX + 14, RY + 1, 35], [RX + 13, RY + 10, 31]], 1.8);
  box(g, RX - 5.5, RY - 4.5, RX + 5.5, RY + 4.5, 49, 58, 3, 1);
  flat(g, rrect(RX - 3.6, 51.4, RX + 3.6, 55, 1.6, 3).map((q) => [q.u, RY + 4.5, q.v]), "");
  line(g, [[RX - 3, RY, 58], [RX, RY, 68]], "nf"); line(g, [[RX + 3, RY, 58], [RX, RY, 68]], "nf");
  box(g, RX - 2.5, -40, RX + 2.5, RY + 3, 67, 71, 1.2);

  // the arm's plinth, then the test course: three steps up, a deck and a ramp down
  box(g, BASE[0] - 13, BASE[1] - 13, BASE[0] + 13, BASE[1] + 13, 0, 7, 3, 1.4);
  box(g, -30, 24, 10, 50, 0, 5, 1.2); box(g, -14, 24, 10, 50, 5, 10, 1.2); box(g, 2, 24, 24, 50, 5, 15, 1.2);
  const ramp = [[24, 15], [58, 1], [58, 0], [24, 0]];
  mk("path", { class: "sil", d: poly(hull(ramp.flatMap(([x, z]) => [P(x, 24, z), P(x, 50, z)]))) }, g);
  line(g, [[24, 49, 15], [57, 49, 1]]); for (const t of [0.25, 0.5, 0.75]) line(g, [[24 + 34 * t, 26, 15 - 14 * t], [24 + 34 * t, 48, 15 - 14 * t]]);
  mk("path", { d: bar([[-22, 37, 9.5]], 4.5) }, g);

  // the arm, over everything it can reach
  const arm = mk("g", {}, g), el = {};
  cyl(solid(arm), BASE[0], BASE[1], 8.5, 7, 12, 1.2);
  cyl(solid(arm), BASE[0], BASE[1], 6, 12, SH - 3);
  for (const n of ["sj", "up", "ej", "fo", "wr", "pa", "fa", "fb"]) el[n] = mk("path", { class: "sil" }, arm);
  for (const n of ["fo", "wr", "pa", "fa", "fb"]) el[n].classList.add("hi");
  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const J = solve(...REST).map((x) => spring(x, opt(value)));
  let last = "";
  function draw() {
    const [y, a, f] = J.map((s) => s.x), key = [y, a, f].map((x) => x.toFixed(4)).join();
    if (key === last) return;
    last = key;
    const dir = (p) => [Math.cos(p) * Math.cos(y), Math.cos(p) * Math.sin(y), Math.sin(p)], add = (p, d, s) => p.map((x, i) => x + d[i] * s);
    const s0 = [...BASE, SH], e = add(s0, dir(a), L1), w = add(e, dir(f), L2), n = [-Math.sin(y), Math.cos(y), 0], dn = [0, 0, -1], h = add(w, dn, 6);
    const set = (k, pts, r) => el[k].setAttribute("d", bar(pts, r));
    set("sj", [add(s0, n, -3), add(s0, n, 3)], 6.6); set("up", [s0, e], 5); set("ej", [add(e, n, -2.4), add(e, n, 2.4)], 5.2); set("fo", [e, w], 3.8);
    set("wr", [w, h], 2.8); set("pa", [add(h, n, -4), add(h, n, 4)], 1.5);
    set("fa", [add(h, n, -4), add(add(h, n, -3.4), dn, 7)], 1.1); set("fb", [add(h, n, 4), add(add(h, n, 3.4), dn, 7)], 1.1);
  }
  const B = register(stage, (dt) => { const m = J.reduce((go, s) => stepS(s, dt) || go, false); draw(); return m; });
  bag.add(B.unregister);

  function aim(x, y) { solve(x, y).forEach((t, i) => { J[i].t = i ? t : J[0].t + wrap(t - J[0].t); }); B.wake(); }
  function leave() { aim(...REST); read.textContent = "rest"; }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, HZ - 6);
    if (x < -90 || x > 84 || y < -80 || y > 80) return leave();
    // the reach is kept in front of the walls and clear of the stand
    const ty = clamp(y, -22, 52), tx = clamp(x, -50, ty < 6 ? 12 : 44);
    aim(tx, ty);
    read.textContent = Math.round(((Math.atan2(ty - BASE[1], tx - BASE[0]) * 180) / Math.PI + 360) % 360) + "°";
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { for (const s of J) Object.assign(s, opt(v)); }, destroy: bag.dispose };
}

hairline({
  name: "robotlab",
  means: "A robotics lab: the arm on its plinth reaches for the pointer over the test course, beside a walking robot strapped to its stand.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 2],
  tour: [[70, 191], [201, 241], [150, 235], null],
  mount,
});
