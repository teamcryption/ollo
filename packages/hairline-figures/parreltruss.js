/**
 * Parrel truss: a mast standing on a deck with a yard slung across its fore
 * side, held to the mast by a parrel, two tiers of rolling beads round the
 * mast. The pointer's height is where the yard should be: it slides up or down
 * the mast on a spring, the beads riding with it and the lifts from the
 * masthead following. At rest the yard sits a little above half-mast, bright.
 * The slider is how quickly it follows.
 *
 * The pattern: one continuous value (a spring on the yard's height); the hit is
 * the pointer's screen height, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RM = 5, TOP = 150, HALF = 66, RY = 4.2, ZMIN = 34, ZMAX = 132, REST = 92, NB = 10;
const W = [0.612, 0.612, 0.5], A = [0.7071, -0.7071, 0], F = [0.7071, 0.7071, 0];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-30, -30, -5], [30, 30, -5], [HALF * A[0], HALF * A[1], ZMAX], [-HALF * A[0], -HALF * A[1], ZMAX], [0, 0, TOP + 6]], 200, 162);
  const P = proj(C), front = facing(C);
  /** A ring of radius r round centre c, square to axis d, projected. */
  function oring(c, d, r, n = 24) {
    const u = norm(cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = cross(d, u);
    return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...c.map((x, j) => x + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  }
  const g = mk("g", {}, svg);
  const [dr, di] = rings(-30, -30, 30, 30, 8, 2);
  put(solid(g), prism(P, front, dr, di, -5, 0));
  // beads: their angles round the mast, split into the far half and the near half
  const ang = Array.from({ length: NB }, (_, i) => (i / NB) * Math.PI * 2 + 0.3);
  const far = ang.filter((a) => Math.cos(a) * W[0] + Math.sin(a) * W[1] < 0), near = ang.filter((a) => !far.includes(a));
  const mkBeads = (list) => list.flatMap((a) => [-1, 1].map((s) => ({ a, s, el: mk("path", { class: "" }, g) })));
  const farB = mkBeads(far);
  put(solid(g), prism(P, front, disc(0, 0, RM), disc(0, 0, RM - 1.5), 0, TOP));
  const [hr, hi] = rings(-6, -6, 6, 6, 3, 1.2);
  put(solid(g), prism(P, front, hr, hi, TOP - 8, TOP));
  put(solid(g), prism(P, front, disc(0, 0, 4.5, 24), disc(0, 0, 3.5, 24), TOP, TOP + 3));
  const nearB = mkBeads(near);
  const yard = mk("path", { class: "sil" }, g), cap = mk("path", { class: "nf lo" }, g), lifts = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw(z) {
    if (z === last) return;
    last = z;
    for (const b of farB.concat(nearB)) {
      const c = [(RM + 2.4) * Math.cos(b.a), (RM + 2.4) * Math.sin(b.a), z + b.s * 7];
      b.el.setAttribute("d", poly(oring(c, W, 2.4, 14)));
    }
    const o = RM + RY + 1, cen = [F[0] * o, F[1] * o, z];
    const at = (t) => cen.map((x, j) => x + A[j] * t);
    const end0 = oring(at(-HALF), A, 2.2), end1 = oring(at(HALF), A, 2.2);
    const mids = oring(at(-14), A, RY).concat(oring(at(14), A, RY));
    yard.setAttribute("d", poly(hull(end0.concat(end1, mids))));
    cap.setAttribute("d", poly(end0));
    lifts.setAttribute("d", seg(P(...at(-HALF + 4)), P(0, 0, TOP - 4)) + seg(P(...at(HALF - 4)), P(0, 0, TOP - 4)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  const y0 = P(0, 0, 0)[1], perZ = (y0 - P(0, 0, 100)[1]) / 100;

  function retarget() {
    sp.t = over ?? REST;
    yard.classList.add("hi");
    read.textContent = over === null ? "rest" : `${(sp.t / 10).toFixed(1)} m`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([, sy]) => { over = clamp((y0 - sy) / perZ, ZMIN, ZMAX); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "parreltruss",
  means: "A yard held to its mast by a parrel of rolling beads: it slides up or down the mast toward the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 60], [200, 230], [200, 120], null],
  mount,
});
