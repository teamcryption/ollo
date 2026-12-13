/**
 * Piano action: one key on its balance rail over the key bed, a jack at its
 * back end, and a felt hammer on a shank pivoting from a bracket under its
 * string. The pointer plays the key: the nearer it is to the key's front, the
 * deeper the key dips, and the hammer flies up toward the string, on a
 * spring. The read-out gives the dip. At rest the key is touched lightly.
 * The slider is the key's full dip.
 *
 * The pattern: a continuous field along one part; the hit is on the plane of
 * the key's resting top, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XB = -10, KX0 = -70, KX1 = 50, KZ = 7, PIV = [-80, 0, 46], SH = 52, B0 = 6, BK = 3, SZ = 96, REST = 1.6;
const V = [0.612, 0.612, 0.5];

function tube(P, a, b, r0, r1 = r0, n = 24) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const ref = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * ref[2] - e[2] * ref[1], e[2] * ref[0] - e[0] * ref[2], e[0] * ref[1] - e[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const toward = e[0] * V[0] + e[1] * V[1] + e[2] * V[2] > 0;
  return { sil: poly(hull(ring(a, r0).concat(ring(b, r1)))), crease: poly(toward ? ring(b, r1 * 0.78) : ring(a, r0 * 0.78)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let DMAX = value, over = null;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-92, -16, -9], [62, 16, -9], [-92, 16, -9], [62, -16, -9], [-104, 0, SZ + 2], [6, 0, SZ + 2], [-46, 0, SZ]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // the key bed, the bracket, the balance rail with its pin, the string above
  block(-92, -16, 62, 16, 4, 1.4, -9, -4);
  block(-88, -5, -80, 5, 2, 0.8, -4, PIV[2] + 3);
  block(XB - 4, -12, XB + 4, 12, 1.6, 0.6, -4, 0);
  put(solid(g), tube(P, [-104, 0, SZ], [6, 0, SZ], 1.3));

  // parts that move: the key and its cap, the jack, the shank, the felt head
  const key = solid(g), cap = solid(g), jack = solid(g), shank = solid(g), head = solid(g);
  head.sil.classList.add("hi");
  const [ko, ki] = rings(KX0, -5, KX1, 5, 2, 0.8), [co, ci] = rings(18, -5.6, KX1 + 0.6, 5.6, 2, 0.8);
  const dip = spring(REST);
  let drawn = NaN;

  /** A key-shaped solid tipped round the balance rail by slope s. */
  function tipped(el, o, i, z0, z1, s) {
    const at = (ring, z) => ring.map((q) => P(q.u, q.v, z + s * (q.u - XB)));
    put(el, { sil: poly(hull(at(o, z0).concat(at(o, z1)))), crease: open(at(run(i, front), z1)) });
  }
  function draw() {
    const d = clamp(dip.x, 0, DMAX);
    if (d === drawn) return;
    drawn = d;
    const s = -d / (KX1 - XB), b = ((B0 + BK * d) * Math.PI) / 180, dir = [Math.cos(b), 0, Math.sin(b)], up = [-Math.sin(b), 0, Math.cos(b)];
    tipped(key, ko, ki, 0, KZ, s);
    tipped(cap, co, ci, KZ, KZ + 3, s);
    const along = (r, h = 0) => [PIV[0] + r * dir[0] + h * up[0], 0, PIV[2] + r * dir[2] + h * up[2]];
    put(jack, tube(P, [-62, 0, KZ + s * (-62 - XB)], along(16, -2), 1.8));
    put(shank, tube(P, PIV, along(SH), 1.6));
    put(head, tube(P, along(SH, -4), along(SH, 13), 5.2, 3.8));
  }
  const B = register(stage, (dt) => { const m = stepS(dip, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    dip.t = over ? DMAX * clamp((over[0] - XB) / (KX1 - XB), 0, 1) : REST;
    read.textContent = over ? (dip.t * 1.25).toFixed(1) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], KZ); over = x > -100 && x < KX1 + 24 && Math.abs(y) < 40 ? [x, y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { DMAX = v; drawn = NaN; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "pianoaction",
  means: "One piano key and its action: the key dips under the pointer and the felt hammer flies up toward the string.",
  rules: [1, 3, 5, 8],
  range: [5, 8, 10],
  tour: [[145, 191], [220, 225], [267, 248], null],
  mount,
});
