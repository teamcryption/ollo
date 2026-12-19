/**
 * Shuttle car: a low mining car on four wheels, an operator's cab at the
 * back and a conveyor boom hinged at the front, with flights across it. The
 * pointer's place along the car is how far the boom tilts up to discharge:
 * further forward, steeper. At rest the boom is raised a little, bright. The
 * slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, hull, poly, proj, rad, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
/** A rounded solid: a ring in the U-V plane at o, extruded ±h along W; the crease is on the face toward the viewer. */
function shape(P, o, U, V, W, [outer, inner], h) {
  const at = (ring, w) => ring.map((q) => P(...add(add(add(o, U, q.u), V, q.v), W, w)));
  const s = (W[0] + W[1]) * 0.61 + W[2] * 0.5 >= 0 ? 1 : -1;
  return { sil: poly(hull(at(outer, -h).concat(at(outer, h)))), crease: poly(at(inner, s * h)) };
}
const box = (a, b, r, i = 1.4) => [rrect(-a, -b, a, b, r), rrect(-a + i, -b + i, a - i, b - i, Math.max(0.3, r - i))];
const cyl = (R, i = 1.4) => [circ(R, 32), circ(R - i, 32)];

const HX = 30, HZ = 19, BL = 40, BW = 14, A1 = 45, REST = 12, X0 = -52, X1 = 70;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  const tip = [HX + BL * Math.cos(rad(A1)), 0, HZ + BL * Math.sin(rad(A1)) + 3];
  fit(C, [[X0, -20, 0], [32, 20, 0], [X0, 20, 0], [32, -20, 0], [-46, 0, 31], add(tip, Y, -BW), add(tip, Y, BW), [HX + BL, BW, HZ]], 200, 168);
  const P = proj(C), g = mk("g", {}, svg);
  const wheel = (x, y) => put(solid(g), shape(P, [x, y, 8], X, Z, Y, cyl(8, 1.6), 2.5));
  wheel(-36, -19.5); wheel(18, -19.5);
  put(solid(g), shape(P, [-10, 0, 13], X, Y, Z, box(42, 17, 4, 2), 6));
  wheel(-36, 19.5); wheel(18, 19.5);
  put(solid(g), shape(P, [-42, 9, 24], X, Y, Z, box(7, 7, 2.5, 1.2), 5));
  const boom = solid(g), flights = mk("path", { class: "nf lo" }, g);
  boom.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw(a) {
    a = Math.round(a * 100) / 100;
    if (a === last) return;
    last = a;
    const r = rad(a), U = [Math.cos(r), 0, Math.sin(r)], W = [-Math.sin(r), 0, Math.cos(r)], o = [HX, 0, HZ];
    put(boom, shape(P, add(add(o, U, BL / 2), W, 1.5), U, Y, W, box(BL / 2, BW, 3, 1.6), 1.5));
    let d = "";
    for (const u of [10, 20, 30]) { const c = add(add(o, U, u), W, 3); d += seg(P(...add(c, Y, -BW + 2)), P(...add(c, Y, BW - 2))); }
    flights.setAttribute("d", d);
  }
  draw(sp.x);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function go(t) {
    sp.t = t === null ? REST : A1 * t;
    read.textContent = t === null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      go(Math.abs(y) > 50 || x < X0 - 25 || x > X1 + 25 ? null : clamp((x - X0) / (X1 - X0), 0, 1));
    },
    leave: () => go(null),
  }));
  bag.add(() => svg.replaceChildren());
  go(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "shuttlecar",
  means: "A mining shuttle car: its conveyor boom tilts up to discharge, steeper the further forward the pointer is along the car.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[145, 137], [220, 170], [293, 194], null],
  mount,
});
