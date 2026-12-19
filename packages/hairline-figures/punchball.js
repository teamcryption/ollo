/**
 * Punch ball: the arcade strength tester, a tall cabinet on a plinth with a
 * round dial near its top and a leather ball held out on a hinged arm. The
 * pointer pushes the ball down: the lower the pointer, the further the arm
 * swings down, and the dial's needle climbs with it. At rest the ball hangs
 * just off level, bright, and the needle sits near zero. The slider is how
 * quickly the arm follows (a stiffer or softer spring).
 *
 * The pattern: a continuous value (terrain's spring, on one push); the hit is
 * a fixed band of the frame, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const FX = 14, DZ = 64, DR = 10, PZ = 42, ARM = 24, BR = 8, REST_P = 0.08;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const n = Math.hypot(...a); return a.map((x) => x / n); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  const far = [FX + ARM + BR, 0, PZ - BR], low = [FX + ARM * Math.cos(0.8) + BR, 0, PZ - ARM * Math.sin(0.8) - BR];
  fit(C, [[-20, -18, 0], [20, 18, 0], [20, -18, 0], [-20, 18, 0], [-14, -13, 80], [14, 13, 80], far, low, [FX + ARM + BR, 0, PZ + BR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-20, -18, 20, 18, 4, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, 5));
  const [cr, ci] = rings(-FX, -13, FX, 13, 3.5, 1.2);
  put(solid(g), prism(P, front, cr, ci, 5, 80));
  // the dial, on the cabinet's +x face
  const onFace = (r, a, dx = 0.3) => P(FX + dx, -Math.sin(a) * r, DZ + Math.cos(a) * r);
  const circle = (r) => Array.from({ length: 40 }, (_, i) => onFace(r, (i / 40) * Math.PI * 2));
  mk("path", { class: "sil", d: poly(circle(DR)) }, g);
  mk("path", { class: "nf lo", d: poly(circle(DR - 1.4)) }, g);
  let ticks = "";
  for (let i = 0; i <= 6; i++) { const a = ((-120 + i * 40) * Math.PI) / 180; ticks += seg(onFace(6.2, a), onFace(DR - 2.4, a)); }
  mk("path", { class: "nf lo", d: ticks }, g);
  const needle = mk("path", { class: "nf sil" }, g);
  place(mk("circle", { class: "dot m", r: 1.6 }, g), onFace(0, 0));
  // the hinge, the arm and the ball
  const [hr, hi] = rings(FX - 1, -4, FX + 3, 4, 1.2, 0.5);
  put(solid(g), prism(P, front, hr, hi, PZ - 5, PZ + 5));
  const arm = solid(g);
  const ball = mk("path", { class: "sil hi" }, g);
  const ballR = Math.abs(P(BR * Math.SQRT1_2, -BR * Math.SQRT1_2, 0)[0] - P(0, 0, 0)[0]);
  const seam = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST_P, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function tube(a, b, r) {
    const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = norm(cross(d, [0, 0, 1])), v = cross(d, u);
    const ring = (c) => Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return P(...c.map((x, j) => x + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
    return poly(hull(ring(a).concat(ring(b))));
  }
  function draw() {
    const p = sp.x;
    if (Math.abs(p - drawn) < 1e-4) return;
    drawn = p;
    const b = 0.06 + 0.74 * p, c = [FX + 2 + ARM * Math.cos(b), 0, PZ - ARM * Math.sin(b)];
    arm.sil.setAttribute("d", tube([FX + 1, 0, PZ], c, 1.8));
    const bc = P(...c); ball.setAttribute("d", poly(Array.from({ length: 32 }, (_, i) => [bc[0] + ballR * Math.cos(i / 32 * Math.PI * 2), bc[1] + ballR * Math.sin(i / 32 * Math.PI * 2)])));
    const sm = Array.from({ length: 17 }, (_, i) => { const t = (i / 16) * Math.PI; return P(c[0] + BR * Math.cos(t) * 0.35, c[1] - BR * Math.cos(t) * 0.94, c[2] + BR * Math.sin(t) * 0.94); });
    seam.setAttribute("d", open(sm));
    const a = ((-120 + 240 * p) * Math.PI) / 180;
    needle.setAttribute("d", seg(onFace(0, 0, 0.5), onFace(DR - 2.2, a, 0.5)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const by = P(FX + ARM, 0, PZ)[1];
  function aim(pt) {
    const on = !!pt;
    sp.t = on ? clamp((pt[1] - by + 20) / 90, 0, 1) : REST_P;
    ball.classList.toggle("hi", !on);
    needle.classList.toggle("hi", on);
    read.textContent = on ? Math.round(sp.t * 200) + " kg" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => aim(Math.abs(p[0] - 200) < 170 && p[1] > 20 && p[1] < 300 ? p : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "punchball",
  means: "A punch ball strength tester: the pointer pushes the ball down on its arm and the dial's needle climbs.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[263, 150], [263, 191], [270, 250], null],
  mount,
});
