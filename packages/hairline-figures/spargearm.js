/**
 * Sparge arm: a round mash tun, its grain bed open at the top, and a sparge
 * arm on a centre post spraying hot water over the bed. The pointer turns the
 * arm to face it and sets how fast it would spin: farther from the post, more
 * rpm, and longer sprays. At rest the arm lies across the tun, bright.
 * The slider is how stiffly the arm follows.
 *
 * The pattern: a continuous aim (spotlights), picked on the bed's plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 54, ZT = 34, ZB = 28, ZA = 50, ARM = 48, REST = -0.8, V = [0.612, 0.612, 0.5];

function tube(P, a, b, sec, s) {
  const d = b.map((x, i) => x - a[i]), n = Math.hypot(...d), w = d.map((x) => x / n);
  const ref = Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [w[1] * ref[2] - w[2] * ref[1], w[2] * ref[0] - w[0] * ref[2], w[0] * ref[1] - w[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const ring = (o) => sec.map((q) => P(...[0, 1, 2].map((j) => o[j] + q.u * u[j] + q.v * v[j])));
  const A = ring(a), Bq = ring(b);
  s.sil.setAttribute("d", poly(hull(A.concat(Bq))));
  s.cr.setAttribute("d", poly(w[0] * V[0] + w[1] * V[1] + w[2] * V[2] > 0 ? Bq : A));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [0, 0, ZA + 10], [-ARM, ARM, ZA], [ARM, -ARM, ZA]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(R, 72), circ(R - 2.2, 72), 0, ZT));
  // the grain bed, sunk a little inside the rim
  mk("path", { d: poly(circ(R - 4, 64).map((q) => P(q.u, q.v, ZB))), class: "nf lo" }, g);
  const sprays = [-1, -0.55, 0.55, 1].map(() => mk("path", { class: "nf dash" }, g));
  const post = solid(g);
  tube(P, [0, 0, ZB], [0, 0, ZA], circ(3, 20), post);
  const arm = solid(g), hub = solid(g);
  arm.sil.classList.add("hi");
  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let over = null, rpm = 0, last = NaN, lastR = -1;

  function draw() {
    const key = ang.x.toFixed(3) + "/" + rpm;
    if (key === last + "/" + lastR) return;
    last = ang.x.toFixed(3); lastR = rpm;
    const c = Math.cos(ang.x), s = Math.sin(ang.x);
    tube(P, [-ARM * c, -ARM * s, ZA], [ARM * c, ARM * s, ZA], circ(3, 20), arm);
    tube(P, [0, 0, ZA - 3], [0, 0, ZA + 4], circ(5, 24), hub);
    const len = 0.55 + 0.45 * clamp(rpm / 30, 0, 1);
    [-1, -0.55, 0.55, 1].forEach((t, k) => {
      const x = ARM * t * c, y = ARM * t * s, sw = 5 * Math.sign(t);
      const pts = [P(x, y, ZA - 2)];
      for (let i = 1; i <= 6; i++) { const f = i / 6; pts.push(P(x - sw * s * f, y + sw * c * f, ZA - 2 - (ZA - 2 - ZB) * f * len)); }
      sprays[k].setAttribute("d", open(pts));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      let a = Math.atan2(over[1], over[0]);
      // the arm is symmetric: take the nearer of the two ends, the nearer turn
      while (a - ang.t > Math.PI / 2) a -= Math.PI;
      while (a - ang.t < -Math.PI / 2) a += Math.PI;
      ang.t = a;
      rpm = Math.round(clamp(Math.hypot(...over) / R, 0.15, 1) * 30);
    } else { ang.t = REST + Math.round((ang.t - REST) / Math.PI) * Math.PI; rpm = 0; }
    read.textContent = over ? rpm + " rpm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZB), r = Math.hypot(x, y);
      over = r > R + 24 || r < 4 ? null : [x, y].map((q) => q * Math.min(1, R / r));
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return {
    set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "spargearm",
  means: "A mash tun with a sparge arm: the arm turns to face the pointer and sprays farther the faster it is set to spin.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 120], [226, 173], [252, 140], null],
  mount,
});
