/**
 * Camera housing: a bellows camera on its bed, a tall back housing, pleated
 * bellows, a front standard carrying the lens, and a knurled focus knob on the
 * side of the bed. The pointer is what to focus on: the front standard racks
 * along the bed toward it on a spring, the bellows stretch, and the knob turns.
 * At rest the lens sits mid-bed and the focus knob is bright. The slider is
 * how quickly it follows.
 *
 * The pattern: a continuous aim (a spring on one position); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.3, A = (-20 * Math.PI) / 180, MIN = 4, MAX = 40, REST = 16, KS = 40;
const E = [Math.cos(A), Math.sin(A), 0], N = [-Math.sin(A), Math.cos(A), 0];
const L = (s, w, z) => [s * E[0] + w * N[0], s * E[1] + w * N[1], z];
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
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
  fit(C, [L(-46, -18, 0), L(-46, 18, 36), L(-46, -18, 36), L(MAX + 20, 14, 0), L(MAX + 20, -14, 30), L(KS, 16, 0)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const R = (x0, y0, x1, y1, r, b) => rings(x0, y0, x1, y1, r, b).map((ring) => turn(ring, A, 0, 0));

  const bed = R(-46, -11, 56, 11, 3, 1.4);
  put(solid(g), prism(P, front, bed[0], bed[1], 0, 3));
  const back = R(-46, -17, -24, 17, 4, 1.6);
  put(solid(g), prism(P, front, back[0], back[1], 3, 36));
  const bellows = mk("path", { class: "sil" }, g), pleats = mk("path", { class: "nf lo" }, g);
  const std = solid(g), lens = mk("path", { class: "sil" }, g), glass = mk("path", { class: "nf lo" }, g);
  const knob = mk("path", { class: "sil" }, g), knurl = mk("path", { class: "nf lo" }, g);

  const frame = (s, hw, z0, z1) => [L(s, -hw, z0), L(s, hw, z0), L(s, hw, z1), L(s, -hw, z1)].map((q) => P(...q));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const p = sp.x;
    if (Math.abs(p - drawn) < 1e-3) return;
    drawn = p;
    const f = p - 2.2;
    bellows.setAttribute("d", poly(hull(frame(-24, 14, 5, 33).concat(frame(f, 11, 7, 29)))));
    let pl = "";
    for (let k = 1; k < 6; k++) {
      const t = k / 6, s = -24 + (f + 24) * t, hw = 14 - 3 * t + (k % 2 ? 0.8 : -0.4), z0 = 5 + 2 * t, z1 = 33 - 4 * t;
      pl += open([P(...L(s, -hw, z1)), P(...L(s, hw, z1)), P(...L(s, hw, z0))]);
    }
    pleats.setAttribute("d", pl);
    const sr = R(p - 2, -14, p + 2, 14, 1.6, 0.7);
    put(std, prism(P, front, sr[0], sr[1], 3, 31));
    const lt = tube(P, L(p + 2, 0, 18), E, 7.5, 6.4, 13, 32);
    lens.setAttribute("d", lt.sil);
    const gl = tube(P, L(p + 15, 0, 18), E, 4.4, 4.4, 0.01, 32);
    glass.setAttribute("d", poly(lt.b) + poly(gl.a));
    const kc = L(KS, 11, 5.5), kt = tube(P, kc, N, 4.8, 4.8, 4, 28);
    knob.setAttribute("d", kt.sil);
    let kn = "";
    for (let i = 0; i < 6; i++) {
      const t = p * 0.25 + (i / 6) * Math.PI * 2, c = L(KS, 15, 5.5);
      const at = (r) => P(c[0] + r * Math.cos(t) * E[0], c[1] + r * Math.cos(t) * E[1], c[2] + r * Math.sin(t));
      kn += seg(at(1.4), at(3.8));
    }
    knurl.setAttribute("d", kn);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over;
    lens.classList.toggle("hi", over !== null);
    knob.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : `${(60 / (over + 2)).toFixed(1)} m`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), s = x * E[0] + y * E[1], w = x * N[0] + y * N[1];
      if (Math.abs(w) > 60 || s < -70 || s > MAX + 50) { over = null; retarget(); return; }
      over = clamp(s, MIN, MAX);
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
  name: "camerahousing",
  means: "A bellows camera: the lens racks along the bed toward the pointer, the bellows stretch and the focus knob turns.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[280, 200], [200, 190], [250, 230], null],
  mount,
});
