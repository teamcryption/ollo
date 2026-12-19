/**
 * Jackleg drill: a rock drill riding on its air leg, a round body with the
 * backhead handle, a long steel with its bit, and the leg's two tubes braced
 * on the ground. The pointer is where the hole should go: the air leg extends
 * and the drill tilts up or down toward it, on a spring. At rest it sits a
 * little nose-up, the steel bright. The slider is how stiffly it follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle); the hit is
 * the pointer's height against the resting steel's screen point, which never moves.
 */
const {
  Cam, clamp, fit, hull, poly, proj, rad, spring, stepS,
  disposer, mk, pointer, register, solid,
} = HL;

const LO = -6, HI = 24, REST = 7, F = [-36, 4, 0], V = [0.612, 0.612, 0.5];

/** The drill's parts at tilt t (degrees): each a rod [a, b, r]. */
function geom(t) {
  const c = Math.cos(rad(t)), s = Math.sin(rad(t)), H = [-16, 0, 30 + t * 0.9];
  const at = (k, n = 0) => [H[0] + c * k - s * n, 0, H[2] + s * k + c * n];
  const A = at(3, -3.5); A[1] = F[1];
  const leg = (f) => F.map((v, j) => v + (A[j] - v) * f);
  return {
    handle: [at(-13, 0), at(-15, 11), 1.6],
    body: [at(-13), at(20), 6],
    chuck: [at(20), at(25), 4],
    steel: [at(25), at(66), 1.3],
    bit: [at(66), at(71), 2.6],
    inner: [leg(0.45), A, 2.2],
    outer: [F, leg(0.58), 3.4],
  };
}
const ORDER = ["handle", "body", "chuck", "steel", "bit", "inner", "outer"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.4);
  const ext = [];
  for (const t of [LO, HI]) for (const k of ORDER) { const [a, b, r] = geom(t)[k]; ext.push([a[0], a[1] - r, a[2] + r], [b[0], b[1] + r, b[2] - r]); }
  fit(C, ext, 200, 164);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const parts = {};
  for (const k of ORDER) { parts[k] = solid(g); parts[k].cr.setAttribute("class", "nf lo"); }
  parts.steel.sil.classList.add("hi");
  parts.bit.sil.classList.add("hi");

  // a rod: two circles across its axis, hulled; the end that faces us as its crease
  function ring(c, d, r) {
    const z = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    let u = [d[1] * z[2] - d[2] * z[1], d[2] * z[0] - d[0] * z[2], d[0] * z[1] - d[1] * z[0]];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    return Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(a) * u[j] + Math.sin(a) * v[j])));
    });
  }
  function rod(s, [a, b, r]) {
    const d0 = b.map((x, j) => x - a[j]), n = Math.hypot(...d0), d = d0.map((x) => x / n);
    s.sil.setAttribute("d", poly(hull(ring(a, d, r).concat(ring(b, d, r)))));
    const face = d[0] * V[0] + d[1] * V[1] + d[2] * V[2] > 0 ? b : a;
    s.cr.setAttribute("d", r > 2 ? poly(ring(face, d, r - 0.9)) : "");
  }

  const tilt = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = Math.round(tilt.x * 20) / 20;
    if (t === last) return;
    last = t;
    const gm = geom(t);
    for (const k of ORDER) rod(parts[k], gm[k]);
  }
  const B = register(stage, (dt) => { const m = stepS(tilt, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's height against the resting steel's middle, a fixed screen point
  const mid = P(...geom(REST).steel[0].map((x, j) => (x + geom(REST).steel[1][j]) / 2));
  function aim(t) {
    tilt.t = t ?? REST;
    read.textContent = t == null ? "rest" : `${Math.round(t)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (sx < 40 || sx > 380) return aim(null);
      aim(clamp(REST + (mid[1] - sy) * 0.22, LO, HI));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return {
    set: (v) => { tilt.k = 100 * v; tilt.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "jacklegdrill",
  means: "A jackleg rock drill on its air leg: the leg extends and the drill tilts its long steel up or down toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 120], [253, 168], [262, 222], null],
  mount,
});
