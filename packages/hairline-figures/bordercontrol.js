/**
 * Border control: a passport booth with a flat roof, a glass window and a
 * counter, and beside it an e-gate, two pedestals with a passport reader on
 * one, closing the lane with a glass flap from each. The pointer over the
 * lane swings the flaps open, more the nearer it is to the gate. At rest the
 * flaps are closed and the reader is bright. The slider is the widest swing.
 *
 * The pattern: one continuous value (a spring) from the pointer's distance.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rad, rings, rrect, unproj,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const FZ0 = 7, FZ1 = 42, L = 14.4, REST = 4;
const rot = (ring, hx, hy, a) => ring.map((q) => ({
  u: hx + q.u * Math.cos(a) - q.v * Math.sin(a), v: hy + q.u * Math.sin(a) + q.v * Math.cos(a),
  nu: q.nu * Math.cos(a) - q.nv * Math.sin(a), nv: q.nu * Math.sin(a) + q.nv * Math.cos(a),
}));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-6, -6, 0], [98, 56, 0], [98, -6, 0], [-6, 56, 0], [-3, -3, 50], [33, 29, 50], [80, 26, 44]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(g, -6, -6, 98, 56, 0, 3, 6, 1.8);
  // the booth: body, window and door, counter, overhanging roof
  const booth = box(g, 0, 0, 30, 26, 3, 44, 3, 1.2);
  mk("path", {
    class: "nf lo",
    d: poly([P(30, 4, 22), P(30, 22, 22), P(30, 22, 39), P(30, 4, 39)]) + open([P(30, 13, 22), P(30, 13, 39)]) +
      poly([P(5, 26, 3), P(15, 26, 3), P(15, 26, 32), P(5, 26, 32)]),
  }, booth.g);
  box(g, 30, 3, 35, 23, 19, 21.5, 1.2, 0.5);
  box(g, -3, -3, 33, 29, 44, 48, 3, 1.2);
  const pedA = box(g, 42, 6, 50, 46, 3, 26, 3, 1.2);
  mk("path", { class: "nf lo", d: open([P(50, 12, 16), P(50, 40, 16)]) }, pedA.g);
  const flapA = solid(g), flapB = solid(g);
  const pedB = box(g, 80, 6, 88, 46, 3, 26, 3, 1.2);
  mk("path", { class: "nf lo", d: open([P(88, 12, 16), P(88, 40, 16)]) }, pedB.g);
  const reader = box(g, 81, 37, 87, 44, 26, 29, 1.5, 0.6);
  mk("path", { class: "nf lo", d: poly(rrect(82.5, 38.5, 85.5, 42.5, 0.8, 2).map((q) => P(q.u, q.v, 29))) }, reader.g);

  const plate = (s, hx, hy, a) => {
    const o = rot(rrect(0, -1, L, 1, 1, 4), hx, hy, a), i = rot(rrect(0.6, -0.4, L - 0.6, 0.4, 0.3, 4), hx, hy, a);
    put(s, prism(P, front, o, i, FZ0, FZ1));
  };
  const ang = spring(REST);
  let last = NaN;
  function draw() {
    const th = clamp(ang.x, 0, 90);
    if (th === last) return;
    last = th;
    plate(flapA, 51.3, 26, rad(th));
    plate(flapB, 78.7, 26, rad(180 - th));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the ground plane, which never moves; closeness to the gate
  function setTarget(p) {
    let t = -1;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x > -6 && x < 98 && y > -6 && y < 56) t = clamp(1 - Math.hypot(x - 64, y - 26) / 80, 0.31, 1);
    }
    ang.t = t < 0 ? REST : max * t;
    flapA.sil.classList.toggle("hi", t >= 0);
    flapB.sil.classList.toggle("hi", t >= 0);
    reader.sil.classList.toggle("hi", t < 0);
    read.textContent = t < 0 ? "rest" : Math.round(ang.t) + "°";
    B.wake();
  }
  draw();
  setTarget(null);
  bag.add(pointer(stage, { move: (p) => setTarget(p), leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "bordercontrol",
  means: "Passport booth with an e-gate beside it: the pointer near the lane swings the gate's glass flaps open.",
  rules: [1, 3, 5, 8],
  range: [30, 80, 90],
  tour: [[223, 233], [200, 200], [245, 255], null],
  mount,
});
