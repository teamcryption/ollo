/**
 * Fire squirt: a brass hand squirt lying on two saddles, a long barrel with a
 * tapering nozzle at its far end and the plunger rod with a T-handle out of
 * its near end. The pointer's reach along the barrel draws the plunger back
 * on a spring; the read-out gives the water drawn in. At rest the handle is
 * drawn back a little, bright. The slider is the stroke's length.
 *
 * The pattern: one part drawn along its axis (press), lying down.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 15, R = 9, X0 = -40, X1 = 30, STROKE = 44, REST = 6, V = [0.612, 0.612, 0.5];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** A round tube from p0 (radius r0) to p1 (radius r1); the crease is the end facing the eye. */
function tube(P, p0, p1, r0, r1, ins = 0.8, n = 24) {
  const d0 = p1.map((x, j) => x - p0[j]), L = Math.hypot(...d0), d = d0.map((x) => x / L);
  const h = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
  });
  const far = dot3(d, V) > 0;
  return { sil: poly(hull(ring(p0, r0).concat(ring(p1, r1)))), crease: poly(ring(far ? p1 : p0, Math.max(0.4, (far ? r1 : r0) - ins))) };
}

function mount({ stage, svg, read }, value) {
  let len = value, p = -1;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  const XE = X1 + 12 + STROKE;
  fit(C, [[-60, -16, 0], [XE + 3, 16, 0], [-60, 0, ZC + R], [XE + 3, -16, ZC + 3], [XE + 3, 16, ZC - 3], [X0, 0, ZC + R]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (const x of [-26, 18]) { const [a, b] = rings(x - 5, -8, x + 5, 8, 2, 1); put(solid(g), prism(P, front, a, b, 0, ZC - 6)); }
  put(solid(g), tube(P, [-60, 0, ZC], [X0, 0, ZC], 1.6, 4.2, 0.6));
  put(solid(g), tube(P, [X0, 0, ZC], [X1, 0, ZC], R, R, 1.2, 40));
  put(solid(g), tube(P, [X1 - 1, 0, ZC], [X1 + 3, 0, ZC], R + 1.2, R + 1.2, 1, 40));
  const rod = solid(g), handle = solid(g);
  handle.sil.classList.add("hi");

  const d = spring(REST);
  let last = NaN;
  function draw(x) {
    if (x === last) return;
    last = x;
    const e = X1 + 12 + x;
    put(rod, tube(P, [X1 + 3, 0, ZC], [e, 0, ZC], 2, 2, 0.6, 16));
    put(handle, tube(P, [e, -15, ZC], [e, 15, ZC], 2.8, 2.8, 0.8, 16));
  }
  const B = register(stage, (dt) => { const m = stepS(d, dt); draw(d.x); return m; });
  bag.add(B.unregister);

  function pull(t) {
    p = t;
    d.t = t < 0 ? REST : REST + (STROKE * len - REST) * t;
    read.textContent = t < 0 ? "rest" : Math.round(d.t * 11) + " ml";
    B.wake();
  }
  pull(-1);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZC);
      if (Math.abs(y) > 45 || x < X0 - 30 || x > XE + 30) pull(-1); else pull(clamp((x - X0) / (XE - X0), 0, 1));
    },
    leave: () => pull(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { len = v; if (p >= 0) pull(p); }, destroy: bag.dispose };
}

hairline({
  name: "firesquirt",
  means: "A brass fire squirt on two saddles: the pointer's reach along the barrel draws the plunger back to fill it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.8, 1],
  tour: [[110, 120], [195, 160], [288, 209], null],
  mount,
});
