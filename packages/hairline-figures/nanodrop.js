/**
 * Nanodrop: a microvolume spectrophotometer, a rounded bench body with a
 * screen on its front, a hinge block at the back and a sampling arm that
 * closes onto the droplet pedestal. The nearer the pointer comes to the
 * pedestal, the further the arm swings down, on a spring; far off it opens.
 * At rest the arm stands half open and the droplet is bright. The slider is
 * the reach.
 *
 * The pattern: a continuous answer (terrain's spring, on an angle); the hit is
 * on the body's top plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, rings, rrect, run, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const TOP = 14, PX = -22, PZ = 18, PED = [8, 0], LEN = 38, TH = 4, OPEN = 36, REST = 22;
const cyl = (cx, cy, R, n) => circ(R, n).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 70 * value;
  const C = Cam(45, 0.5, 3.6);
  fit(C, [[-32, -24, 0], [32, 24, 0], [32, -24, 0], [-32, 24, 0], [PX + 31, 0, PZ + 27], [PX, 0, PZ + 6]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the body, and the screen set into its front face
  const [br, bi] = rings(-32, -24, 32, 24, 12, 1.6);
  const body = solid(g);
  put(body, prism(P, front, br, bi, 0, TOP));
  mk("path", { class: "nf lo", d: poly([P(-18, 24, 3), P(12, 24, 3), P(12, 24, 11), P(-18, 24, 11)]) }, body.g);
  // the pedestal, with its droplet
  put(solid(g), prism(P, front, cyl(PED[0], PED[1], 4.5, 24), cyl(PED[0], PED[1], 3.4, 24), TOP, TOP + 3));
  const drop = flatDot(g, C, 2.2, "dot");
  place(drop, P(PED[0], PED[1], TOP + 3));
  // the hinge block at the back
  const [hr, hi] = rings(PX - 6, -9, PX + 6, 9, 4, 1);
  put(solid(g), prism(P, front, hr, hi, TOP, PZ + 3));

  // the arm: a rounded plate turning about the hinge (along y)
  const ring = rrect(0, -8, LEN, 8, 7, 6), inner = rrect(1.4, -6.6, LEN - 1.4, 6.6, 5.6, 6);
  const arm = solid(g);
  mk("path", { class: "nf lo", d: "" }, arm.g);
  const stud = arm.g.lastChild;
  const th = spring(REST);
  let last = NaN;
  function at(a, y, h, t) { return P(PX + a * Math.cos(t) - h * Math.sin(t), y, PZ + a * Math.sin(t) + h * Math.cos(t)); }
  function draw() {
    const deg = Math.round(th.x * 20) / 20;
    if (deg === last) return;
    last = deg;
    const t = rad(deg);
    const pts = ring.map((q) => at(q.u, q.v, 0, t)).concat(ring.map((q) => at(q.u, q.v, TH, t)));
    arm.sil.setAttribute("d", poly(hull(pts)));
    arm.cr.setAttribute("d", open(run(inner, front).map((q) => at(q.u, q.v, TH, t))));
    stud.setAttribute("d", poly(cyl(30, 0, 2.6, 16).map((q) => at(q.u, q.v, TH, t))));
  }
  draw();

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = -1;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], TOP), d = Math.hypot(x - PED[0], y - PED[1]);
      if (d < reach) t = clamp(1 - d / reach, 0, 1);
    }
    th.t = t < 0 ? REST : lerp(OPEN, 0, Math.min(1, t * 1.4));
    arm.sil.classList.toggle("hi", t >= 0);
    drop.setAttribute("class", t >= 0 ? "dot m" : "dot");
    read.textContent = t < 0 ? "rest" : Math.round(12 + t * t * 880) + " ng/µl";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = 70 * v; }, destroy: bag.dispose };
}

hairline({
  name: "nanodrop",
  means: "A microvolume spectrophotometer: its sampling arm swings down onto the droplet pedestal as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.4],
  tour: [[218, 164], [196, 150], [250, 196], null],
  mount,
});
