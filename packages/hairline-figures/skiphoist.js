/**
 * Skip hoist: a tall pair of guide posts on a pad, a crossbeam at the head
 * and a chute sloping off the top, with a skip riding between the guides.
 * The pointer's height along the tower is where the skip goes: it rises up
 * the guides, and near the head it tips forward over the chute. At rest the
 * skip waits partway up, bright. The slider is how quickly it follows (a
 * stiffer or softer spring).
 *
 * The pattern: one continuous value on a spring; the hit is a fixed band of
 * screen height taken from the rest pose.
 */
const {
  Cam, clamp, fit, hull, poly, proj, rad, rrect, spring, stepS,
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

const TOP = 112, PY = 18, Z0 = 4, Z1 = 72, SH = 20, TIP = 0.8, TMAX = 75, REST = 0.35, METRES = 30;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-30, -30, -4], [30, 30, -4], [30, -30, -4], [-30, 30, -4], [0, 0, TOP + 5], [-28, 0, Z1 + SH + 10], [44, 0, 70]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  const post = (y) => put(solid(g), shape(P, [0, y, TOP / 2], X, Y, Z, box(2.6, 2.6, 1.2, 0.8), TOP / 2));
  put(solid(g), shape(P, [0, 0, -2], X, Y, Z, box(30, 30, 6, 2), 2));
  post(-PY);
  const b = rad(28), CU = [Math.cos(b), 0, -Math.sin(b)], CW = [Math.sin(b), 0, Math.cos(b)];
  put(solid(g), shape(P, [30, 0, 72], CU, Y, CW, box(15, 10, 3, 1.4), 1.4));
  const skip = solid(g);
  skip.sil.classList.add("hi");
  post(PY);
  put(solid(g), shape(P, [0, 0, TOP + 2.5], X, Y, Z, box(3.2, PY + 3, 1.5, 0.9), 2.5));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw(t) {
    t = Math.round(t * 1000) / 1000;
    if (t === last) return;
    last = t;
    const zb = Z0 + (Z1 - Z0) * t, th = rad(t > TIP ? ((t - TIP) / (1 - TIP)) * TMAX : 0);
    const U = [Math.cos(th), 0, -Math.sin(th)], W = [Math.sin(th), 0, Math.cos(th)];
    put(skip, shape(P, add(add([12, 0, zb + SH], U, -12), W, -SH / 2), U, Y, W, box(12, 13, 3, 1.6), SH / 2));
  }
  draw(sp.x);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const lo = P(0, 0, Z0 + SH / 2)[1], hi = P(0, 0, Z1 + SH / 2)[1], cx = P(0, 0, 50)[0];
  function go(t) {
    sp.t = t === null ? REST : t;
    read.textContent = t === null ? "rest" : Math.round(t * METRES) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => go(Math.abs(sx - cx) > 80 || sy < P(0, 0, TOP)[1] - 20 || sy > P(30, 30, 0)[1] + 10 ? null : clamp((lo - sy) / (lo - hi), 0, 1)),
    leave: () => go(null),
  }));
  bag.add(() => svg.replaceChildren());
  go(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "skiphoist",
  means: "A skip hoist: the skip rises up its guides to the pointer's height and tips forward over the chute at the head.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 196], [200, 140], [200, 89], null],
  mount,
});
