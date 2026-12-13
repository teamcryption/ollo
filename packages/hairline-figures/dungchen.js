/**
 * Dungchen: a Tibetan long horn lying with its bell on the ground, a cup
 * mouthpiece, three nested brass sections with collars, and a wide flared
 * bell. The pointer is how far the horn reaches: the sections slide out so the
 * bell meets it, the middle section travelling half as far. At rest the horn
 * is partly drawn out, its mouthpiece bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous reach (a spring on one length); the hit is on the
 * horn's axis plane, which never moves.
 */
const { Cam, clamp, fit, hull, poly, proj, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function ring(c, ax, r, n = 28) {
  const a = norm(ax), u = norm(cross(a, Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = cross(a, u);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, c1 = Math.cos(t) * r, s1 = Math.sin(t) * r; return [0, 1, 2].map((j) => c[j] + c1 * u[j] + s1 * v[j]); });
}

const AX = [1, 0, 0], Z = 13, X0 = -112, EMAX = 58, EREST = 24;
// [r0, r1, x0, x1, share of the reach]
const PARTS = [
  [3.8, 2.2, 0, 5, 0], [2.2, 2.2, 5, 82, 0],
  [3.1, 3.1, 44, 121, 0.5], [4.0, 4.0, 44, 48, 0.5], [4.0, 4.0, 117, 121, 0.5],
  [4.1, 4.1, 84, 128, 1], [5.0, 5.0, 84, 88, 1], [5.2, 5.2, 122, 128, 1],
  [4.6, 13, 128, 156, 1],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[X0 - 2, -14, 0], [X0 + 156 + EMAX, 14, 0], [X0 - 2, -14, 27], [X0 + 156 + EMAX, 14, 27]], 200, 166);
  const P = proj(C), pr = (pts) => pts.map((p) => P(p[0], p[1], p[2]));
  const g = mk("g", {}, svg);
  const parts = PARTS.map(([r0, r1, x0, x1, f]) => ({ r0, r1, x0, x1, f, s: solid(g) }));
  const mouth = parts[0], bell = parts[parts.length - 1];
  const throat = mk("path", { class: "nf lo" }, bell.s.g);
  const sp = spring(EREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const e = sp.x;
    if (Math.abs(e - last) < 0.01) return;
    last = e;
    for (const p of parts) {
      const a = X0 + p.x0 + e * p.f, b = X0 + p.x1 + e * p.f;
      const A = ring([a, 0, Z], AX, p.r0), B = ring([b, 0, Z], AX, p.r1);
      put(p.s, { sil: poly(hull(pr(A).concat(pr(B)))), crease: poly(pr(ring([b, 0, Z], AX, p.r1 - 0.9))) });
    }
    throat.setAttribute("d", poly(pr(ring([X0 + 146 + e, 0, Z], AX, 4.6))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over === null ? EREST : over;
    mouth.s.sil.classList.toggle("hi", over === null);
    bell.s.sil.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : ((156 + over) / 62).toFixed(1) + " m";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], Z);
      over = Math.abs(y) > 34 || x < X0 - 12 || x > X0 + 156 + EMAX + 24 ? null : clamp(x - (X0 + 150), 0, EMAX);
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
  name: "dungchen",
  means: "A Tibetan long horn: its brass sections telescope out so the bell reaches toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 140], [275, 184], [335, 214], null],
  mount,
});
