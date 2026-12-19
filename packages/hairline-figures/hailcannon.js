/**
 * Hail cannon: a tall cone standing throat-down on a combustion drum, the drum
 * on a pad. The pointer is the cloud to break: the cone leans toward it on a
 * spring and a pulse ring rides out of the mouth along its axis, further the
 * nearer the pointer is. At rest the cone leans a little and the ring hangs
 * just over the mouth, the one bright mark. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on a tilt); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PAD = 30, ZD = 30, RD = 14, ZP = 36, LEN = 66, R0 = 5, R1 = 24, TILT = 0.38, REACH = 130;
const REST = [-0.12, 0.16, 10];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-PAD, -PAD, 0], [PAD, PAD, 0], [PAD, -PAD, 0], [-PAD, PAD, 0], [0, 0, ZP + LEN + 60]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-PAD, -PAD, PAD, PAD, 6, 2);
  put(solid(g), prism(P, front, pr, pi, 0, 5));
  put(solid(g), prism(P, front, circ(RD, 48), circ(RD - 1.6, 48), 5, ZD));
  put(solid(g), prism(P, front, circ(7, 32), circ(6, 32), ZD, ZP));
  const cone = mk("path", { class: "sil" }, g), mouth = mk("path", { class: "nf" }, g);
  const pulse = mk("path", { class: "nf hi" }, g);
  const sp = (x) => spring(x, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const ax = sp(REST[0]), ay = sp(REST[1]), s = sp(REST[2]);
  let last = "";

  function ring(c, d, r) {
    const z = [0, 0, 1];
    let u = [d[1] * z[2] - d[2] * z[1], d[2] * z[0] - d[0] * z[2], d[0] * z[1] - d[1] * z[0]];
    const un = Math.hypot(...u) || 1; u = un < 1e-6 ? [1, 0, 0] : u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    return Array.from({ length: 40 }, (_, i) => {
      const t = (i / 40) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
  }
  function draw() {
    const key = [ax.x, ay.x, s.x].map((x) => x.toFixed(3)).join();
    if (key === last) return;
    last = key;
    const raw = [ax.x, ay.x, 1], n = Math.hypot(...raw), d = raw.map((x) => x / n);
    const at = (k) => [d[0] * k, d[1] * k, ZP + d[2] * k];
    const lip = ring(at(LEN), d, R1);
    cone.setAttribute("d", poly(hull(ring(at(0), d, R0).concat(lip, ring(at(LEN - 3), d, R1 - 0.5)))));
    mouth.setAttribute("d", poly(lip));
    pulse.setAttribute("d", poly(ring(at(LEN + s.x), d, R1 + 2 + s.x * 0.25)));
  }
  const B = register(stage, (dt) => { const a = stepS(ax, dt), b = stepS(ay, dt), c = stepS(s, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { [ax.t, ay.t, s.t] = REST; read.textContent = "rest"; }
    else {
      const [x, y, r] = p, t = clamp((REACH - r) / (REACH - 20), 0, 1), k = (TILT * Math.min(1, r / 60)) / (r || 1);
      ax.t = x * k; ay.t = y * k; s.t = 12 + 40 * t;
      read.textContent = `${Math.round(110 + 20 * t)} dB`;
    }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => { const [x, y] = unproj(C, q[0], q[1], 0), r = Math.hypot(x, y); aim(r > REACH ? null : [x, y, r]); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { for (const q of [ax, ay, s]) { q.k = 100 * v; q.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "hailcannon",
  means: "A hail cannon: the cone leans toward the pointer and fires a pulse ring out of its mouth, further the nearer it comes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 289], [52, 264], [300, 264], null],
  mount,
});
