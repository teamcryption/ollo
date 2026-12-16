/**
 * Cast saw: a plaster arm cast lying on a pad, the hand out of its end, and a
 * hand-held oscillating saw standing on it, blade down. The pointer says how
 * far along the cast to cut: the saw runs there on a spring, the cut line
 * follows it from the wrist, and the cast spreads open behind the blade. At
 * rest the saw is part way along and the cut is bright. The slider is how far
 * the cut cast opens.
 *
 * The pattern: a continuous position on a spring, hit on a fixed plane.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 96, R0 = 12, R1 = 8, PZ = 4, XS = 94, XMIN = 14, REST = 56, LEN = 44;
const rr = (x) => lerp(R0, R1, x / X1), axz = (x) => PZ + rr(x), top = (x) => PZ + 2 * rr(x);
const DIR = (() => { const d = [0.42, -0.12, 0.9], n = Math.hypot(...d); return d.map((v) => v / n); })();

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-8, -24, 0], [122, -24, 0], [-8, 24, 0], [122, 24, 0], [XMIN + 22, -14, top(XMIN) + 9 + LEN], [XS + 24, -14, top(XS) + 9 + LEN]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-8, -24, 122, 24, 6, 2);
  put(solid(g), prism(P, front, pr, pi, 0, PZ));
  // the cast: a tapered tube, open at the wrist
  const vring = (x, r, cy = 0, cz = axz(x), n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, cy + r * Math.cos(t), cz + r * Math.sin(t)); });
  mk("path", { class: "sil", d: poly(hull(vring(0, R0).concat(vring(X1, R1)))) }, g);
  mk("path", { d: poly(vring(X1, R1)) }, g);
  mk("path", { class: "lo nf", d: poly(vring(X1 + 0.1, R1 - 2)) }, g);
  // the hand out of the cast: palm and thumb
  const [hr, hi] = rings(X1 - 2, -6, 114, 6, 4, 1.5);
  put(solid(g), prism(P, front, hr, hi, PZ, PZ + 8));
  const [tr, ti] = rings(X1 + 2, 6, X1 + 10, 10, 2, 0.8);
  put(solid(g), prism(P, front, tr, ti, PZ, PZ + 6));
  const cut = mk("path", { class: "nf hi" }, g);
  const body = mk("path", { class: "sil" }, g), cap = mk("path", { class: "lo nf" }, g);
  const blade = mk("path", { class: "sil" }, g), hub = mk("path", { class: "lo nf" }, g);
  const xc = spring(REST);
  let last = NaN;

  /** A ring of radius r round the point c, square to d. */
  function across(c, d, r) {
    let u = [d[1], -d[0], 0]; const un = Math.hypot(...u) || 1; u = u.map((v) => v / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    return Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  }

  function draw() {
    if (xc.x === last) return;
    last = xc.x;
    const x = xc.x, gg = gap * clamp((XS - x) / 50, 0, 1);
    const edge = (s) => P(XS, s * gg, axz(XS) + Math.sqrt(rr(XS) ** 2 - gg * gg));
    cut.setAttribute("d", open([edge(-1), P(x, 0, top(x)), edge(1)]));
    const hz = top(x) + 8, c0 = [x + 1, -7, hz + 2], c1 = c0.map((v, j) => v + DIR[j] * LEN);
    const end = across(c1, DIR, 8.5);
    const bh = hull(across(c0, DIR, 6.5).concat(end));
    body.setAttribute("d", poly(fillet(bh, bh.map(() => 2))));
    cap.setAttribute("d", poly(end));
    const bl = hull(vring(x, 11, -0.8, hz, 32).concat(vring(x, 11, 0.8, hz, 32)));
    blade.setAttribute("d", poly(bl));
    hub.setAttribute("d", poly(vring(x, 3, 0.9, hz, 16)));
  }

  const B = register(stage, (dt) => { const m = stepS(xc, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(x) {
    xc.t = x ?? REST;
    read.textContent = x === null ? "rest" : Math.round((XS - x) / 4) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], top(50));
      retarget(Math.abs(y) > 40 || x < -24 || x > 130 ? null : clamp(x, XMIN, XS - 4));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { gap = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "castsaw",
  means: "A plaster arm cast on a pad: the cast saw cuts along it to the pointer, and the cast opens behind the blade.",
  rules: [1, 3, 5, 8],
  range: [0, 3, 5],
  tour: [[163, 156], [246, 206], [132, 138], null],
  mount,
});
