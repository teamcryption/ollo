/**
 * Escape chute: a rounded entry frame on a wall plate, a grab rail on each
 * side of the opening, and the fabric chute hanging from it, held open by
 * hoops that bunch up when it is packed. The pointer's height below the
 * frame is how far the chute unfurls: the hoops spread out, the nearest to
 * the frame first, and the bottom hoop leads. At rest the chute is part-way
 * down, its bottom hoop bright. The slider is how far it can fall.
 *
 * The pattern: a continuous input on a spring; the hit is the pointer's
 * screen height against fixed rest points, never the moving chute.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FZ = 84, FH = 8, R = 11, N = 7, LMIN = 8, LMAX = 80, REST = 0.35;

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
  let reach = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-18, -24, 106], [18, -24, 106], [-17, 17, FZ], [17, 17, FZ], [-14, 0, FZ - LMAX], [14, 0, FZ - LMAX], [0, 14, FZ - LMAX]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the wall plate behind, with its four bolt dots
  const [pr, pi] = rings(-18, -24, 18, -19, 2, 0.8);
  const plate = solid(g);
  put(plate, prism(P, front, pr, pi, FZ - 22, 106));
  mk("path", { class: "nf lo", d: [[-13, FZ - 16], [13, FZ - 16], [-13, 100], [13, 100]].map(([x, z]) => poly(circ(1.4, 10).map((q) => P(x + q.u, -19, z + q.v)))).join("") }, plate.g);
  // the chute, its hoops, the leading hoop
  const sil = mk("path", { class: "sil" }, g), hoops = mk("path", { class: "nf lo" }, g), lead = mk("path", { class: "nf sil hi" }, g);
  // the entry frame and its opening
  const [fr, fi] = rings(-17, -17, 17, 17, 7, 1.5);
  const frame = solid(g);
  put(frame, prism(P, front, fr, fi, FZ, FZ + FH));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-12, -12, 12, 12, 9, 6), FZ + FH)) }, frame.g);
  // grab rails, far then near
  const rail = (x) => tube(P, [x, -9, FZ + FH], [x, -9, FZ + FH + 11], 1.4) + tube(P, [x, 9, FZ + FH], [x, 9, FZ + FH + 11], 1.4) + tube(P, [x, -9, FZ + FH + 11], [x, 9, FZ + FH + 11], 1.4);
  mk("path", { class: "sil", d: rail(-14) }, g);
  mk("path", { class: "sil", d: rail(14) }, g);
  const len = spring(lerp(LMIN, LMAX, REST * reach));
  let last = NaN;

  function draw(l) {
    if (l === last) return;
    last = l;
    const rs = [], zs = [];
    for (let i = 0; i <= N; i++) {
      const f = i / N, z = FZ - 1 - l * Math.pow(f, 1 + 0.6 * (1 - l / LMAX)), r = R + 2.5 * f * f;
      zs.push(z); rs.push(circ(r, 32));
    }
    sil.setAttribute("d", poly(hull(rs.flatMap((ring, i) => ringAt(P, ring, zs[i])))));
    hoops.setAttribute("d", rs.slice(1, N).map((ring, i) => open(ringAt(P, run(ring, front), zs[i + 1]))).join(""));
    lead.setAttribute("d", open(ringAt(P, run(rs[N], front), zs[N])));
  }

  const B = register(stage, (dt) => { const m = stepS(len, dt); draw(Math.round(len.x * 20) / 20); return m; });
  bag.add(B.unregister);

  // the hit: screen height between the frame's foot and the lowest the chute can reach
  const yTop = P(0, 0, FZ)[1], yBot = P(0, 0, FZ - LMAX)[1], xc = P(0, 0, 0)[0];
  let on = null;
  function set(t) {
    on = t;
    len.t = lerp(LMIN, LMAX, (t == null ? REST : t) * reach);
    read.textContent = t == null ? "rest" : Math.round(len.t / 8) + " m";
    B.wake();
  }
  function move([sx, sy]) {
    if (Math.abs(sx - xc) > 70 || sy < P(0, -24, 106)[1] - 10 || sy > yBot + 30) return set(null);
    set(clamp((sy - yTop) / (yBot - yTop), 0, 1));
  }
  set(null);
  bag.add(pointer(stage, { move, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; set(on); }, destroy: bag.dispose };
}

hairline({
  name: "escapechute",
  means: "An escape chute: it unfurls from its entry frame down to the pointer, hoop by hoop, and the read-out gives the drop.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[192, 273], [192, 96], [192, 200], null],
  mount,
});
