/**
 * Veranda house: a wide low house under a hipped roof with a chimney, a
 * deep porch wrapping its front and side on slim posts, steps up to it, and
 * a swing seat hung from the porch roof. The pointer near the swing sets it
 * swinging out and lifts the porch roof off its posts, more the closer it
 * comes. At rest the seat hangs a little out, bright. The slider is the reach.
 *
 * The pattern: one answer to distance (terrain), two springs, measured on
 * the ground plane, which never moves.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 126, Y = 88, FZ = 4, EZ = 26, PZ = 22, SX = 72, SY = 74, CH = 12, LIFT = 14, SW = 30, REST = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[0, 0, -4], [X, Y + 8, -4], [X, 0, -4], [0, Y + 8, -4], [50, 33, 52], [X, Y, PZ + 2 + LIFT]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const set = (s, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const box = (...a) => set(solid(g), ...a);
  const line = (d, cls = "nf lo") => mk("path", { d, class: cls }, g);
  const rect = (pts) => poly(pts.map((q) => P(...q)));

  // ground, porch deck, steps, the house with door and windows
  box(-2, -2, X + 2, Y + 10, -4, 0, 4, 1.4);
  box(2, 2, X - 2, Y - 2, 0, FZ, 1.5, 1);
  box(40, Y - 2, 56, Y + 6, 0, FZ * 0.66, 0.8, 0.5);
  box(40, Y - 2, 56, Y + 2.5, FZ * 0.66 - 0.1, FZ - 0.05, 0.8, 0.5);
  box(6, 6, 96, 60, FZ, EZ, 1, 0.8);
  let d = rect([[44, 60, FZ], [54, 60, FZ], [54, 60, 20], [44, 60, 20]]) + seg(P(52, 60, 11), P(52, 60, 12));
  for (const x of [14, 70]) d += rect([[x, 60, 10], [x + 14, 60, 10], [x + 14, 60, 20], [x, 60, 20]]) + seg(P(x + 7, 60, 10), P(x + 7, 60, 20));
  for (const y of [16, 38]) d += rect([[96, y, 10], [96, y + 12, 10], [96, y + 12, 20], [96, y, 20]]) + seg(P(96, y + 6, 10), P(96, y + 6, 20));
  line(d, "nf");
  // the hipped roof and its chimney
  const foot = rrect(3, 3, 99, 63, 1, 4), top = rrect(36, 31, 66, 35, 1, 4), inner = rrect(37, 32, 65, 34, 0.5, 4);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, EZ).concat(ringAt(P, top, 52)))), crease: open(ringAt(P, run(inner, front), 52)) });
  line(seg(P(4, 62, EZ), P(36.5, 33, 52)) + seg(P(98, 62, EZ), P(65.5, 33, 52)) + seg(P(98, 4, EZ), P(65.5, 33, 52)));
  box(72, 16, 78, 22, 40, 58, 0.8, 0.6);

  // the posts, the swing, then the porch roof over them
  const posts = [[120, 8], [120, 34], [8, 82], [36, 82], [120, 60], [64, 82], [92, 82], [120, 82]];
  for (const [x, y] of posts.sort((a, b) => a[0] + a[1] - b[0] - b[1])) box(x - 1.5, y - 1.5, x + 1.5, y + 1.5, FZ, PZ, 0.6, 0.4);
  const chains = mk("path", { class: "nf lo" }, g), seat = solid(g), back = solid(g);
  const roofA = solid(g), roofB = solid(g);
  const lift = spring(0), sw = spring(REST);
  let last = "";
  function draw() {
    const key = lift.x.toFixed(2) + sw.x.toFixed(2);
    if (key === last) return; last = key;
    const z0 = PZ + lift.x, a = (sw.x * Math.PI) / 180, L = z0 - (FZ + 7);
    const sy = SY + L * Math.sin(a), sz = z0 - L * Math.cos(a);
    chains.setAttribute("d", seg(P(SX, SY, z0), P(SX, sy, sz)) + seg(P(SX + 16, SY, z0), P(SX + 16, sy, sz)) + seg(P(SX, SY, z0), P(SX, sy - 3, sz + 8)) + seg(P(SX + 16, SY, z0), P(SX + 16, sy - 3, sz + 8)));
    set(seat, SX - 1, sy - 3, SX + 17, sy + 3, sz - 1.5, sz, 1, 0.6);
    set(back, SX - 1, sy - 3.5, SX + 17, sy - 2, sz, sz + 8, 0.6, 0.5);
    set(roofB, 97, 2, X, 62, z0, z0 + 2, 1, 0.8);
    set(roofA, 2, 62, X, Y, z0, z0 + 2, 1, 0.8);
  }

  const B = register(stage, (dt) => { const m = stepS(lift, dt) | stepS(sw, dt); draw(); return !!m; });
  bag.add(B.unregister);

  let was = null;
  function aim(p) {
    let on = false, f = 0;
    if (p) {
      const [wx, wy] = unproj(C, p[0], p[1], 0);
      if (wx > -4 && wx < X + 4 && wy > -4 && wy < Y + 10) { on = true; const dd = Math.hypot(wx - SX - 8, wy - SY) / (50 * (0.6 + reach)); f = Math.max(0.1, Math.exp(-dd * dd)); }
    }
    lift.t = on ? LIFT * f : 0; sw.t = on ? SW * f : REST;
    seat.sil.classList.toggle("hi", !on); roofA.sil.classList.toggle("hi", on); roofB.sil.classList.toggle("hi", on);
    const txt = on ? Math.round(sw.t) + "°" : "rest";
    if (txt !== was) { was = txt; read.textContent = txt; }
    B.wake();
  }
  draw(); aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "verandahouse",
  means: "A low house with a wraparound porch: near the swing seat, the seat swings out and the porch roof lifts off its posts.",
  rules: [1, 3, 5, 8],
  range: [0, 0.6, 1.4],
  tour: [[189, 203], [150, 186], [240, 206], null],
  mount,
});
