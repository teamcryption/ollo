/**
 * Tyre change: a hatchback raised on a scissor jack at its front corner, the
 * near front wheel off and its brake disc and studs bare, the spare standing
 * on the ground beside it. The pointer's place along the car rolls the spare
 * towards the hub or away, its spokes turning as it goes. At rest it stands a
 * little off, bright. The slider is how quickly it follows.
 *
 * The pattern: one part following the pointer along an axis (a spring); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, mk, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj,
  spring, stepS, disposer, pointer, put, register, solid,
} = HL;

const CL = 64, CW = 28, X0 = 8, Z0 = 4, HUB = X0 + CL - 13, R = 7.6, REST = 40, FAR = 48, YT = CW + 6;
// a car along x, its nose at x0 + CL, the near side at y0 + CW, the near front wheel off
function car(g, P, front, x0, y0, z0) {
  const tap = (f, t, i, za, zb) => put(solid(g), { sil: poly(hull([...ringAt(P, f, za), ...ringAt(P, t, zb)])), crease: open(ringAt(P, run(i, front), zb)) });
  const wheel = (x, y, r) => poly(circ(r, 24).map((q) => P(x + q.u, y, z0 + 7 + q.v)));
  const X = [x0 + 13, x0 + CL - 13], yn = y0 + CW;
  mk("path", { d: X.map((x) => wheel(x, y0 + 2, 7)).join("") }, g);
  tap(rrect(x0, y0, x0 + CL, yn, 6), rrect(x0 + 0.6, y0 + 0.6, x0 + CL - 0.6, yn - 0.6, 6), rrect(x0 + 2, y0 + 2, x0 + CL - 2, yn - 2, 5), z0 + 4, z0 + 17);
  mk("path", { d: wheel(X[0], yn, 7) }, g);
  mk("path", { class: "nf lo", d: wheel(X[0], yn, 3.4) + seg(P(x0 + 29, yn, z0 + 6), P(x0 + 29, yn, z0 + 16)) + poly(circ(8.4, 24).map((q) => P(X[1] + q.u, yn, z0 + 7 + Math.max(q.v, -3)))) }, g);
  tap(rrect(x0 + 10, y0 + 2, x0 + 46, yn - 2, 4), rrect(x0 + 14, y0 + 4.5, x0 + 40, yn - 4.5, 3), rrect(x0 + 15.4, y0 + 5.9, x0 + 38.6, yn - 5.9, 2), z0 + 17, z0 + 27);
  const S = (x, t) => P(x, lerp(yn - 2, yn - 4.5, t), z0 + 17 + 10 * t), N = (y, t) => P(lerp(x0 + 46, x0 + 40, t), y, z0 + 17 + 10 * t);
  const lamp = (y) => poly(circ(1.8, 12).map((q) => P(x0 + CL, y + q.u * 1.3, z0 + 12.5 + q.v * 0.7)));
  mk("path", { class: "nf lo", d: poly([S(x0 + 13, 0.15), S(x0 + 28, 0.15), S(x0 + 28, 0.85), S(x0 + 17, 0.85)]) + poly([S(x0 + 30, 0.15), S(x0 + 43.5, 0.15), S(x0 + 39, 0.85), S(x0 + 30, 0.85)]) + poly([N(y0 + 5, 0.15), N(yn - 5, 0.15), N(yn - 6, 0.85), N(y0 + 6, 0.85)]) + lamp(y0 + 5) + lamp(yn - 5) }, g);
  // the bare hub: brake disc, its centre and five studs
  mk("path", { d: poly(circ(5.6, 28).map((q) => P(X[1] + q.u, yn + 1, z0 + 7 + q.v))) }, g);
  let d = poly(circ(2, 16).map((q) => P(X[1] + q.u, yn + 1.6, z0 + 7 + q.v)));
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; d += poly(circ(0.7, 8).map((q) => P(X[1] + 3.5 * Math.cos(a) + q.u, yn + 1.8, z0 + 7 + 3.5 * Math.sin(a) + q.v))); }
  mk("path", { class: "nf lo", d }, g);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-4, -6, -3], [HUB + FAR + 12, -6, -3], [-4, YT + 12, -3], [HUB + FAR + 12, YT + 12, -3], [X0 + 30, 4, Z0 + 27]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  box(g, -4, -6, HUB + FAR + 12, YT + 12, -3, 0, 5, 1.4);
  // the scissor jack under the front sill, an axle stand under the rear one
  box(g, HUB - 14, CW - 7, HUB - 2, CW - 1, 0, 1.5, 1, 0.5);
  mk("path", { class: "nf sil", d: poly([P(HUB - 8, CW - 3, 1.5), P(HUB - 13, CW - 3, Z0 + 1.2), P(HUB - 8, CW - 3, Z0 + 3.6), P(HUB - 3, CW - 3, Z0 + 1.2)]) + seg(P(HUB - 15, CW - 3, Z0 + 1.2), P(HUB - 1, CW - 3, Z0 + 1.2)) }, g);
  mk("path", { class: "nf sil", d: seg(P(X0 + 22, CW - 3, Z0 + 4), P(X0 + 18, CW - 1, 0)) + seg(P(X0 + 22, CW - 3, Z0 + 4), P(X0 + 26, CW - 1, 0)) }, g);
  car(g, P, front, X0, 0, Z0);
  const tyre = solid(g), face = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(t) {
    if (Math.abs(t - last) < 1e-3) return;
    last = t;
    const x = HUB + t, ring = (r, y) => circ(r, 32).map((q) => P(x + q.u, y, R + q.v));
    tyre.sil.setAttribute("d", poly(hull([...ring(R, YT), ...ring(R, YT + 5)])));
    tyre.cr.setAttribute("d", poly(ring(R - 0.5, YT + 5)));
    let d = poly(ring(4.6, YT + 5)) + poly(ring(1.6, YT + 5.4));
    for (let k = 0; k < 5; k++) { const a = -t / R + (k / 5) * Math.PI * 2; d += seg(P(x + 1.8 * Math.cos(a), YT + 5.2, R + 1.8 * Math.sin(a)), P(x + 4.4 * Math.cos(a), YT + 5.2, R + 4.4 * Math.sin(a))); }
    face.setAttribute("d", d);
  }
  tyre.sil.classList.add("hi");
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function aim(p) {
    if (!p) { sp.t = REST; read.textContent = "rest"; B.wake(); return; }
    const [x] = unproj(C, p[0], p[1], 0);
    sp.t = clamp(x - HUB, 0, FAR);
    read.textContent = Math.round(sp.t * 2) + " cm";
    B.wake();
  }
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cartyrechange",
  means: "A car up on a jack with its front wheel off: the pointer rolls the spare tyre along the ground towards the bare hub.",
  rules: [1, 3, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[171, 189], [263, 235], [120, 170], null],
  mount,
});
