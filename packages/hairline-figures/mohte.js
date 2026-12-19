/**
 * Mohte: a bullock well lift, a round stone well with two posts and a beam
 * over it, a pulley wheel hung from the beam, and the rope running from a
 * stake over the wheel down to a leather bag with an iron mouth ring, a bale
 * and a trunk spout. The pointer is how far the bullocks have walked: the
 * higher it sits over the figure, the higher the bag rises out of the well, on
 * a spring. At rest the bag hangs just above the rim, bright. The slider is
 * how quickly the bag follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value (terrain's spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RW = 22, HW = 10, PX = 30, BEAM = 84, PCZ = 72, PR = 8, ZMIN = 12, ZMAX = 38, ZREST = 17, SY = 62;
const V = [0.612, 0.612, 0.5];

function tube(P, a, b, r0, r1, n = 24) {
  let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const L = Math.hypot(...d) || 1; d = d.map((x) => x / L);
  const w = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]]; const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI, cs = Math.cos(t) * r, sn = Math.sin(t) * r;
    return P(c[0] + cs * u[0] + sn * v[0], c[1] + cs * u[1] + sn * v[1], c[2] + cs * u[2] + sn * v[2]);
  });
  const A = ring(a, r0), B = ring(b, r1), toB = d[0] * V[0] + d[1] * V[1] + d[2] * V[2] > 0;
  return { sil: poly(hull(A.concat(B))), end: poly(toB ? B : A), A, B };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-RW, -RW, 0], [RW, RW, 0], [RW, -RW, 0], [-RW, RW, 0], [-PX - 5, 0, BEAM + 6], [PX + 5, 0, BEAM + 6], [0, SY + 3, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the well: a round stone rim, its open shaft, two courses of stone
  put(solid(g), prism(P, front, circ(RW, 56), circ(RW - 2, 56), 0, HW));
  mk("path", { class: "nf lo", d: poly(circ(RW - 5, 56).map((q) => P(q.u, q.v, HW))) }, g);
  // the far post, the pulley on its fork, the rope's long run to the stake
  const post = (x) => { const [r, i] = rings(x - 3, -3, x + 3, 3, 1.4, 0.6); put(solid(g), prism(P, front, r, i, 0, BEAM)); };
  post(-PX);
  mk("path", { class: "nf lo", d: seg(P(0, 5, BEAM), P(0, 8, PCZ)) + seg(P(0, 11, BEAM), P(0, 8, PCZ)) }, g);
  const wheel = tube(P, [-1.8, 8, PCZ], [1.8, 8, PCZ], PR, PR, 32);
  mk("path", { class: "sil", d: wheel.sil }, g);
  const hub = tube(P, [1.8, 8, PCZ], [2.4, 8, PCZ], 1.6, 1.6, 12);
  mk("path", { class: "nf lo", d: poly(tube(P, [1.8, 8, PCZ], [1.9, 8, PCZ], PR - 2, PR - 2, 32).B) + hub.end }, g);
  put(solid(g), prism(P, front, ...rings(-2, SY - 2, 2, SY + 2, 1, 0.5), 0, 7));
  mk("path", { class: "nf", d: seg(P(0, 16, PCZ), P(0, SY, 6)) }, g);

  // the bag: a tapering leather bucket, iron mouth ring, bale, trunk spout
  const bg = mk("g", {}, g);
  const rope = mk("path", { class: "nf" }, bg), spout = mk("path", { class: "sil" }, bg);
  const body = mk("path", { class: "sil hi" }, bg), mouth = mk("path", { class: "nf lo" }, bg), bale = mk("path", { class: "nf lo" }, bg);
  post(PX);
  const [br, bi] = rings(-PX - 5, -3.5, PX + 5, 3.5, 1.6, 0.6);
  put(solid(g), prism(P, front, br, bi, BEAM, BEAM + 6));

  const z = spring(ZREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const zb = Math.round(z.x * 100) / 100;
    if (zb === last) return;
    last = zb;
    const t = tube(P, [0, 0, zb], [0, 0, zb + 14], 4.5, 7.5, 32);
    body.setAttribute("d", t.sil);
    mouth.setAttribute("d", t.end);
    spout.setAttribute("d", tube(P, [0, 2, zb + 2], [0, 9, zb - 5], 2.4, 1.6, 16).sil);
    bale.setAttribute("d", seg(P(-7.5, 0, zb + 14), P(0, 0, zb + 21)) + seg(P(7.5, 0, zb + 14), P(0, 0, zb + 21)));
    rope.setAttribute("d", seg(P(0, 0, zb + 21), P(0, 0, PCZ)));
  }
  const B = register(stage, (dt) => { const m = stepS(z, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let target = ZREST;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(x - y) < 90 && x + y < 120 && x + y > -170) target = ZMIN + clamp((40 - (x + y)) / 150, 0, 1) * (ZMAX - ZMIN);
      else p = null;
    }
    z.t = target;
    read.textContent = p ? ((target - ZMIN) * 0.3).toFixed(1) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { z.k = 100 * v; z.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "mohte",
  means: "A bullock well lift: the leather bag rises out of the well on the pulley as the pointer climbs over the frame.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[215, 250], [215, 180], [215, 120], null],
  mount,
});
