/**
 * Hoof gauge: a farrier's angle gauge, a flat base bar with a quarter-round
 * protractor plate standing at one end and an arm hinged at its centre. The
 * pointer is where the hoof wall leans: the arm swings up toward it on a
 * spring, and the read-out gives the angle. At rest the arm stands at a low
 * angle, the hinge bright. The slider is the steepest the arm goes.
 *
 * The pattern: a continuous aim (a spring on an angle); the hit maps the
 * pointer onto the arm's own fixed plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, flatDot, hull, open, place, poly, prism, proj, rad, rings, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HX = 6, HZ = 3, RP = 34, AL = 50, REST = 28;
const E = [0.6124, 0.6124, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 3.8);
  fit(C, [[-2, -6, 0], [62, 6, 0], [HX, 0, HZ + AL + 2], [HX + AL, 0, HZ], [HX, -6, HZ + RP]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-2, -6, 62, 6, 2.5, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, HZ));
  // the protractor: a quarter round plate standing in the xz plane
  const arc = (r, y) => { const o = [P(HX, y, HZ)]; for (let i = 0; i <= 24; i++) { const t = (i / 24) * (Math.PI / 2); o.push(P(HX + r * Math.cos(t), y, HZ + r * Math.sin(t))); } return o; };
  const plate = solid(g);
  plate.sil.setAttribute("d", poly(hull(arc(RP, -6).concat(arc(RP, -4.4)))));
  plate.cr.setAttribute("d", open(arc(RP - 1.6, -4.4).slice(1)));
  let ticks = "";
  for (let d = 10; d < 90; d += 10) { const t = rad(d), c = Math.cos(t), s = Math.sin(t); ticks += seg(P(HX + (RP - 7) * c, -4.4, HZ + (RP - 7) * s), P(HX + (RP - 3.5) * c, -4.4, HZ + (RP - 3.5) * s)); }
  mk("path", { d: ticks, class: "nf lo" }, g);
  const arm = solid(g);
  const pin = flatDot(g, C, 1.2, "dot");
  place(pin, P(HX, 3.2, HZ + 1));
  const sp = spring(REST);
  let last = NaN;

  function draw(d) {
    if (d === last) return;
    last = d;
    const c = Math.cos(rad(d)), s = Math.sin(rad(d));
    const W = (q, w) => P(HX + q.u * c - w * s, q.v, HZ + 1 + q.u * s + w * c);
    const ring = rrect(-4, -3, AL, 3, 2.5, 4), inner = rrect(-3, -2, AL - 1, 2, 1.5, 4);
    const keep = (q) => q.nu * (c * E[0] + s * E[2]) + q.nv * E[1] > 0;
    arm.sil.setAttribute("d", poly(hull(ring.map((q) => W(q, 0)).concat(ring.map((q) => W(q, 2))))));
    arm.cr.setAttribute("d", open(run(inner, keep).map((q) => W(q, 2))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(Math.round(sp.x * 100) / 100); return m; });
  bag.add(B.unregister);

  // the pointer on the arm's plane (y = 0): solve P(x, 0, z) = point
  const O = P(0, 0, 0), ax = P(1, 0, 0), az = P(0, 0, 1);
  const a1 = [ax[0] - O[0], ax[1] - O[1]], a2 = [az[0] - O[0], az[1] - O[1]], det = a1[0] * a2[1] - a1[1] * a2[0];
  function setTarget(p) {
    let over = false, t = REST;
    if (p) {
      const dx = p[0] - O[0], dy = p[1] - O[1];
      const x = (dx * a2[1] - dy * a2[0]) / det, z = (a1[0] * dy - a1[1] * dx) / det;
      if (x > -25 && x < 95 && z > -15 && z < 85) { over = true; t = clamp((Math.atan2(z - HZ, x - HX) * 180) / Math.PI, 5, max); }
    }
    sp.t = t;
    arm.sil.classList.toggle("hi", over);
    pin.setAttribute("class", over ? "dot off" : "dot");
    read.textContent = over ? Math.round(t) + "°" : "rest";
    B.wake();
  }
  setTarget(null);
  bag.add(pointer(stage, { move: setTarget, leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "hoofgauge",
  means: "A farrier's hoof gauge: the hinged arm swings up toward the pointer along its protractor, and the read-out gives the angle.",
  rules: [1, 3, 5, 8],
  range: [40, 60, 80],
  tour: [[281, 262], [200, 152], [165, 95], null],
  mount,
});
