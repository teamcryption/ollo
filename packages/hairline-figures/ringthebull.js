/**
 * Ring the bull: a tall board with an arm out from its top, a ring hanging
 * from the arm on a string, and on the board a bull's head with horns and a
 * hook in its nose. The pointer, read left to right, is the swing: the ring
 * swings out and back toward the hook on a spring, and is bright while it
 * answers. At rest it hangs a little off true and the hook is bright. The
 * slider is how stiffly the string follows.
 *
 * The pattern: one continuous angle on a spring (spotlights); the hit reads
 * the pointer's screen x, which never moves with the drawing.
 */
const {
  Cam, clamp, fit, hull, lerp, poly, prism, proj, rad, rings, rrect, seg, spring, stepS, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 104, PY = 34, LS = 52, RR = 7, REST = 6, MIN = -16, MAX = 34;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function ring3(P, c, d, r, n = 24) {
  d = nrm(d);
  const u = nrm(Math.abs(d[2]) < 0.9 ? cross(d, [0, 0, 1]) : cross(d, [1, 0, 0])), v = cross(u, d);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, a = Math.cos(t) * r, b = Math.sin(t) * r;
    return P(c[0] + a * u[0] + b * v[0], c[1] + a * u[1] + b * v[1], c[2] + a * u[2] + b * v[2]);
  });
}
const tube = (P, a, b, r, n = 16) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return poly(hull(ring3(P, a, d, r, n).concat(ring3(P, b, d, r, n)))); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-16, -8, 0], [16, -8, 0], [0, PY + 4, 0], [0, -8, H + 6], [0, PY + 2, H + 3], [0, PY + (LS + RR) * Math.sin(rad(MIN)) * -1, H - LS - 2 * RR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-14, -8, 14, -4, 2, 1);
  put(solid(g), prism(P, front, br, bi, 0, H + 6));
  // the bull's head: a rounded plate on the board, two horns, the hook in its nose
  const HZ = H - 56;
  const slab = (u0, v0, u1, v1, r, y) => rrect(u0, v0, u1, v1, r, 4).map((q) => P(q.u, y, q.v));
  const head = mk("path", { d: poly(hull(slab(-9, HZ - 4, 9, HZ + 14, 6, -4).concat(slab(-9, HZ - 4, 9, HZ + 14, 6, -1)))), class: "sil" }, g);
  mk("path", { d: poly(slab(-7.5, HZ - 2.5, 7.5, HZ + 12.5, 4.5, -1)), class: "nf lo" }, g);
  for (const s of [-1, 1]) {
    mk("path", { d: tube(P, [s * 7, -2.5, HZ + 11], [s * 15, -2.5, HZ + 15], 2, 12), class: "sil" }, g);
    mk("path", { d: tube(P, [s * 15, -2.5, HZ + 15], [s * 17, -2.5, HZ + 22], 1.4, 12), class: "sil" }, g);
  }
  const hook = mk("path", { d: tube(P, [0, -1, HZ - 1], [0, 5, HZ - 1], 1.3, 12), class: "sil" }, g);
  mk("path", { d: tube(P, [0, 5, HZ - 1], [0, 5, HZ + 3], 1.1, 12), class: "sil" }, g);
  // the arm from the board's top, with a brace
  mk("path", { d: tube(P, [0, -4, H + 3], [0, PY + 2, H + 3], 2, 16), class: "sil" }, g);
  mk("path", { d: tube(P, [0, -4, H - 12], [0, 12, H + 2], 1.3, 12), class: "sil" }, g);
  const str = mk("path", { class: "nf" }, g), ring = mk("path", { class: "sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;
  function draw() {
    const a = Math.round(sp.x * 10) / 10;
    if (a === last) return;
    last = a;
    const s = Math.sin(rad(a)), c = Math.cos(rad(a));
    const end = [0, PY - LS * s, H + 1 - LS * c], ctr = [0, PY - (LS + RR) * s, H + 1 - (LS + RR) * c];
    str.setAttribute("d", seg(P(0, PY, H + 1), P(...end)));
    // the ring hangs in the plane of the swing: an outer and an inner loop, wound apart
    const n = [0, c, -s];
    const outer = ring3(P, ctr, n, RR, 28), inner = ring3(P, ctr, n, RR - 2, 28).reverse();
    ring.setAttribute("d", poly(outer) + " " + poly(inner));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const L = P(0, PY + 30, 0)[0] - 20, R = P(14, -8, 0)[0] + 20;
  function retarget() {
    sp.t = over == null ? REST : lerp(MIN, MAX, over);
    ring.classList.toggle("hi", over != null);
    hook.classList.toggle("hi", over == null);
    head.classList.toggle("hi", over == null);
    read.textContent = over == null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = p[0] < L - 30 || p[0] > R + 30 ? null : clamp((p[0] - L) / (R - L), 0, 1); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "ringthebull",
  means: "Ring the bull: the pointer swings the ring on its string out and back toward the hook in the bull's nose.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 200], [200, 200], [260, 200], null],
  mount,
});
