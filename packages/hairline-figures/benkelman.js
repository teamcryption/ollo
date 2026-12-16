/**
 * Benkelman beam: a long low beam on a cross foot and a front foot, a dial
 * gauge on its top, and the slim probe arm reaching forward from a pivot at
 * its nose. The pointer's reach along the probe dips the arm on a spring and
 * the dial's needle turns with it; the read-out gives the deflection. At rest
 * the needle is bright; under the pointer the probe takes the bright.
 * The slider is how deep the probe may dip.
 *
 * The pattern: one part turned about its pivot (lever), read on a dial.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid, rad,
} = HL;

const PX = 20, PZ = 11, AL = 62, REST = 2, DIP = 8.5, DX = -30, V = [0.612, 0.612, 0.5];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const disc = (r, x, y, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** A round tube from p0 to p1; the crease is the end facing the eye. */
function tube(P, p0, p1, r, ins = 0.6, n = 20) {
  const d0 = p1.map((x, j) => x - p0[j]), L = Math.hypot(...d0), d = d0.map((x) => x / L);
  let u = [d[1], -d[0], 0]; const un = Math.hypot(...u) || 1; u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (c, rr) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(...[0, 1, 2].map((j) => c[j] + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
  });
  return { sil: poly(hull(ring(p0, r).concat(ring(p1, r)))), crease: poly(ring(dot3(d, V) > 0 ? p1 : p0, r - ins)) };
}

function mount({ stage, svg, read }, value) {
  let deep = value, p = -1;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-70, -20, 0], [PX + AL + 2, 6, 0], [-70, 20, 0], [PX + AL, 0, PZ + 4], [DX, 0, 26]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  box(-70, -20, -60, 20, 3, 1.2, 0, 8);
  box(4, -5, 14, 5, 2.5, 1, 0, 8);
  box(-72, -5, PX + 2, 5, 2.5, 1.2, 8, 14);
  put(solid(g), prism(P, front, disc(10, DX, 0), disc(8.6, DX, 0), 14, 22));
  const needle = mk("path", { class: "nf hi" }, g), hub = mk("path", { d: poly(disc(1.2, DX, 0, 12).map((q) => P(q.u, q.v, 22))), class: "nf" }, g);
  const arm = solid(g), toe = solid(g);
  put(solid(g), prism(P, front, disc(3, PX, 0, 16), disc(2, PX, 0, 16), 8, 14));

  const a = spring(REST);
  let last = NaN;
  function draw(ang) {
    if (ang === last) return;
    last = ang;
    const c = Math.cos(rad(ang)), s = Math.sin(rad(ang)), tip = [PX + AL * c, 0, PZ - AL * s];
    put(arm, tube(P, [PX, 0, PZ], tip, 1.8));
    put(toe, tube(P, tip, [tip[0], 0, tip[2] - 2.5], 2.2, 0.6, 16));
    const w = rad(-60 + (ang - REST) * 32);
    needle.setAttribute("d", seg(P(DX, 0, 22), P(DX + 7.5 * Math.cos(w), 7.5 * Math.sin(w), 22)));
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(a.x); return m; });
  bag.add(B.unregister);

  function dip(t) {
    p = t;
    a.t = t < 0 ? REST : REST + DIP * deep * t;
    arm.sil.classList.toggle("hi", t >= 0); needle.classList.toggle("hi", t < 0);
    const mm = AL * (Math.sin(rad(a.t)) - Math.sin(rad(REST))) / 4;
    read.textContent = t < 0 ? "rest" : mm.toFixed(1) + " mm";
    B.wake();
  }
  dip(-1);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 0);
      if (Math.abs(y) > 40 || x < PX - 10 || x > PX + AL + 30) dip(-1); else dip(clamp((x - PX) / AL, 0, 1));
    },
    leave: () => dip(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { deep = v; if (p >= 0) dip(p); }, destroy: bag.dispose };
}

hairline({
  name: "benkelman",
  means: "A Benkelman beam: the pointer's reach along the probe arm dips it on its pivot, and the dial's needle turns with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.8, 1],
  tour: [[272, 184], [304, 196], [335, 220], null],
  mount,
});
