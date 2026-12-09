/**
 * Lapidary saw: a long oil tank with a round blade standing up out of its
 * lid on an arbor, and a vise on a carriage that slides along the lid, fed by
 * a screw from a knob at the far end. The pointer's place across the frame is
 * how far the vise is fed: the carriage slides and the bright stone in its
 * jaws runs into the blade. At rest the stone waits a little short of it.
 * The slider is how quickly the vise follows.
 *
 * The pattern: a continuous input on a spring; the hit is the pointer's screen
 * x, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = 0.2, BX = 12, BZ = 30, BR = 24, TOP = 22;

function tubeRings(A, B, R, n = 40) {
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const ref = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * ref[2] - e[2] * ref[1], e[2] * ref[0] - e[0] * ref[2], e[0] * ref[1] - e[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [0, 1, 2].map((j) => c[j] + R * (Math.cos(t) * u[j] + Math.sin(t) * v[j])); });
  return [ring(A), ring(B)];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-56, -22, 0], [40, 22, 0], [40, -22, 0], [-56, 22, 0], [BX, 0, BZ + BR], [-56, 0, 34], [40, 22, TOP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const tube = (s, A, B, R, cr, zmin = -1e9) => {
    const [ra, rb] = tubeRings(A, B, R).map((rg) => rg.filter((q) => q[2] >= zmin));
    const pa = ra.map((q) => P(...q)), pb = rb.map((q) => P(...q));
    const near = A[0] + A[1] + 2 * A[2] > B[0] + B[1] + 2 * B[2] ? pa : pb;
    put(s, { sil: poly(hull(pa.concat(pb))), crease: cr ? poly(near) : "" });
  };

  box(solid(g), -44, -22, 40, 22, 0, TOP, 5, 1.8);
  tube(solid(g), [-56, 0, 30], [-50, 0, 30], 4.5, true);
  box(solid(g), -50, -6, -44, 6, TOP, 36, 1.5, 0.8);
  const screw = solid(g), carriage = solid(g), farJaw = solid(g);
  const blade = solid(g);
  tube(blade, [BX, -0.8, BZ], [BX, 0.8, BZ], BR, true, TOP + 0.5);
  const stone = solid(g), nearJaw = solid(g);
  stone.sil.classList.add("hi");
  tube(solid(g), [BX, 0.8, BZ], [BX, 3, BZ], 4, true);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = sp.x;
    if (t === last) return;
    last = t;
    const f = lerp(-28, -10, t);
    tube(screw, [-44, 0, 27], [f - 22, 0, 27], 1.6, false);
    box(carriage, f - 22, -12, f - 2, 12, TOP, TOP + 4, 2, 0.8);
    box(farJaw, f - 18, -11, f - 6, -7, TOP + 4, TOP + 13, 1, 0.5);
    box(stone, f - 16, -6.5, f, 6.5, TOP + 4, TOP + 15, 4, 1.2);
    box(nearJaw, f - 18, 7, f - 6, 11, TOP + 4, TOP + 13, 1, 0.5);
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    sp.t = p ? clamp((p[0] - 90) / 220, 0, 1) : REST;
    read.textContent = p ? Math.round(1800 - 500 * sp.t) + " rpm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * clamp(v, 0.3, 3); sp.c = 18 * Math.sqrt(clamp(v, 0.3, 3)); }, destroy: bag.dispose };
}

hairline({
  name: "lapidarysaw",
  means: "A lapidary saw: the vise slides along the tank lid and feeds its bright stone into the spinning blade as far as the pointer says.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[119, 89], [183, 107], [244, 206], null],
  mount,
});
