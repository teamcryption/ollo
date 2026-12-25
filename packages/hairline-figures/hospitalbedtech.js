/**
 * Smart hospital bed: an electric profiling bed on four casters, a lift
 * chassis under a deck frame, a headboard, a footboard, a side rail and a
 * four-part mattress: back, seat, thigh and calf, with a pillow on the back.
 * The pointer's place along the bed sets the profile: toward the head the
 * back section lifts, toward the foot the knee break rises, and the other
 * section follows a little. At rest the back sits raised, bright, the knee
 * gently bent. The slider is the most the back may lift.
 *
 * The pattern: a continuous lift on springs (terrain); the hit is on the
 * deck plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 86, Wd = 34, DZ = 19, T = 5, HB = 32, SE = 14, TH = 19, CA = 21;
const REST_A = 28, REST_K = 10;
const V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-4, -2, 0], [L + 4, Wd + 2, 0], [L + 4, -2, 0], [-4, Wd + 2, 0], [-4, 0, DZ + HB + T + 4], [-4, Wd, DZ + HB + T + 4]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  /** A plate in any plane: s along U from O, w along y, thickness along N. */
  function plate(el, O, U, N, s0, s1, w0, w1, t0, t1) {
    const at = (s, w, t) => P(O[0] + U[0] * s + N[0] * t, w, O[2] + U[2] * s + N[2] * t);
    const ring = rrect(s0, w0, s1, w1, 2.4, 4), inner = rrect(s0 + 1, w0 + 1, s1 - 1, w1 - 1, 1.4, 4);
    el.sil.setAttribute("d", poly(hull(ring.map((q) => at(q.u, q.v, t0)).concat(ring.map((q) => at(q.u, q.v, t1))))));
    const keep = (q) => U[0] * q.nu * V[0] + q.nv * V[1] + U[2] * q.nu * V[2] > 0;
    el.cr.setAttribute("d", open(run(inner, keep).map((q) => at(q.u, q.v, t1))));
  }

  for (const [cx, cy] of [[8, 5], [L - 8, 5], [8, Wd - 5], [L - 8, Wd - 5]]) {
    const ring = circ(2.8, 16).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
    put(solid(g), prism(P, front, ring, circ(2, 16).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy })), 0, 5.6));
  }
  box(4, 1.5, L - 4, Wd - 1.5, 5.6, 10, 2.4, 0.8);
  box(L / 2 - 8, 12, L / 2 + 8, Wd - 12, 10, DZ - 3, 2, 0.8);
  box(0, 0, L, Wd, DZ - 3, DZ, 2.4, 1);
  const head = box(-4, -1, -1, Wd + 1, DZ - 6, DZ + HB + T + 4, 1.5, 0.6);
  mk("path", { class: "nf lo", d: poly(rrect(4, DZ + 6, Wd - 4, DZ + HB, 3, 4).map((q) => P(-1, q.u, q.v))) }, head.g);

  const back = solid(g), pillow = solid(g), seat = solid(g), thigh = solid(g), calf = solid(g);
  const foot = box(L + 1, -1, L + 4, Wd + 1, DZ - 6, DZ + 16, 1.5, 0.6);
  mk("path", { class: "nf lo", d: poly(rrect(5, DZ + 1, Wd - 5, DZ + 12, 2.4, 4).map((q) => P(L + 4, q.u, q.v))) }, foot.g);
  const rail = solid(g);
  plate(seat, [HB, 0, DZ], [1, 0, 0], [0, 0, 1], 0, SE, 1, Wd - 1, 0, T);

  const A = spring(REST_A), K = spring(REST_K);
  let lastA = NaN, lastK = NaN;
  function draw(a, k) {
    const ra = (a * Math.PI) / 180, rk = (k * Math.PI) / 180;
    const Ub = [-Math.cos(ra), 0, Math.sin(ra)], Nb = [-Math.sin(ra), 0, Math.cos(ra)];
    plate(back, [HB, 0, DZ], Ub, Nb, 0, HB, 1, Wd - 1, 0, T);
    plate(pillow, [HB, 0, DZ], Ub, Nb, HB - 13, HB - 2, 5, Wd - 5, T, T + 4.5);
    const kx = HB + SE, Ut = [Math.cos(rk), 0, Math.sin(rk)], Nt = [-Math.sin(rk), 0, Math.cos(rk)];
    plate(thigh, [kx, 0, DZ], Ut, Nt, 0, TH, 1, Wd - 1, 0, T);
    const knee = [kx + TH * Ut[0], 0, DZ + TH * Ut[2]], sc = -(TH * Math.sin(rk)) / CA, cc = Math.sqrt(1 - sc * sc);
    plate(calf, knee, [cc, 0, sc], [-sc, 0, cc], 0, Math.min(CA, L - knee[0] - 0.5), 1, Wd - 1, 0, T);
    // the side rail rides the deck frame on the near side
    plate(rail, [HB - 4, Wd + 0.5, DZ + 2], [1, 0, 0], [0, 0, 1], 0, 30, Wd + 0.5, Wd + 2, 0, 10);
  }

  let mode = 0;
  const B = register(stage, (dt) => {
    const m = stepS(A, dt) | stepS(K, dt);
    if (A.x !== lastA || K.x !== lastK) { draw(A.x, K.x); lastA = A.x; lastK = K.x; }
    return m;
  });
  bag.add(B.unregister);

  function set(m) {
    mode = m;
    back.sil.classList.toggle("hi", m !== 2);
    thigh.sil.classList.toggle("hi", m === 2);
    calf.sil.classList.toggle("hi", m === 2);
    read.textContent = m === 0 ? "rest" : Math.round(m === 1 ? A.t : K.t) + "°";
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, DZ);
    if (x < -6 || x > L + 6 || y < -8 || y > Wd + 8) return leave();
    const f = clamp(x / L, 0, 1);
    if (f < 0.5) { A.t = Math.round(lerp(maxA, 14, f / 0.5)); K.t = 6; set(1); }
    else { K.t = Math.round(lerp(10, 26, (f - 0.5) / 0.5)); A.t = 12; set(2); }
    B.wake();
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  function leave() { A.t = REST_A; K.t = REST_K; set(0); B.wake(); }
  draw(REST_A, REST_K);
  set(0);
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; }, destroy: bag.dispose };
}

hairline({
  name: "hospitalbedtech",
  means: "An electric hospital bed: toward the head the back section lifts, toward the foot the knee break rises.",
  rules: [1, 3, 5, 9],
  range: [30, 55, 70],
  tour: [[155, 145], [209, 167], [270, 203], null],
  mount,
});
