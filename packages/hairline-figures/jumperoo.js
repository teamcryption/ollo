/**
 * Jumperoo: an activity jumper. A round base, three posts with hooks, and a
 * toy tray holding a fabric seat, hung from the hooks on three coil springs.
 * The pointer is where the child pushes off: the seat bounces down on its
 * springs and leans toward the pointer, deeper the nearer it is. At rest the
 * seat hangs a little low and off-centre, its tray bright. The slider is the
 * depth of the bounce.
 *
 * The pattern: a continuous lean (terrain's spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, hull, poly, open, proj, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 46, RP = 44, TOP = 80, T0 = 42, RO = 30, RI = 15, ANG = [-165, -45, 75].map((a) => (a * Math.PI) / 180);
const REST = [3, -2, 3];
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [-RP, -11, TOP + 4], [31, -31, TOP + 4], [11, RP, TOP + 4]], 200, 166);
  const P = proj(C);
  const ringAt = (ring, z) => ring.map((q) => P(q.u, q.v, z));
  const cylV = (x, y, r, z0, z1) => ({ sil: poly(hull(ringAt(disc(x, y, r, 16), z0).concat(ringAt(disc(x, y, r, 16), z1)))), crease: poly(ringAt(disc(x, y, r - 0.8, 16), z1)) });
  const g = mk("g", {}, svg);
  put(solid(g), { sil: poly(hull(ringAt(disc(0, 0, RB, 72), 0).concat(ringAt(disc(0, 0, RB, 72), 3)))), crease: poly(ringAt(disc(0, 0, RB - 2.5, 72), 3)) });

  const posts = ANG.map((a, k) => {
    const x = RP * Math.cos(a), y = RP * Math.sin(a), hx = (RP - 9) * Math.cos(a), hy = (RP - 9) * Math.sin(a);
    return { k, a, x, y, hook: [hx, hy, TOP - 3], far: x + y < 0 };
  });
  function drawPost(p, parent) {
    const grp = mk("g", {}, parent);
    put(solid(grp), cylV(p.x, p.y, 2.6, 3, TOP));
    // the hook: an arm reaching in over the seat
    const arm = [];
    for (const r of [RP, RP - 9]) arm.push(...ringAt(disc(r * Math.cos(p.a), r * Math.sin(p.a), 1.8, 12), TOP), ...ringAt(disc(r * Math.cos(p.a), r * Math.sin(p.a), 1.8, 12), TOP + 3));
    mk("path", { d: poly(hull(arm)), class: "sil" }, grp);
    p.spring = mk("path", { class: "nf" }, parent);
  }
  // far post and its spring behind the seat
  posts.filter((p) => p.far).forEach((p) => drawPost(p, g));
  const cup = mk("path", { class: "sil" }, g);
  const tray = solid(g);
  tray.sil.classList.add("hi");
  const hole = mk("path", { class: "nf" }, g);
  const toys = [0, 1].map(() => solid(g));
  const knob = mk("path", { class: "nf" }, g);
  posts.filter((p) => !p.far).forEach((p) => drawPost(p, g));

  const sx = spring(REST[0]), sy = spring(REST[1]), sd = spring(REST[2]);
  let last = "";

  function coil(a, b) {
    const pa = P(...a), pb = P(...b), dx = pb[0] - pa[0], dy = pb[1] - pa[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, pts = [pa];
    const N = 12;
    for (let i = 1; i < N; i++) { const t = i / N, s = i % 2 ? 2.6 : -2.6; pts.push([pa[0] + dx * t + nx * s, pa[1] + dy * t + ny * s]); }
    pts.push(pb);
    return open(pts);
  }

  function draw() {
    const key = sx.x.toFixed(2) + sy.x.toFixed(2) + sd.x.toFixed(2);
    if (key === last) return;
    last = key;
    const cx = sx.x, cy = sy.x, z = T0 - sd.x;
    cup.setAttribute("d", poly(hull(ringAt(disc(cx, cy, RI, 32), z).concat(ringAt(disc(cx * 1.3, cy * 1.3, 11, 24), z - 21)))));
    put(tray, { sil: poly(hull(ringAt(disc(cx, cy, RO, 64), z).concat(ringAt(disc(cx, cy, RO, 64), z + 3)))), crease: poly(ringAt(disc(cx, cy, RO - 2.2, 64), z + 3)) });
    hole.setAttribute("d", poly(ringAt(disc(cx, cy, RI, 40), z + 3)));
    [[-20, 2.8, 5], [160, 3.4, 4]].forEach(([deg, r, h], i) => {
      const a = (deg * Math.PI) / 180, x = cx + 22 * Math.cos(a), y = cy + 22 * Math.sin(a);
      put(toys[i], cylV(x, y, r, z + 3, z + 3 + h));
    });
    const a = (70 * Math.PI) / 180, kx = cx + 22 * Math.cos(a), ky = cy + 22 * Math.sin(a), dome = [];
    for (const [r, h] of [[4, 0], [3.4, 2], [2, 3.4], [0.6, 4]]) dome.push(...ringAt(disc(kx, ky, r, 16), z + 3 + h));
    knob.setAttribute("d", poly(hull(dome)));
    for (const p of posts) p.spring.setAttribute("d", coil(p.hook, [cx + (RO - 2) * Math.cos(p.a), cy + (RO - 2) * Math.sin(p.a), z + 3]));
  }

  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(sy, dt), c = stepS(sd, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function aim(over) {
    if (!over) { [sx.t, sy.t, sd.t] = REST; read.textContent = "rest"; }
    else {
      const [x, y] = over, r = Math.hypot(x, y) || 1, f = 1 - clamp(r / 90, 0, 1) * 0.69, lean = Math.min(7, r * 0.12);
      sx.t = (x / r) * lean; sy.t = (y / r) * lean; sd.t = clamp(4 + 12 * f * depth, 0, 18);
      read.textContent = Math.round(sd.t) + " cm";
    }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const w = unproj(C, p[0], p[1], 0); aim(Math.hypot(w[0], w[1]) > 95 ? null : w); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { depth = v; }, destroy: bag.dispose };
}

hairline({
  name: "jumperoo",
  means: "An activity jumper: the seat bounces down on its springs and leans toward the pointer, deeper the nearer it is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.5],
  tour: [[200, 147], [255, 210], [150, 220], null],
  mount,
});
