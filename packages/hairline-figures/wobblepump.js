/**
 * Wobble pump: a hand fuel pump on a base plate, a round body with inlet and
 * outlet pipes, a pivot boss on top carrying a long lever with a ball grip,
 * and a round pressure gauge on the outlet. The pointer is which way to rock:
 * the lever leans toward it on a spring and the gauge needle climbs with the
 * stroke. At rest the lever leans a little, and the gauge rim is bright. The
 * slider is how quickly it follows.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is measured
 * from the pivot's fixed screen point, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.3, A = (-38 * Math.PI) / 180, PZ = 30, LEN = 44, MAX = 34, REST = -12;
const E = [Math.cos(A), Math.sin(A), 0], N = [-Math.sin(A), Math.cos(A), 0];
const L = (s, w, z) => [s * E[0] + w * N[0], s * E[1] + w * N[1], z];
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
function tube(P, c, d, r0, r1, len, n = 24) {
  let u = [d[1], -d[0], 0], un = Math.hypot(...u);
  if (un < 1e-6) { u = [1, 0, 0]; un = 1; }
  u = u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const ring = (off, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const a = ring(0, r0), b = ring(len, r1);
  return { sil: poly(hull(a.concat(b))), a, b };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  const ext = [L(-34, -22, 0), L(-34, 22, 0), L(34, -22, 0), L(34, 22, 0)];
  for (const a of [-MAX, MAX]) { const r = (a * Math.PI) / 180; ext.push(L((LEN + 5) * Math.sin(r), 0, PZ + (LEN + 5) * Math.cos(r) + 5)); }
  fit(C, ext, 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(-34, -22, 34, 22, 6, 2);
  put(solid(g), prism(P, front, turn(br, A, 0, 0), turn(bi, A, 0, 0), 0, 3));
  const inl = tube(P, L(-30, 0, 11), E, 2.8, 2.8, 18, 20);
  put(solid(g), { sil: inl.sil, crease: poly(inl.a) });
  put(solid(g), prism(P, front, circ(14, 48), circ(12.6, 48), 3, 25));
  put(solid(g), prism(P, front, circ(9, 40), circ(7.8, 40), 25, 27));
  const out = tube(P, L(12, 0, 11), E, 2.8, 2.8, 16, 20);
  put(solid(g), { sil: out.sil, crease: "" });
  const [gx, gy] = L(28, 0, 0);
  put(solid(g), prism(P, front, disc(gx, gy, 2.4, 16), null, 8, 17));
  const gauge = solid(g);
  put(gauge, prism(P, front, disc(gx, gy, 8, 40), disc(gx, gy, 6.8, 40), 17, 20));
  const needle = mk("path", { class: "nf sil" }, g);
  const boss = tube(P, L(0, -6, PZ), N, 4.2, 4.2, 12, 24);
  put(solid(g), { sil: boss.sil, crease: poly(boss.b) });
  const post = tube(P, L(0, 0, 27), [0, 0, 1], 2.4, 2.4, 3, 16);
  mk("path", { class: "sil", d: post.sil }, g);
  const lever = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const d = sp.x;
    if (Math.abs(d - drawn) < 1e-3) return;
    drawn = d;
    const r = (d * Math.PI) / 180, dir = [E[0] * Math.sin(r), E[1] * Math.sin(r), Math.cos(r)];
    const base = L(0, 0, PZ).map((x, j) => x - dir[j] * 6);
    lever.setAttribute("d", tube(P, base, dir, 2.4, 1.8, LEN + 6, 16).sil);
    const tip = L(0, 0, PZ).map((x, j) => x + dir[j] * (LEN + 4)), ct = P(...tip);
    knob.setAttribute("d", poly(circ(5 * S, 28).map((q) => [ct[0] + q.u, ct[1] + q.v])));
    const psi = 3 + (12 * Math.abs(d)) / MAX, na = A + Math.PI * (-0.75 + (1.5 * psi) / 18);
    needle.setAttribute("d", seg(P(gx, gy, 20), P(gx + 5.4 * Math.cos(na), gy + 5.4 * Math.sin(na), 20)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const H = P(...L(0, 0, PZ));
  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over;
    lever.classList.toggle("hi", over !== null);
    knob.classList.toggle("hi", over !== null);
    gauge.sil.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : `${Math.round(3 + (12 * Math.abs(over)) / MAX)} psi`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      if (Math.abs(p[0] - H[0]) > 160 || p[1] < H[1] - 150 || p[1] > H[1] + 110) { over = null; retarget(); return; }
      over = clamp(((p[0] - H[0]) / 90) * MAX, -MAX, MAX);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "wobblepump",
  means: "A hand wobble pump: the lever rocks toward the pointer and the gauge needle climbs as fuel pressure rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[290, 90], [110, 110], [250, 150], null],
  mount,
});
