/**
 * Casagrande cup: the liquid-limit device. A hard rubber base, two brackets
 * at the back holding a hinge pin, a brass cup hung from the pin on an arm,
 * and a gearbox on the side with a crank. The pointer turns the crank: the
 * further along it is, the more turns; each turn the cam lifts the cup and
 * lets it drop, and the read-out counts the blows. At rest the crank is part
 * way round and the cup is raised, bright. The slider is how many turns the
 * full reach gives.
 *
 * The pattern: a continuous input (a spring on the crank angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, ringAt, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const YH = 5.5, ZH = 28, CX = 29, CY = 27, R = 13, DEPTH = 7, ZR = 17.5, TMAX = 0.36;
const AX = [62, 30, 15], ARM = 9, TAU = Math.PI * 2, REST = TAU * 0.7;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** A round rod from a to b, radius r, as a hull path. */
function tube(P, a, b, r) {
  let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const n = Math.hypot(...d); d = d.map((x) => x / n);
  const w = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const pts = [];
  for (const c of [a, b]) for (let i = 0; i < 16; i++) {
    const t = (i / 16) * TAU, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    pts.push(P(q(0), q(1), q(2)));
  }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let turns = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[0, 0, 0], [72, 44, 0], [72, 0, 0], [0, 44, 0], [15, 2, 34], [CX, CY + R, ZR + 8]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  box(0, 0, 56, 44, 4, 1.6, 0, 10);
  box(15, 2, 20, 9, 1.2, 0.6, 10, 32);
  mk("path", { d: tube(P, [13, YH, ZH], [45, YH, ZH], 1.5), class: "" }, g);
  box(38, 2, 43, 9, 1.2, 0.6, 10, 32);
  const arm = mk("path", { class: "" }, g), bowl = mk("path", { class: "sil hi" }, g), rim = mk("path", { class: "nf lo" }, g);
  box(56, 22, 62, 38, 2, 0.8, 1, 22);
  const crank = mk("path", { class: "sil" }, g), knob = mk("path", { class: "" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const phi = sp.x;
    if (Math.abs(phi - last) < 0.002) return;
    last = phi;
    const p = ((phi / TAU) % 1 + 1) % 1, th = TMAX * p, c = Math.cos(th), s = Math.sin(th);
    const rot = ([x, y, z]) => { const dy = y - YH, dz = z - ZH; return P(x, YH + dy * c - dz * s, ZH + dy * s + dz * c); };
    const level = (f) => { const r = R * Math.cos(f * 1.1), dz = -DEPTH * Math.sin((f * Math.PI) / 2); return Array.from({ length: 32 }, (_, i) => [CX + r * Math.cos((i / 32) * TAU), CY + r * Math.sin((i / 32) * TAU), ZR + dz]); };
    const pts = [];
    for (let f = 0; f <= 1.001; f += 0.2) pts.push(...level(f).map(rot));
    bowl.setAttribute("d", poly(hull(pts)));
    rim.setAttribute("d", poly(level(0).map(rot)));
    const a = rot([CX - 1.8, YH, ZH]), b = rot([CX + 1.8, YH, ZH]), e = rot([CX - 1.8, CY - R + 1, ZR]), f2 = rot([CX + 1.8, CY - R + 1, ZR]);
    const thick = (q) => [q[0], q[1] - 2.2];
    arm.setAttribute("d", poly(hull([a, b, e, f2, thick(a), thick(b), thick(e), thick(f2)])));
    // the crank: a flat arm in the y-z plane from the axle, and a knob along x at its end
    const hy = AX[1] + ARM * Math.cos(phi), hz = AX[2] + ARM * Math.sin(phi), cp = [];
    for (const x of [63, 65]) for (const [cy, cz] of [[AX[1], AX[2]], [hy, hz]]) for (let i = 0; i < 12; i++) {
      const t = (i / 12) * TAU; cp.push(P(x, cy + 2.6 * Math.cos(t), cz + 2.6 * Math.sin(t)));
    }
    crank.setAttribute("d", poly(hull(cp)));
    knob.setAttribute("d", tube(P, [65, hy, hz], [72, hy, hz], 1.9));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(pt) {
    if (pt) {
      const [x, y] = unproj(C, pt[0], pt[1], 0);
      if (x > -16 && x < 90 && y > -16 && y < 60) {
        sp.t = clamp((x + 4) / 80, 0, 1) * turns * TAU;
        const n = Math.floor(sp.t / TAU + 0.001);
        read.textContent = n + (n === 1 ? " blow" : " blows");
        B.wake();
        return;
      }
    }
    sp.t = REST; read.textContent = "rest"; B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { turns = v; }, destroy: bag.dispose };
}

hairline({
  name: "casagrandecup",
  means: "A liquid-limit cup: the pointer turns the crank, the cam lifts the brass cup and drops it, and the blows are counted.",
  rules: [1, 3, 5, 8],
  range: [2, 5, 10],
  tour: [[170, 190], [237, 248], [205, 220], null],
  mount,
});
