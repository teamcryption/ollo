/**
 * Outboard: a boat's stern, its transom with a clamp bracket, and an outboard
 * motor hung on it: cowling, leg, cavitation plate, gearcase and a three-blade
 * propeller. The pointer is where the propeller should go: the motor tilts
 * up on its clamp toward it, on a spring. At rest it trails a little, the
 * propeller bright. The slider is the highest tilt.
 *
 * The pattern: a continuous tilt (a spring on an angle); the hit solves the
 * pointer in the motor's fixed plane of swing, never the motor.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, proj, rings, ringAt, rrect, run, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 10, PZ = 32, REST = 10, PL = 17, PW = -45.5;
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// motor parts, footprint in (along, across), standing from w0 to w1 down the leg
const PARTS = [[rings(-4, -3.5, 15, 3.5, 3, 1.2), -51, -41], [rings(-4, -8, 12, 8, 3, 1.2), -41, -39], [rings(-3, -3, 5, 3, 2.5, 1), -39, 8], [rings(-6, -8, 16, 8, 5, 1.5), 6, 28]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.3);
  const VW = [Math.sin(C.az) * Math.sqrt(1 - C.k * C.k), Math.cos(C.az) * Math.sqrt(1 - C.k * C.k), C.k];
  fit(C, [[-60, -26, 30], [0, 26, 30], [0, -26, 30], [-60, 26, 30], [PX + 2, 0, -26], [62, 0, 22], [PX, 0, PZ + 30], [PX - 30, 0, 46]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  // the stern: a hull narrowing to its keel
  const foot = rrect(-60, -16, 0, 16, 8, 12), top = rrect(-60, -26, 0, 26, 9, 12), inner = rrect(-58.5, -24.5, -1.5, 24.5, 7.5, 12);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 0).concat(ringAt(P, top, 30)))), crease: open(ringAt(P, run(inner, front), 30)) });
  const [kr, ki] = rings(0, -6, 7, 6, 2, 0.8);
  put(solid(g), { sil: poly(hull(ringAt(P, kr, 18).concat(ringAt(P, kr, 35)))), crease: open(ringAt(P, run(ki, front), 35)) });
  const mg = mk("g", {}, g);
  const parts = PARTS.map(([R, w0, w1]) => ({ R, w0, w1, s: solid(mg) }));
  const prop = mk("path", { class: "sil hi" }, mg);
  const sp = spring(REST, { k: 100, c: 18 });
  let last = NaN, flip = null;

  function draw() {
    const a = rad(sp.x);
    if (a === last) return;
    last = a;
    const U = [Math.cos(a), 0, Math.sin(a)], N = [-Math.sin(a), 0, Math.cos(a)];
    const at = (u, v, w) => P(PX + U[0] * u + N[0] * w, v, PZ + U[2] * u + N[2] * w);
    const up = dot3(N, VW) >= 0;
    for (const pt of parts) {
      const wt = up ? pt.w1 : pt.w0, keep = (q) => U[0] * q.nu * VW[0] + q.nv * VW[1] + U[2] * q.nu * VW[2] > 0;
      pt.s.sil.setAttribute("d", poly(hull(pt.R[0].map((q) => at(q.u, q.v, pt.w0)).concat(pt.R[0].map((q) => at(q.u, q.v, pt.w1))))));
      pt.s.cr.setAttribute("d", open(run(pt.R[1], keep).map((q) => at(q.u, q.v, wt))));
    }
    if (up !== flip) { flip = up; (up ? parts : parts.slice().reverse()).forEach((pt) => mg.appendChild(pt.s.g)); mg.appendChild(prop); }
    // three blades in the plane across the shaft
    let d = "";
    for (let k = 0; k < 3; k++) {
      const t = (k * 2 * Math.PI) / 3 + 0.5, c = Math.cos(t), s = Math.sin(t), pts = [];
      for (let i = 0; i < 20; i++) {
        const e = (i / 20) * 2 * Math.PI, r = 5.5 + 4.6 * Math.cos(e), q = 2.8 * Math.sin(e);
        pts.push(at(PL, r * c - q * s, PW + r * s + q * c));
      }
      d += poly(pts);
    }
    prop.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const o0 = P(0, 0, 0), ex = P(1, 0, 0), ezp = P(0, 0, 1), piv = P(PX, 0, PZ);
  const E = [ex[0] - o0[0], ex[1] - o0[1]], Z = [ezp[0] - o0[0], ezp[1] - o0[1]], det = E[0] * Z[1] - E[1] * Z[0];
  let over = null;
  function retarget() {
    sp.t = over === null ? REST : Math.min(over, max);
    read.textContent = over === null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - piv[0], dy = p[1] - piv[1];
      const a = (dx * Z[1] - dy * Z[0]) / det, b = (E[0] * dy - E[1] * dx) / det;
      over = Math.hypot(a, b) > 120 || a < -20 ? null : clamp((Math.atan2(a, -b) * 180) / Math.PI, 0, 90);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "outboard",
  means: "An outboard motor on a transom: it tilts up on its clamp bracket, the propeller lifting toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [30, 55, 65],
  tour: [[263, 250], [301, 120], [317, 269], null],
  mount,
});
