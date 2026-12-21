/**
 * Parking sensors: a hatchback reversing into a bay towards a brick wall,
 * three sensor arcs fanning out on the ground from its rear bumper. The
 * pointer's place along the bay sets how far the car stands from the wall:
 * the car backs in and the arcs shrink with the gap. At rest it stands mid
 * bay, the outer arc bright. The slider is how quickly the car follows.
 *
 * The pattern: one part following the pointer along an axis (a spring); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, mk, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj,
  spring, stepS, disposer, pointer, put, register, solid,
} = HL;

const CL = 64, CW = 28, REST = 40, LO = 8, HI = 52;
// a car along x, its nose at x0 + CL, the near side at y0 + CW
function car(g, P, front, x0, y0, z0) {
  const tap = (f, t, i, za, zb) => put(solid(g), { sil: poly(hull([...ringAt(P, f, za), ...ringAt(P, t, zb)])), crease: open(ringAt(P, run(i, front), zb)) });
  const wheel = (x, y, r) => poly(circ(r, 24).map((q) => P(x + q.u, y, z0 + 7 + q.v)));
  const X = [x0 + 13, x0 + CL - 13], yn = y0 + CW;
  mk("path", { d: X.map((x) => wheel(x, y0 + 2, 7)).join("") }, g);
  tap(rrect(x0, y0, x0 + CL, yn, 6), rrect(x0 + 0.6, y0 + 0.6, x0 + CL - 0.6, yn - 0.6, 6), rrect(x0 + 2, y0 + 2, x0 + CL - 2, yn - 2, 5), z0 + 4, z0 + 17);
  mk("path", { d: X.map((x) => wheel(x, yn, 7)).join("") }, g);
  mk("path", { class: "nf lo", d: X.map((x) => wheel(x, yn, 3.4)).join("") + seg(P(x0 + 29, yn, z0 + 6), P(x0 + 29, yn, z0 + 16)) }, g);
  tap(rrect(x0 + 10, y0 + 2, x0 + 46, yn - 2, 4), rrect(x0 + 14, y0 + 4.5, x0 + 40, yn - 4.5, 3), rrect(x0 + 15.4, y0 + 5.9, x0 + 38.6, yn - 5.9, 2), z0 + 17, z0 + 27);
  const S = (x, t) => P(x, lerp(yn - 2, yn - 4.5, t), z0 + 17 + 10 * t), N = (y, t) => P(lerp(x0 + 46, x0 + 40, t), y, z0 + 17 + 10 * t);
  const lamp = (y) => poly(circ(1.8, 12).map((q) => P(x0 + CL, y + q.u * 1.3, z0 + 12.5 + q.v * 0.7)));
  mk("path", { class: "nf lo", d: poly([S(x0 + 13, 0.15), S(x0 + 28, 0.15), S(x0 + 28, 0.85), S(x0 + 17, 0.85)]) + poly([S(x0 + 30, 0.15), S(x0 + 43.5, 0.15), S(x0 + 39, 0.85), S(x0 + 30, 0.85)]) + poly([N(y0 + 5, 0.15), N(yn - 5, 0.15), N(yn - 6, 0.85), N(y0 + 6, 0.85)]) + lamp(y0 + 5) + lamp(yn - 5) }, g);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-10, -12, -3], [HI + CL + 6, CW + 16, -3], [-8, -10, 30], [HI + CL, 0, 27], [-10, CW + 16, -3]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  box(g, -10, -12, HI + CL + 6, CW + 16, -3, 0, 4, 1.4);
  mk("path", { class: "nf lo", d: seg(P(4, -5, 0), P(HI + CL + 2, -5, 0)) + seg(P(4, CW + 5, 0), P(HI + CL + 2, CW + 5, 0)) }, g);
  // the wall: brick courses on its near face, a bump stop at its foot
  box(g, -8, -10, 0, CW + 12, 0, 30, 1.5, 0.8);
  let d = "";
  for (let k = 1; k < 5; k++) {
    d += seg(P(0, -10, k * 6), P(0, CW + 12, k * 6));
    for (let j = 0; j < 5; j++) { const y = -10 + ((j + (k % 2) * 0.5) * (CW + 22)) / 5; if (y > -9 && y < CW + 11) d += seg(P(0, y, k * 6), P(0, y, k * 6 + 6)); }
  }
  mk("path", { class: "nf lo", d }, g);
  box(g, 0, 4, 4, CW - 4, 0, 3, 1.2, 0.6);
  const arcs = mk("g", {}, g), body = mk("g", {}, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(x) {
    if (Math.abs(x - last) < 1e-3) return;
    last = x;
    arcs.replaceChildren();
    body.replaceChildren();
    for (let k = 2; k >= 0; k--) {
      const r = ((x - 5) * (k + 1)) / 3.4, pts = [];
      for (let i = 0; i <= 18; i++) { const a = Math.PI - 0.95 + (1.9 * i) / 18; pts.push(P(x + r * Math.cos(a), CW / 2 + r * Math.sin(a), 0)); }
      mk("path", { class: k < 2 ? "nf lo" : "nf hi", d: open(pts) }, arcs);
    }
    car(body, P, front, x, 0, 0);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function aim(p) {
    if (!p) { sp.t = REST; read.textContent = "rest"; B.wake(); return; }
    const [x] = unproj(C, p[0], p[1], 0);
    sp.t = clamp(x - CL / 2 - 6, LO, HI);
    read.textContent = Math.round(sp.t * 2.5) + " cm";
    B.wake();
  }
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "parkingsensor",
  means: "A car reversing to a brick wall: the pointer sets the gap, and the sensor arcs behind its bumper shrink as it backs in.",
  rules: [1, 3, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[235, 150], [100, 165], [269, 250], null],
  mount,
});
