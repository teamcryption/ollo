/**
 * Rescue reel: a rope drum between two spoked flanges, carried on A-frame
 * legs, with the line paid out from the bottom of the coil along the ground
 * to a throw ring. The pointer's distance out along the line is how much
 * rope is out: the drum turns, the coil thins and the line runs out after
 * the pointer. At rest a short length is out, its ring bright. The slider is
 * how much rope the drum holds.
 *
 * The pattern: a continuous input on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, proj, ringAt, run, spring, stepS, unproj,
  disposer, mk, pointer, register,
} = HL;

const AZ = 34, FR = 24, FX = 16, Y0 = 24, LMAX = 64, REST = 12;

function tube(P, a, b, r, n = 24) {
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
  let hold = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-FX - 3, -22, 0], [FX + 3, 22, 0], [0, 0, AZ + FR], [-FX, 0, AZ + FR], [FX, 0, AZ - FR], [0, Y0 + LMAX + 6, 0], [-6, Y0 + LMAX, 0]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const leg = (x) => tube(P, [x, 0, AZ], [x, -22, 0], 1.8) + tube(P, [x, 0, AZ], [x, 22, 0], 1.8);
  const disc = (x) => tube(P, [x - 1.2, 0, AZ], [x + 1.2, 0, AZ], FR, 40);

  // far legs and far flange, then the coil, the line, the near flange and legs
  mk("path", { class: "sil", d: leg(-FX - 2.5) }, g);
  mk("path", { class: "sil", d: disc(-FX) }, g);
  const coil = mk("path", { class: "sil" }, g), wraps = mk("path", { class: "nf lo" }, g);
  const line = mk("path", { class: "nf sil" }, g), ring = mk("path", { class: "nf sil" }, g);
  mk("path", { class: "sil", d: disc(FX) }, g);
  const spokes = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "sil", d: tube(P, [FX + 1, 0, AZ], [FX + 4, 0, AZ], 4.5) }, g);
  mk("path", { class: "sil", d: leg(FX + 2.5) }, g);
  const L = spring(REST * hold);
  let last = NaN;

  function draw(l) {
    if (l === last) return;
    last = l;
    const rw = lerp(FR - 5, 7, l / LMAX), rot = l / 9;
    coil.setAttribute("d", tube(P, [-FX + 1, 0, AZ], [FX - 1, 0, AZ], rw, 32));
    const fr = circ(rw, 32).filter((q) => q.nv > 0);
    wraps.setAttribute("d", [-8, 0, 8].map((x) => open(fr.map((q) => P(x, q.nv * rw, AZ + q.nu * rw)))).join(""));
    let sp = "";
    for (let k = 0; k < 6; k++) {
      const a = rot + (k * Math.PI) / 3;
      sp += open([P(FX + 1.3, 6 * Math.cos(a), AZ + 6 * Math.sin(a)), P(FX + 1.3, 21 * Math.cos(a), AZ + 21 * Math.sin(a))]);
    }
    spokes.setAttribute("d", sp);
    const end = Y0 + l;
    line.setAttribute("d", open([P(0, 2, AZ - rw), P(0, Y0 * 0.55, AZ * 0.35), P(0, Y0, 0.8), P(0, end, 0.8)]));
    ring.setAttribute("d", open(ringAt(P, circ(5, 28), 0.8).map((p) => [p[0] + P(0, end + 5, 0)[0] - P(0, 0, 0)[0], p[1] + P(0, end + 5, 0)[1] - P(0, 0, 0)[1]])) + "Z"
      + poly(ringAt(P, circ(2.6, 20), 0.8).map((p) => [p[0] + P(0, end + 5, 0)[0] - P(0, 0, 0)[0], p[1] + P(0, end + 5, 0)[1] - P(0, 0, 0)[1]])));
  }

  const B = register(stage, (dt) => { const m = stepS(L, dt); draw(Math.round(L.x * 20) / 20); return m; });
  bag.add(B.unregister);

  let on = null;
  function set(l) {
    on = l;
    L.t = (l == null ? REST : l) * hold;
    [line, ring].forEach((el) => el.classList.add("hi"));
    read.textContent = l == null ? "rest" : Math.round(L.t / 2) + " m";
    B.wake();
  }
  // the hit: the pointer on the ground, how far out along the line it is
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (Math.abs(x) > 36 || y < -30 || y > Y0 + LMAX + 16) return set(null);
    set(clamp(y - Y0, 0, LMAX));
  }
  set(null);
  bag.add(pointer(stage, { move, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { hold = v; set(on); }, destroy: bag.dispose };
}

hairline({
  name: "rescuereel",
  means: "A rescue reel: the drum turns and pays out the line to the pointer, and the read-out gives the metres out.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[141, 257], [106, 275], [236, 210], null],
  mount,
});
