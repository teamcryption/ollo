/**
 * Arc lamp: a laboratory carbon arc on a round foot, a column with two
 * sleeves, each sleeve holding an arm and a pointed carbon rod, one rod
 * pointing up and one hanging down, tip to tip. The pointer's height over the
 * lamp is where the upper carbon should stand: its sleeve slides on a spring
 * and the gap between the tips closes or opens. At rest the gap is half open,
 * the upper carbon bright. The slider is the widest gap.
 *
 * The pattern: a continuous aim (spotlights' spring, on one height); the hit
 * maps the pointer's screen height between two fixed points, never the pose.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = -17, CY = 5, LOW = 24, REST = 0.5;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** A bar from a to b with the cross-section sec ({u, v} samples), as an outline. */
function tube(P, a, b, sec) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d);
  for (let i = 0; i < 3; i++) d[i] /= n;
  let u = [d[1], -d[0], 0];
  const un = Math.hypot(...u);
  u = un < 1e-6 ? [1, 0, 0] : u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const ring = (c) => sec.map((s) => P(c[0] + s.u * u[0] + s.v * v[0], c[1] + s.u * u[1] + s.v * v[1], c[2] + s.u * u[2] + s.v * v[2]));
  return poly(hull(ring(a).concat(ring(b))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gmax = value;
  const C = Cam(45, 0.5, 2.38);
  const top = LOW + 3 + 25 + 29 + 24 + 6;
  fit(C, [[-26, -26, 0], [26, 26, 0], [26, -26, 0], [-26, 26, 0], [CX, CY, top + 6], [0, 0, top]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, 26, 64), disc(0, 0, 23.5, 64), 0, 6));
  put(solid(g), prism(P, front, disc(CX, CY, 4.5), disc(CX, CY, 3), 6, top + 6));
  const armSec = rrect(-3, -2.5, 3, 2.5, 1.5, 3);

  /** One holder: a sleeve on the column at height h, an arm to the axis, a collar and a pointed rod. */
  function holder(up) {
    const grp = mk("g", {}, g);
    const sleeve = solid(grp), arm = mk("path", { class: "sil" }, grp), collar = solid(grp), knob = mk("path", { class: "sil" }, grp);
    const rod = mk("path", { class: up ? "sil" : "sil hi" }, grp);
    return (h) => {
      put(sleeve, prism(P, front, disc(CX, CY, 7.5), disc(CX, CY, 6), h - 6, h + 6));
      arm.setAttribute("d", tube(P, [CX, CY, h], [0, 0, h], armSec));
      const kx = CX + 7, ky = CY + 7;
      knob.setAttribute("d", tube(P, [CX + 4, CY + 4, h], [kx, ky, h], circ(2.6, 14)));
      const z0 = up ? h + 3 : h - 3, z1 = up ? h - 5 : h + 5;
      put(collar, prism(P, front, disc(0, 0, 6), disc(0, 0, 4.5), Math.min(z0, z1), Math.max(z0, z1)));
      const s = up ? 1 : -1, rz0 = z0, rz1 = z0 + s * 18, tz = rz1 + s * 7;
      const pts = ringAt(P, disc(0, 0, 4.4), rz0).concat(ringAt(P, disc(0, 0, 4.4), rz1), [P(0, 0, tz)]);
      rod.setAttribute("d", poly(hull(pts)));
    };
  }
  holder(true)(LOW);
  const upper = holder(false);
  // upper tip = h - 28
  const LT = LOW + 3 + 18 + 7;
  const gap = spring(REST * gmax);
  let last = NaN, over = false;
  const draw = () => { const v = Math.round(gap.x * 50) / 50; if (v !== last) { last = v; upper(LT + 28 + 1 + v); } };

  const B = register(stage, (dt) => { const m = stepS(gap, dt); draw(); return m; });
  bag.add(B.unregister);

  const yShut = P(0, 0, LT + 1)[1], yOpen = () => P(0, 0, LT + 1 + gmax)[1];
  const xs = [P(-26, 26, 0)[0] - 10, P(26, -26, 0)[0] + 10];
  function show() {
    read.textContent = over ? `${(gap.t * 0.25 + 0.5).toFixed(1)} mm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      over = p[0] > xs[0] && p[0] < xs[1];
      gap.t = over ? clamp((yShut - p[1]) / (yShut - yOpen()), 0, 1) * gmax : REST * gmax;
      show();
    },
    leave: () => { over = false; gap.t = REST * gmax; show(); },
  }));
  bag.add(() => svg.replaceChildren());
  show();
  return {
    set: (v) => { gmax = v; if (!over) gap.t = REST * gmax; B.wake(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "arclamp",
  means: "A carbon arc lamp: the pointer's height slides the upper carbon, closing or opening the gap between the two tips.",
  rules: [1, 3, 5, 8],
  range: [8, 16, 24],
  tour: [[200, 60], [200, 112], [200, 150], null],
  mount,
});
