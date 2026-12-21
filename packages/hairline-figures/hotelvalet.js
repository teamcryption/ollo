/**
 * Valet parking: a hotel front on one slab, a facade with a row of windows,
 * double doors up a step, a key board of hooks by the door, a valet podium,
 * a cantilevered entrance canopy on tie rods, and a car on the drive below
 * it. The pointer is where the valet waves: the car rolls along the drive on
 * a spring to stop opposite it. At rest the car is pulling in, bright. The
 * slider is how far the car follows the wave.
 *
 * The pattern: a continuous position (one spring along x); the hit is on the
 * slab's top plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -10, X1 = 150, Y0 = -10, Y1 = 80, T = 3, FH = 72, CL = 50, CY0 = 30, CY1 = 56, REST = -2, STOP = 108;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let follow = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X1, Y0, 0], [X0, Y1, 0], [X0, Y0, FH], [X1, Y0, FH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blk = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const lines = (d) => mk("path", { class: "nf lo", d }, g);
  const fr = (x0, z0, x1, z1, y = 4) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);

  blk(g, X0, Y0, X1, Y1, 0, T, 6, 2);
  lines(seg(P(X0 + 6, 25, T), P(X1 - 6, 25, T)) + seg(P(X0 + 6, 62, T), P(X1 - 6, 62, T)));
  blk(g, X0, Y0, X1, 4, T, FH, 2, 1);
  let w = "";
  for (let x = -2; x < 140; x += 22) w += fr(x, 48, x + 13, 62);
  lines(w + fr(60, T + 3, 84, 36) + seg(P(72, 4, T + 3), P(72, 4, 36)));
  blk(g, 112, 4, 138, 6, 16, 38, 1, 0.5);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const k = mk("circle", { class: "dot off", r: 1.2 }, g), [x, y] = P(117 + c * 5.5, 6, 22 + r * 6);
    k.setAttribute("cx", x); k.setAttribute("cy", y);
  }
  blk(g, 54, 4, 90, 12, T, T + 3, 1.5, 0.6);
  // the podium: a tapered stand with a sloped desk
  const pod = solid(g), pf = rrect(116, 16, 126, 25, 2, 4), pt = rrect(114, 14, 128, 27, 2, 4);
  put(pod, { sil: poly(hull(ringAt(P, pf, T).concat(ringAt(P, pt, 28)))), crease: poly(ringAt(P, rrect(115, 15, 127, 26, 1.5, 4), 28)) });

  // the car, redrawn as it rolls
  const car = mk("g", {}, g);
  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const x = sp.x;
    if (Math.abs(x - last) < 0.01) return;
    last = x;
    car.replaceChildren();
    const body = blk(car, x, CY0, x + CL, CY1, 6, 16, 7, 1.4);
    body.sil.classList.add("hi");
    const cab = solid(car), cf = rrect(x + 12, CY0 + 1.5, x + 38, CY1 - 1.5, 4, 4), ct = rrect(x + 16, CY0 + 3, x + 33, CY1 - 3, 3, 4);
    put(cab, { sil: poly(hull(ringAt(P, cf, 16).concat(ringAt(P, ct, 26)))), crease: poly(ringAt(P, rrect(x + 17, CY0 + 4, x + 32, CY1 - 4, 2.2, 4), 26)) });
    mk("path", { class: "nf lo", d: poly([P(x + 14.5, CY1 - 1.6, 17), P(x + 17.5, CY1 - 3.2, 24.5), P(x + 32, CY1 - 3.2, 24.5), P(x + 36, CY1 - 1.6, 17)]) + seg(P(x + 25, CY1 - 1.6, 17), P(x + 25, CY1 - 3.2, 24.5)) }, car);
    for (const cx of [x + 11, x + 39]) {
      const pts = [];
      for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; pts.push(P(cx + 5 * Math.cos(a), CY1 + 0.6, 8 + 5 * Math.sin(a))); }
      mk("path", { d: poly(pts) }, car);
    }
  }
  // the canopy: a cantilevered roof over the drive, held by two tie rods from the facade
  blk(g, 38, 4, 106, 46, 48, 52, 3, 1.2);
  mk("path", { class: "nf", d: seg(P(42, 4, 68), P(42, 44, 52)) + seg(P(102, 4, 68), P(102, 44, 52)) }, g);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function move(p) {
    const [x, y] = unproj(C, p[0], p[1], T);
    if (x < X0 || x > X1 || y < Y0 || y > Y1) return leave();
    sp.t = lerp(REST, clamp(x - CL / 2, -6, X1 - CL - 2), follow);
    read.textContent = Math.round(Math.abs(sp.t + CL - STOP) / 4) + " m";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { follow = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelvalet",
  means: "A hotel entrance with canopy, valet podium and key board: the car rolls along the drive to stop where the pointer waves.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[110, 200], [241, 226], [300, 235], null],
  mount,
});
