/**
 * Flash powder lamp: a long powder trough on a hinge at the top of a turned
 * grip, a collar under it. The pointer is how much flash: raised over the
 * lamp, the trough tilts up to face it and the puff of smoke swells and
 * rises toward it, on a spring. At rest the trough lies nearly flat, its rim
 * bright, a small puff over it. The slider is how quickly it follows.
 *
 * The pattern: a continuous amount (spotlights' spring); the hit is a fixed
 * screen band over the lamp's rest pose.
 */
const {
  Cam, clamp, fit, hull, lerp, poly, proj, rad, rrect, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const HZ = 56, S = 2.9, REST = 0.2;
const PUFF = [[6, 0, 14, 6], [-5, 0, 12, 7], [12, 0, 0, 6], [-12, 0, 0, 6], [0, 0, 2, 8]];

function lathe(P, c, d, prof, n = 28) {
  const a = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
  const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return prof.map(([o, r]) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * o + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  }));
}
const outline = (rs) => poly(hull(rs.flat()));
const disc = (c, r, n = 24) => poly(Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * Math.PI * 2), c[1] + r * Math.sin((i / n) * Math.PI * 2)]));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-36, 0, 0], [36, 0, 0], [0, -12, HZ + 70], [0, 14, HZ + 70], [-34, 8, HZ], [34, -8, HZ]], 200, 168);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const up = [0, 0, 1];
  mk("path", { d: outline(lathe(P, [0, 0, 0], up, [[0, 3.4], [38, 4.4]])), class: "sil" }, g);
  const col = lathe(P, [0, 0, 0], up, [[38, 5.6], [44, 5.6]]);
  mk("path", { d: outline(col), class: "sil" }, g);
  mk("path", { d: poly(col[1]), class: "nf lo" }, g);
  mk("path", { d: outline(lathe(P, [0, 0, 0], up, [[44, 2], [HZ, 2]], 16)), class: "sil" }, g);
  const trough = mk("path", { class: "sil" }, g), rim = mk("path", { class: "nf lo" }, g);
  const puffs = PUFF.map(() => mk("path", { class: "sil" }, g));
  const outer = rrect(-32, -6, 32, 6, 3, 4), inner = rrect(-30.5, -4.5, 30.5, 4.5, 1.8, 4);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, act = false;

  function draw() {
    const v = sp.x;
    if (Math.abs(v - last) < 0.002) return;
    last = v;
    const a = rad(lerp(8, 55, v)), s = Math.sin(a), c = Math.cos(a);
    const at = (q, w) => P(q.u, q.v * c + w * s, HZ - q.v * s + w * c);
    trough.setAttribute("d", poly(hull(outer.map((q) => at(q, 0)).concat(outer.map((q) => at(q, 7))))));
    rim.setAttribute("d", poly(inner.map((q) => at(q, 7))));
    const T = [0, 7 * s, HZ + 7 * c], h = 0.35 + v, k = 0.45 + 0.75 * v;
    PUFF.forEach(([x, y, z, r], i) => {
      puffs[i].setAttribute("d", disc(P(T[0] + x * k, T[1] + y + 10 * v, T[2] + 5 + 8 * k + z * h), r * k * S));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const ts = P(0, 0, HZ + 4);

  function retarget(v) {
    act = v != null;
    sp.t = act ? v : REST;
    trough.classList.toggle("hi", !act);
    puffs.forEach((p) => p.classList.toggle("hi", act));
    read.textContent = act ? Math.round(v * 100) + "%" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const inBand = Math.abs(sx - ts[0]) < 50 * S && sy < ts[1] + 25 * S;
      retarget(inBand ? clamp((ts[1] + 10 * S - sy) / (55 * S), 0, 1) : null);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "flashlamp",
  means: "A flash powder lamp: raise the pointer over it and the trough tilts up while the puff of flash swells and rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 170], [205, 110], [200, 63], null],
  mount,
});
