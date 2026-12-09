/**
 * Shaving horse: a long bench on four legs with a sloping bridge at its front,
 * a round billet lying on the bridge, and the dumbhead: two side arms that
 * pivot through the bridge, a pedal bar at their feet and the clamping head
 * across their tops. The pointer is the foot: the further along the bench it
 * comes, the further the pedal is pushed and the head rocks down onto the
 * billet. At rest the head hangs a little open and the billet is bright. The
 * slider is how quickly the dumbhead follows (a stiffer or softer spring).
 *
 * The pattern: a continuous rock (terrain's spring, on an angle); the hit is
 * on the bench's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rad, rings, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 30, PZ = 30, MAX = 15, REST = 3, SL = 0.25;

function tube(P, a, b, r, n = 14) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const h = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, cs = Math.cos(t) * r, sn = Math.sin(t) * r;
    return P(c[0] + cs * u[0] + sn * v[0], c[1] + cs * u[1] + sn * v[1], c[2] + cs * u[2] + sn * v[2]);
  });
  return poly(hull(ring(a).concat(ring(b))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-56, -14, 0], [56, 14, 0], [-56, 14, 0], [56, -14, 0], [8, 0, 52], [PX + 10, 14, 4], [-56, 0, 28]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const leg = (x, y) => { const [r, i] = rings(x - 2, y - 2, x + 2, y + 2, 1.4, 0.6); put(solid(g), prism(P, front, r, i, 0, 24)); };
  leg(-48, -7); leg(50, -7);
  const farArm = mk("path", { class: "sil" }, g), pedal = mk("path", { class: "sil" }, g);
  const [br, bi] = rings(-56, -7, 56, 7, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, 24, 28));
  // the bridge: a plank rising toward the front, on a block
  const [kr, ki] = rings(30, -5, 36, 5, 1.5, 0.6);
  put(solid(g), prism(P, front, kr, ki, 28, 37));
  const rz = (u) => 28 + (u + 6) * SL, ramp = rrect(-6, -6, 38, 6, 2, 3), rin = rrect(-5, -5, 37, 5, 1.2, 3);
  const rp = (ring, dz) => ring.map((q) => P(q.u, q.v, rz(q.u) + dz));
  const bridge = solid(g);
  bridge.sil.setAttribute("d", poly(hull(rp(ramp, 0).concat(rp(ramp, 3)))));
  bridge.cr.setAttribute("d", open(rp(run(rin, front), 3)));
  const billet = mk("path", { class: "sil", d: tube(P, [-4, 0, rz(-4) + 5.6], [42, 0, rz(42) + 5.6], 2.6, 18) }, g);
  const head = mk("path", { class: "sil" }, g), nearArm = mk("path", { class: "sil" }, g);
  leg(-48, 7); leg(50, 7);

  const sp = spring(rad(REST), { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const th = -sp.x;
    if (Math.abs(th - drawn) < 1e-4) return;
    drawn = th;
    const c = Math.cos(th), s = Math.sin(th), W = (x, y, z) => [PX + x * c + z * s, y, PZ - x * s + z * c];
    farArm.setAttribute("d", tube(P, W(0, -9, -24), W(-18, -9, 18), 1.6, 10));
    nearArm.setAttribute("d", tube(P, W(0, 9, -24), W(-18, 9, 18), 1.6, 10));
    pedal.setAttribute("d", tube(P, W(0, -13, -24), W(0, 13, -24), 2, 12));
    head.setAttribute("d", tube(P, W(-18, -11, 18), W(-18, 11, 18), 2.5, 14));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = rad(over === null ? REST : over);
    head.classList.toggle("hi", over !== null);
    billet.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : Math.round(over) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 28);
      over = Math.abs(y) > 45 || x < -75 || x > 75 ? null : clamp((x + 50) / 80, 0, 1) * MAX;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "shavinghorse",
  means: "A shaving horse: the pedal is pushed and the dumbhead rocks its clamping head down onto the billet as the pointer moves along.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 100], [200, 130], [280, 170], null],
  mount,
});
