/**
 * Manual breast pump: a bottle with a level line inside, a screw collar, the
 * pump body on top with a funnel reaching forward, and a lever hinged on the
 * body's back. The pointer's height squeezes the lever down on a spring, and
 * the milk level in the bottle rises with it. At rest the lever stands open
 * and the milk line is bright. The slider is how far the pointer travels for
 * a full squeeze.
 *
 * The pattern: a continuous input driving one part (airpump).
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BR = 13, BH = 46, REST = 0.2, PV = [-6, 0, 74], LL = 50;
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function tube(P, a, b, r0, r1, n = 24) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), L = Math.hypot(...d) || 1, e = d.map((x) => x / L);
  const h = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
  });
  return [ring(a, r0), ring(b, r1)];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let span = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-BR, -BR, 0], [BR, BR, 0], [BR, -BR, 0], [-BR, BR, 0], [0, 40, 70], [PV[0] + LL * 0.87, 0, PV[2] + LL * 0.5 + 4], [PV[0] + LL, 0, PV[2] - LL * 0.34 - 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, BR), disc(0, 0, BR - 1.5), 0, BH));
  const milk = mk("path", { class: "nf" }, g);
  put(solid(g), prism(P, front, disc(0, 0, BR + 1.2), disc(0, 0, BR - 0.5), BH, BH + 8));
  put(solid(g), prism(P, front, disc(0, 0, 9), disc(0, 0, 7.5), BH + 8, PV[2] - 2));
  const lever = mk("path", { class: "sil" }, g), grip = mk("path", { class: "nf lo" }, g);
  // the funnel: a flared cone reaching forward from the body
  const [fa, fb] = tube(P, [0, 6, 64], [0, 34, 70], 5, 16, 40);
  mk("path", { d: poly(hull(fa.concat(fb))), class: "sil" }, g);
  mk("path", { d: poly(tube(P, [0, 33, 69.8], [0, 34, 70], 14, 14, 40)[1]), class: "nf lo" }, g);
  const p = spring(REST);
  let last = NaN;

  function draw() {
    const v = Math.round(p.x * 400) / 400;
    if (v === last) return;
    last = v;
    const a = (lerp(30, -20, v) * Math.PI) / 180, dir = [Math.cos(a), 0, Math.sin(a)];
    const end = PV.map((q, j) => q + dir[j] * LL), mid = PV.map((q, j) => q + dir[j] * LL * 0.55);
    const [l0, l1] = tube(P, PV, end, 3, 3.2);
    lever.setAttribute("d", poly(hull(l0.concat(l1))));
    const [g0, g1] = tube(P, mid, end, 3.2, 3.2);
    grip.setAttribute("d", poly(g0) + poly(g1));
    milk.setAttribute("d", poly(ringAt(P, disc(0, 0, BR - 1.5), 3 + v * (BH - 10))));
  }

  const B = register(stage, (dt) => { const m = stepS(p, dt); draw(); return m; });
  bag.add(B.unregister);
  const Y0 = P(...PV)[1] - 50;

  function aim(on, sy) {
    p.t = on ? clamp((sy - Y0) / span, 0, 1) : REST;
    lever.classList.toggle("hi", on);
    milk.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(lerp(10, 150, p.t)) + " ml" : "rest";
    B.wake();
  }
  aim(false, 0);
  bag.add(pointer(stage, { move: ([, sy]) => aim(true, sy), leave: () => aim(false, 0) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { span = v; }, destroy: bag.dispose };
}

hairline({
  name: "breastpump",
  means: "A manual breast pump on its bottle: the pointer's height squeezes the lever down and the milk level rises.",
  rules: [1, 3, 5, 8],
  range: [80, 130, 180],
  tour: [[200, 120], [220, 220], [200, 170], null],
  mount,
});
