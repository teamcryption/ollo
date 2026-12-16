/**
 * Bioreactor: a stirred-tank bioreactor, a glass vessel on a plinth under a
 * head plate with ports and a drive motor, a shaft down the middle carrying
 * two six-blade turbines. The nearer the pointer comes to the vessel, the
 * faster the turbines spin and the deeper the vortex pulls the liquid down;
 * away, they spin down and stop. At rest the motor is bright. The slider is
 * the reach.
 *
 * The pattern: a continuous answer on a spring; the hit is the screen distance
 * to the vessel's resting middle, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 18, Z0 = 8, Z1 = 62, LIQ = 47, IMP = [18, 33], SPIN = 14;
const cyl = (cx, cy, r, n) => circ(r, n).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 120 * value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-26, -26, 0], [26, 26, 0], [26, -26, 0], [-26, 26, 0], [0, 0, 88]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [pr, pi] = rings(-26, -26, 26, 26, 11, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, Z0));
  // the glass: a silhouette with no fill, so the stirrer shows through
  const glass = solid(g);
  glass.sil.setAttribute("class", "sil nf");
  put(glass, prism(P, front, cyl(0, 0, R, 48), null, Z0, Z1));
  const surf = mk("path", { class: "nf lo", d: poly(cyl(0, 0, R - 0.6, 48).map((q) => P(q.u, q.v, LIQ))) }, g);
  const vortex = mk("path", { class: "nf lo" }, g);
  const blades = mk("path", { class: "nf sil" }, g);
  mk("path", { class: "nf lo", d: seg(P(0, 0, Z1), P(0, 0, IMP[0] - 3)) }, g);
  // the head plate, its ports and the motor, far to near
  put(solid(g), prism(P, front, cyl(0, 0, R + 3, 48), cyl(0, 0, R + 1.6, 48), Z1, Z1 + 4));
  put(solid(g), prism(P, front, cyl(-12, -7, 2.6, 16), cyl(-12, -7, 1.6, 16), Z1 + 4, Z1 + 10));
  const motor = solid(g);
  put(motor, prism(P, front, cyl(0, 0, 8, 32), cyl(0, 0, 6.8, 32), Z1 + 4, Z1 + 22));
  put(solid(g), prism(P, front, cyl(0, 0, 4.5, 24), cyl(0, 0, 3.4, 24), Z1 + 22, Z1 + 25));
  put(solid(g), prism(P, front, cyl(12, 9, 2.6, 16), cyl(12, 9, 1.6, 16), Z1 + 4, Z1 + 12));

  const sp = spring(0);
  let phi = 0.35, target = 0, lastKey = "";
  function draw() {
    const s = Math.max(0, sp.x), key = phi.toFixed(3) + "," + s.toFixed(3);
    if (key === lastKey) return;
    lastKey = key;
    let d = "";
    for (const z of IMP) {
      d += poly(cyl(0, 0, 5.5, 20).map((q) => P(q.u, q.v, z)));
      for (let k = 0; k < 6; k++) {
        const a = phi + (k * Math.PI) / 3, c = Math.cos(a), si = Math.sin(a);
        d += poly([P(4 * c, 4 * si, z - 3), P(9.5 * c, 9.5 * si, z - 3), P(9.5 * c, 9.5 * si, z + 3), P(4 * c, 4 * si, z + 3)]);
      }
    }
    blades.setAttribute("d", d);
    const D = s * 20, pts = [];
    for (let i = 0; i <= 24; i++) { const u = -R + 0.6 + (i / 24) * (2 * R - 1.2); pts.push(P(u * 0.707, -u * 0.707, LIQ - D * Math.exp(-((u / 6) ** 2)))); }
    vortex.setAttribute("d", D > 0.3 ? open(pts) : "");
  }
  draw();

  const B = register(stage, (dt) => {
    const m = stepS(sp, dt), s = Math.max(0, sp.x);
    if (s > 0.002) phi = (phi + s * SPIN * dt) % (Math.PI * 2);
    draw();
    return m || s > 0.002;
  });
  bag.add(B.unregister);

  function aim(p) {
    let t = -1;
    if (p) {
      const c = P(0, 0, 35), d = Math.hypot(p[0] - c[0], p[1] - c[1]);
      if (d < reach) t = clamp(1 - d / reach, 0.08, 1);
    }
    target = t < 0 ? 0 : t;
    sp.t = target;
    blades.classList.toggle("hi", t >= 0);
    motor.sil.classList.toggle("hi", t < 0);
    read.textContent = t < 0 ? "rest" : Math.round(40 + t * 1160) + " rpm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = 120 * v; }, destroy: bag.dispose };
}

hairline({
  name: "bioreactor",
  means: "A stirred bioreactor: its turbines spin faster and the vortex deepens as the pointer nears the vessel.",
  rules: [1, 3, 5, 7],
  range: [0.6, 1, 1.4],
  tour: [[200, 162], [230, 120], [200, 200], null],
  mount,
});
