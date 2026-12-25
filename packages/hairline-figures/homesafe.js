/**
 * Home safe: a wardrobe standing with both doors open, garments hanging on
 * its rail, and a small safe on its floor with a dial on its door. The
 * pointer near the wardrobe swings the safe's door open, more the nearer it
 * comes to the safe. At rest the safe is shut and its dial is bright. The
 * slider is the widest swing.
 *
 * The pattern: one continuous value (a spring) from the pointer's distance.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rad, rings, rrect, unproj,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const HX = 26.8, HY = 14, L = 28, Z0 = 9.5, Z1 = 31, REST = 6, W = 50, D = 30, H = 82;
const rot = (ring, hx, hy, a) => ring.map((q) => ({
  u: hx + q.u * Math.cos(a) - q.v * Math.sin(a), v: hy + q.u * Math.sin(a) + q.v * Math.cos(a),
  nu: q.nu * Math.cos(a) - q.nv * Math.sin(a), nv: q.nu * Math.sin(a) + q.nv * Math.cos(a),
}));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-6, -28, 0], [60, 78, 0], [60, -28, 0], [-6, 78, 0], [0, 0, H], [D, W, H]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const plate = (s, hx, hy, a, len, z0, z1) => {
    const o = rot(rrect(0, -1, len, 1, 1, 4), hx, hy, a), i = rot(rrect(0.6, -0.4, len - 0.6, 0.4, 0.3, 4), hx, hy, a);
    put(s, prism(P, front, o, i, z0, z1));
  };

  box(g, -6, -28, 60, 78, 0, 3, 6, 1.8);
  plate(solid(g), D + 1, -0.5, rad(-104), W / 2 - 1, 5, H - 4);
  box(g, 0, 0, 2.5, W, 3, H - 3, 1, 0.5);
  box(g, 0, 0, D, 2.5, 3, H - 3, 1, 0.5);
  box(g, 0, 0, D, W, 3, 8, 1.2, 0.6);
  const safe = box(g, 5, 13, 26, 43, 8, 33, 2.2, 0.9);
  for (const y of [8, 15, 34, 42]) box(g, 9, y, 23, y + 2.6, y > 30 ? 42 : 39, 64, 1.2, 0.5);
  mk("path", { class: "nf", d: open([P(16, 2.5, 67), P(16, W - 2.5, 67)]) }, g);
  const door = solid(g), dial = mk("path", { class: "nf" }, g);
  box(g, 0, W - 2.5, D, W, 3, H - 3, 1, 0.5);
  box(g, -1, -1, D + 1, W + 1, H - 4, H, 1.5, 0.7);
  const doorR = solid(g);
  plate(doorR, D + 1, W + 0.5, rad(104), W / 2 - 1, 5, H - 4);
  mk("path", { class: "nf lo", d: open([P(D + 1 - 0.6, W + 18, 42), P(D + 1 - 0.6, W + 18, 52)]) }, doorR.g);

  const ang = spring(REST);
  let last = NaN;
  function draw() {
    const th = clamp(ang.x, 0, 110);
    if (th === last) return;
    last = th;
    const a = rad(90 - th), c = Math.cos(a), s = Math.sin(a);
    plate(door, HX, HY, a, L, Z0, Z1);
    const pts = [];
    for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2, u = 18 + 4 * Math.cos(t); pts.push(P(HX + u * c + 1.2 * s, HY + u * s - 1.2 * c, 20 + 4 * Math.sin(t))); }
    dial.setAttribute("d", poly(pts) + open([P(HX + 18 * c + 1.2 * s, HY + 18 * s - 1.2 * c, 20), P(HX + 18 * c + 1.2 * s, HY + 18 * s - 1.2 * c, 23.5)]));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the ground plane, which never moves; closeness to the safe
  function setTarget(p) {
    let t = -1;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x > -6 && x < 60 && y > -28 && y < 78) t = clamp(1 - Math.hypot(x - 34, y - 28) / 80, 0.31, 1);
    }
    ang.t = t < 0 ? REST : max * t;
    door.sil.classList.toggle("hi", t >= 0);
    dial.classList.toggle("hi", t < 0);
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
  name: "homesafe",
  means: "A wardrobe with its doors open and a small safe on its floor: the pointer near it swings the safe door open.",
  rules: [1, 3, 5, 8],
  range: [40, 95, 110],
  tour: [[206, 228], [180, 210], [230, 250], null],
  mount,
});
