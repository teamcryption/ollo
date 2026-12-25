/**
 * Intensive care room: the bed with its rails, a ventilator with two hoses, a
 * stack of pumps on a pole, a monitor, and the pendant that carries the
 * shelves on an arm from the wall. The arm follows the pointer round and
 * brings the pendant over the bed. At rest it is parked by the window,
 * bright. The slider is how quickly it follows.
 *
 * The pattern: one angle on a spring, aimed from the arm's pivot on a fixed
 * plane, which nothing on screen moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and the builders: boxes, turned boxes, drums, wall panels, lines and rods, all rounded, all opaque. */
function kit(svg, S, W, D, H) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-4, D, -4], [W, -4, -4], [W, D, -4], [-4, -4, H], [-4, D, H], [W, -4, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (to, d, cls = "nf lo") => mk("path", { class: cls, d }, to);
  const set = (s, T, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, T(a), T(b), z0, z1));
    return s;
  };
  const box = (to, ...q) => set(solid(to), (r) => r, ...q);
  // a box in a frame of its own, turned by a and standing at cx, cy
  const turn = (cx, cy, a) => (ring) => {
    const c = Math.cos(a), s = Math.sin(a);
    return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const tube = (s, x, y, R, z0, z1) => { put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1)); return s; };
  const drum = (to, ...q) => tube(solid(to), ...q);
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => path(to, poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))), cls);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => path(to, poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))), cls);
  const line = (to, pts, cls) => path(to, open(pts.map((q) => P(...q))), cls);
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 24).map((q) => [a + q.u, b + q.v]); };
  const rodD = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const rod = (to, pts, r, cls = "sil") => path(to, rodD(pts, r), cls);
  const shell = () => {
    box(g, -4, -4, W, D, -4, 0, 2);
    box(g, -4, -4, 0, D, 0, H, 0.8);
    box(g, 0, -4, W, 0, 0, H, 0.8);
  };
  return { C, P, front, g, path, set, box, turn, at, tube, drum, onX, onY, line, rodD, rod, shell };
}
const PX = 61, PY = 3, ARM = 53, ZA = 73, REST = 24, MAX = 109, MIN = 16, DEG = Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, path, set, box, turn, tube, drum, onX, onY, line, rod, shell } = kit(svg, 1.92, 118, 108, 80);
  shell();
  // the window and its blind
  onY(g, 0, 80, 26, 112, 66, 1.2, "sil"); onY(g, 0, 82, 28, 110, 64, 0.8, "nf lo");
  for (let z = 60; z > 44; z -= 4) line(g, [[82, 0, z], [110, 0, z]]);
  // the service rail and the monitor above the bed's head
  box(g, 0, 28, 3, 92, 30, 35, 0.8);
  for (const y of [36, 46, 74, 84]) path(g, poly(circ(1.4, 16).map((q) => P(3, y + q.u, 32.5 + q.v))));
  box(g, 0, 44, 4, 76, 44, 68, 1.2); onX(g, 4, 46, 46, 74, 66, 1, "nf lo");
  line(g, [[49, 59], [55, 59], [57, 64], [60, 54], [62, 59], [71, 59]].map(([y, z]) => [4, y, z]), "nf sil");
  line(g, [[4, 49, 50], [4, 71, 50]]);
  // the pump stack on its pole, two bags on the hook
  for (const [a, b] of [[-7, 0], [0, -7], [7, 0], [0, 7]]) rod(g, [[16, 24, 2], [16 + a, 24 + b, 1.4]], 1);
  rod(g, [[16, 24, 2], [16, 24, 68]], 0.9);
  line(g, [[16, 16, 66], [16, 16, 68], [16, 32, 68], [16, 32, 66]], "nf sil");
  for (const y of [13, 28]) onX(g, 16, y, 54, y + 7, 66, 2, "sil");
  for (const z of [14, 23, 32, 41]) { box(g, 13, 17, 22, 31, z, z + 8, 1); onX(g, 22, 19, z + 2, 25, z + 6, 0.6); }
  // the bed: frame on casters, mattress, raised head, pillow, blanket and rails
  for (const [x, y] of [[16, 48], [76, 48], [16, 72], [76, 72]]) drum(g, x, y, 2.4, 0, 4);
  box(g, 20, 50, 68, 70, 4, 10, 2);
  box(g, 8, 46, 12, 74, 6, 34, 1);
  box(g, 12, 46, 80, 74, 10, 15, 2);
  box(g, 14, 47, 78, 73, 15, 21, 3);
  path(g, poly(hull([47, 73].flatMap((y) => [[14, 20], [16, 34], [19, 36], [38, 22], [38, 20]].map(([x, z]) => P(x, y, z))))), "sil");
  path(g, poly(hull([52, 68].flatMap((y) => [[17, 35], [20, 38.6], [28, 32], [26, 29]].map(([x, z]) => P(x, y, z))))), "sil");
  box(g, 42, 45.6, 80, 74.4, 18, 23, 3);
  line(g, [[48, 45.6, 23], [48, 74.4, 23], [48, 74.4, 18]]);
  box(g, 80, 46, 84, 74, 6, 27, 1);
  for (const z of [22, 27.5]) rod(g, [[40, 76, z], [66, 76, z]], 0.9);
  for (const x of [42, 53, 64]) rod(g, [[x, 76, 15], [x, 76, 27.5]], 0.8);
  // the ventilator, its screen and the two hoses to the bed's head
  box(g, 14, 84, 36, 104, 3, 6, 2);
  box(g, 16, 86, 34, 102, 6, 30, 2);
  for (const z of [12, 18, 24]) line(g, [[34, 89, z], [34, 99, z]]);
  box(g, 18, 85, 30, 103, 30, 33, 1.4); box(g, 22, 85, 26, 103, 34, 50, 1.2); onX(g, 26, 87, 36, 101, 48, 1, "nf lo");
  line(g, [[26, 89, 40], [26, 91, 45], [26, 94, 45], [26, 95, 40], [26, 99, 40]], "nf sil");
  for (const k of [0, 3]) line(g, Array.from({ length: 21 }, (_, i) => { const t = i / 20; return [30 - 2 * t, lerp(86 + k, 66 + k * 0.5, t), 28 + 6 * t + 12 * Math.sin(Math.PI * t) - k * 0.6]; }), "nf sil");

  // the pendant: the bracket, the arm, the column, two shelves and what stands on them
  box(g, PX - 6, 0, PX + 6, 6, ZA - 7, ZA + 5, 1.4);
  const low = solid(g), unit = solid(g), neck = solid(g), top = solid(g), scr = solid(g), col = solid(g), arm = solid(g), cap = solid(g);
  for (const s of [low, unit, neck, top, scr, col, arm, cap]) s.sil.classList.add("hi");
  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (a.x === last) return;
    last = a.x;
    const t = last * DEG, x = PX + ARM * Math.cos(t), y = PY + ARM * Math.sin(t), U = turn(x, y, t * 0.5 + 0.1);
    set(low, U, -12, -11, 12, 11, 34, 36.5, 2);
    set(unit, U, -8.5, -8, 8.5, 8, 36.5, 45, 1.4);
    tube(neck, x, y, 3.2, 45, 49);
    set(top, U, -12, -11, 12, 11, 49, 51.5, 2);
    set(scr, U, -7, -8.5, 7, 8.5, 51.5, 62, 1.4);
    tube(col, x, y, 3.2, 62, ZA);
    set(arm, turn(PX, PY, t), 0, -3, ARM + 4, 3, ZA, ZA + 5, 3);
    tube(cap, x, y, 4.4, ZA + 5, ZA + 7);
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 44);
      if (Math.hypot(x - PX, y - PY) > 6) a.t = clamp(Math.atan2(Math.max(y - PY, 0), x - PX) / DEG, MIN, MAX);
    } else a.t = REST;
    read.textContent = p ? Math.round(a.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  draw();
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "icuroom",
  means: "An intensive care room: the pendant of shelves swings on its arm to follow the pointer, from the window to over the bed.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[190, 150], [250, 170], [332, 163], null],
  mount,
});
