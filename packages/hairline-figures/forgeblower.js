/**
 * Forge blower: a round fan housing on a post with a crank on its face, a
 * blast pipe running from it to a firepot on its own stand, and the fire in
 * the pot. The pointer's place across the frame is how hard the crank is
 * turned: the crank swings round and the bright flames flare taller. At rest
 * the crank is a little way round and the fire is low but lit.
 * The slider is how quickly the blower answers.
 *
 * The pattern: a continuous input on a spring; the hit is the pointer's screen
 * x, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = 0.2, HX = 20, HY = -16, HZ = 40, HR = 18, CR = 14, PX = -20, PY = 20, PZ = 34;
const FL = [[-4, -2, 9, 3.2], [3, 2, 12, 3.6], [-1, 6, 7, 2.8]];

function tubeRings(A, B, R, n = 24) {
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const ref = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * ref[2] - e[2] * ref[1], e[2] * ref[0] - e[0] * ref[2], e[0] * ref[1] - e[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])); });
  return [ring(A, R), ring(B, R), ring(B, R - Math.min(1.4, R * 0.2))];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[HX - 6, HY - HR, HZ], [HX + 16, HY + CR, HZ + CR], [HX + 16, HY - CR, HZ - CR], [HX, HY, HZ + HR], [PX - 16, PY, 0], [PX, PY + 16, 0], [PX, PY - 16, 0], [PX, PY, PZ + 32], [HX, 24, 22], [HX + 10, HY, 0], [HX, HY - 10, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cyl = (x, y, r, z0, z1, cr = true) => put(solid(g), prism(P, front, circ(r, 40).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), cr ? circ(r - Math.min(1.4, r * 0.2), 40).map((q) => ({ ...q, u: q.u + x, v: q.v + y })) : null, z0, z1));
  const tube = (s, A, B, R, cr) => {
    const [ra, rb, ri] = tubeRings(A, B, R), pa = ra.map((q) => P(...q)), pb = rb.map((q) => P(...q));
    put(s, { sil: poly(hull(pa.concat(pb))), crease: cr ? poly(ri.map((q) => P(...q))) : "" });
  };

  cyl(PX, PY, 9, 0, 2);
  cyl(PX, PY, 3, 2, 24, false);
  cyl(PX, PY, 16, 24, PZ);
  const flames = FL.map(() => mk("path", { class: "sil hi" }, g));
  cyl(HX, HY, 10, 0, 2);
  cyl(HX, HY, 3, 2, HZ - HR + 1, false);
  tube(solid(g), [HX - 6, HY, HZ], [HX + 6, HY, HZ], HR, true);
  tube(solid(g), [HX - 2, 20, 26], [PX + 14, 20, 26], 3.5, true);
  tube(solid(g), [HX - 2, HY + 12, 26], [HX - 2, 23.5, 26], 3.5, true);
  tube(solid(g), [HX + 6, HY, HZ], [HX + 9, HY, HZ], 4.5, true);
  const arm = solid(g), grip = solid(g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = sp.x;
    if (t === last) return;
    last = t;
    const a = t * Math.PI * 2 + 0.6;
    const end = [HX + 9, HY + CR * Math.cos(a), HZ + CR * Math.sin(a)];
    tube(arm, [HX + 9, HY, HZ], end, 2, false);
    tube(grip, end, [HX + 17, end[1], end[2]], 2.4, true);
    FL.forEach(([dx, dy, h, r], i) => {
      const x = PX + dx, y = PY + dy, hh = h * (0.5 + 2 * t), lean = 1.5 * t * (i - 1);
      const base = circ(r, 16).map((q) => P(x + q.u, y + q.v, PZ));
      flames[i].setAttribute("d", poly(hull(base.concat([P(x + lean, y - lean, PZ + hh)]))));
    });
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    sp.t = p ? clamp((p[0] - 90) / 220, 0, 1) : REST;
    read.textContent = p ? Math.round(sp.t * 180) + " rpm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * clamp(v, 0.3, 3); sp.c = 18 * Math.sqrt(clamp(v, 0.3, 3)); }, destroy: bag.dispose };
}

hairline({
  name: "forgeblower",
  means: "A forge blower: the crank on the fan housing turns as hard as the pointer says, and the fire in the pot flares bright and tall.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[79, 222], [265, 141], [261, 101], null],
  mount,
});
