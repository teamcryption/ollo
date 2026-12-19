/**
 * Sack holder: a foot plate on two back wheels, an upright post with a hinge
 * block, and a hoop with sack clips round it, hinged to the post. The pointer
 * is the sack coming: the nearer it is, the further the hoop flips down open
 * to level, on a spring. At rest the hoop is folded up near the post, bright.
 *
 * The pattern: one continuous hinge angle on a spring; the hit is the ground.
 */
const {
  Cam, fit, hull, poly, prism, proj, rings, unproj, clamp, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid, facing,
} = HL;

const HX = -18, HZ = 62, HR = 24, REST = 72;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-34, -30, 0], [34, 30, 0], [-34, 30, 0], [34, -30, 0], [-18, 0, 116], [34, 24, 62], [34, -24, 62]], 200, 166);
  const P = proj(C), front = facing(C);
  const disc = (c, d, r, n = 20) => {
    d = nrm(d); const u = nrm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(d, u);
    return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  };
  const tube = (a, b, r) => poly(hull(disc(a, sub(b, a), r).concat(disc(b, sub(b, a), r))));
  const g = mk("g", {}, svg);
  mk("path", { class: "sil", d: tube([-30, -26, 6], [-30, -20, 6], 6) }, g);
  const [fr, fi] = rings(-30, -24, 34, 24, 8, 2);
  put(solid(g), prism(P, front, fr, fi, 2, 6));
  const [pr, pi] = rings(-24, -4, -18, 4, 2, 0.8);
  put(solid(g), prism(P, front, pr, pi, 6, HZ - 3));
  const [kr, ki] = rings(-25, -7, -17, 7, 2.5, 1);
  put(solid(g), prism(P, front, kr, ki, HZ - 4, HZ + 4));
  mk("path", { class: "sil", d: tube([-30, 20, 6], [-30, 26, 6], 6) }, g);
  const hoop = mk("g", {}, g);
  const back = mk("path", { class: "nf sil" }, hoop), band = mk("path", { class: "nf sil hi" }, hoop), clips = mk("path", { class: "sil" }, hoop);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 0.01) return;
    drawn = sp.x;
    const a = rad(sp.x), L = (x, y, z) => [HX + x * Math.cos(a) - z * Math.sin(a), y, HZ + x * Math.sin(a) + z * Math.cos(a)];
    const ring = (r, z, n = 48) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...L(2 + HR + r * Math.cos(t), r * Math.sin(t), z)); });
    band.setAttribute("d", poly(hull(ring(HR, 0).concat(ring(HR, -2.5)))) + poly(ring(HR - 2.5, 0)));
    back.setAttribute("d", poly(ring(HR - 2.5, -2.5)));
    let d = "";
    for (const t of [rad(60), rad(180), rad(300)]) {
      const q = (r, z) => L(2 + HR + r * Math.cos(t), r * Math.sin(t), z);
      d += tube(q(HR + 1.5, 1), q(HR + 1.5, -6), 1.6);
    }
    d += tube(L(-1, -6, 0), L(-1, 6, 0), 2.6) + tube(L(-1, 0, 0), L(3, 0, 0), 2);
    clips.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  function flip(t, on) {
    sp.t = t;
    read.textContent = on ? `${Math.round(t)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x - 10, y);
      if (d > 130) return flip(REST);
      flip(Math.round(80 * clamp((d - 16) / 80, 0, 1)), true);
    },
    leave: () => flip(REST),
  }));
  bag.add(() => svg.replaceChildren());
  flip(REST);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "sackholder",
  means: "A sack holder on wheels: the clipped hoop flips down open from the post as the pointer brings the sack near.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[233, 267], [193, 211], [207, 315], null],
  mount,
});
