/**
 * Stirrup pump: a tall barrel standing on its foot stirrup, a collar at the
 * top, a short delivery spout off its side and a T-handle on the piston rod.
 * The pointer's height over the pump is where the handle goes: it pumps up
 * and down on a spring, and the read-out gives the flow that stroke makes.
 * At rest the handle sits part-way up, bright. The slider is the stroke.
 *
 * The pattern: a continuous input on a spring; the hit is the pointer's
 * screen height against the rest pose's fixed points, never the moving handle.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BR = 8, BZ = 56, CZ = 61, H0 = 66, HMAX = 32, REST = 0.3;

function tube(P, a, b, r, n = 20) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, e = d.map((x) => x / L);
  const t = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
  const ring = (c) => Array.from({ length: n }, (_, i) => {
    const s = (i / n) * Math.PI * 2, cs = Math.cos(s), sn = Math.sin(s);
    return P(c[0] + r * (cs * u[0] + sn * v[0]), c[1] + r * (cs * u[1] + sn * v[1]), c[2] + r * (cs * u[2] + sn * v[2]));
  });
  return poly(hull(ring(a).concat(ring(b))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stroke = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-8, -8, 0], [34, 8, 0], [-16, 0, H0 + HMAX + 3], [16, 0, H0 + HMAX + 3], [0, 18, 46]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the foot stirrup: a plate on the ground with its open tread
  const [fr, fi] = rings(-8, -7, 34, 7, 5, 1);
  const foot = solid(g);
  put(foot, prism(P, front, fr, fi, 0, 2));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(14, -3.5, 30, 3.5, 3, 4), 2)) }, foot.g);
  // the barrel, its seam bands, the collar
  const barrel = solid(g);
  put(barrel, prism(P, front, circ(BR, 40), circ(BR - 1, 40), 2, BZ));
  const fr2 = circ(BR, 40).filter(front);
  mk("path", { class: "nf lo", d: [16, 36].map((z) => "M" + ringAt(P, fr2, z).map((p) => p.join(",")).join("L")).join("") }, barrel.g);
  put(solid(g), prism(P, front, circ(BR + 2, 40), circ(BR + 1, 40), BZ, CZ));
  // the delivery spout, out of the side toward us
  mk("path", { class: "sil", d: tube(P, [0, 5, 50], [0, 17, 45], 2.2) }, g);
  mk("path", { class: "sil", d: tube(P, [0, 16.5, 45.2], [0, 19, 44.2], 3) }, g);
  // the piston rod and the T-handle with its two grips
  const rod = mk("path", { class: "sil" }, g);
  const bar = mk("path", { class: "sil" }, g);
  const grips = mk("path", { class: "sil" }, g);
  const h = spring(H0 + REST * HMAX * stroke);
  let last = NaN;

  function draw(z) {
    if (z === last) return;
    last = z;
    rod.setAttribute("d", tube(P, [0, 0, CZ], [0, 0, z], 1.6));
    bar.setAttribute("d", tube(P, [-10, 0, z], [10, 0, z], 2));
    grips.setAttribute("d", tube(P, [-16, 0, z], [-9, 0, z], 2.8) + tube(P, [9, 0, z], [16, 0, z], 2.8));
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(Math.round(h.x * 100) / 100); return m; });
  bag.add(B.unregister);

  // the hit: screen height against fixed rest points of the pump's axis
  const yLo = P(0, 0, H0)[1], yHi = P(0, 0, H0 + HMAX)[1], xc = P(0, 0, 0)[0];
  let on = null;
  function set(t) {
    on = t;
    const f = t == null ? REST : t;
    h.t = H0 + f * HMAX * stroke;
    [bar, grips].forEach((el) => el.classList.add("hi"));
    read.textContent = t == null ? "rest" : Math.round(4 + 26 * f * stroke) + " l/min";
    B.wake();
  }
  function move([sx, sy]) {
    if (Math.abs(sx - xc) > 80 || sy > P(0, 0, 0)[1] + 20 || sy < yHi - 30) return set(null);
    set(clamp((yLo - sy) / (yLo - yHi), 0, 1));
  }
  set(null);
  bag.add(pointer(stage, { move, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stroke = v; set(on); }, destroy: bag.dispose };
}

hairline({
  name: "stirruppump",
  means: "A stirrup pump: the T-handle pumps up and down with the pointer's height, and the read-out gives the flow.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[192, 43], [192, 131], [192, 80], null],
  mount,
});
