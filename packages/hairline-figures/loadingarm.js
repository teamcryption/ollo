/**
 * Marine loading arm: a riser pipe on a quay plinth, a swivel on its top, an
 * inboard arm rising from the swivel with its counterweight behind, and an
 * outboard arm hanging down to the coupler that meets a ship's manifold. The
 * pointer on the quay is where the ship lies: the whole arm swings out on
 * the swivel to face it. At rest the arm is parked along the quay, the
 * coupler bright. The slider is the outboard arm's reach.
 *
 * The pattern: one part turning to face the pointer (aim) on a spring; the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 62, IN = 44, EL = 42, CZ = 18, REST_A = 135;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  const ext = [[-14, -14, 0], [14, 14, 0], [14, -14, 0], [-14, 14, 0]];
  for (let a = -60; a <= 150; a += 15) { const h = IN * Math.cos(rad(EL)) + 30; ext.push([h * Math.cos(rad(a)), h * Math.sin(rad(a)), CZ - 8], [33 * Math.cos(rad(a)), 33 * Math.sin(rad(a)), TOP + IN * Math.sin(rad(EL)) + 5]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [o, i] = rings(-14, -14, 14, 14, 4, 1.4); put(solid(g), prism(P, front, o, i, 0, 6)); }
  const riser = mk("g", {}, g);
  put(solid(riser), prism(P, front, circ(4.6, 28), circ(3.4, 28), 6, TOP - 4));
  put(solid(riser), prism(P, front, circ(7.5, 32), circ(6.2, 32), TOP - 4, TOP));
  const arm = mk("g", {}, g), parts = [0, 1, 2, 3, 4].map(() => solid(arm));
  const sa = spring(REST_A), sr = spring(value);
  let last = "";

  /** A round bar from a to b, radius r0 to r1. */
  function tube(a, b, r0, r1 = r0) {
    const d = [0, 1, 2].map((j) => b[j] - a[j]), n = Math.hypot(...d), e = d.map((x) => x / n);
    let s = Math.abs(e[2]) > 0.95 ? [1, 0, 0] : [e[1], -e[0], 0]; const sn = Math.hypot(...s); s = s.map((x) => x / sn);
    const w = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]];
    const ring = (c, r) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * s[j] + Math.sin(t) * w[j]))); });
    const q = (c, r) => P(...[0, 1, 2].map((j) => c[j] + 0.6 * r * w[j]));
    return { sil: poly(hull(ring(a, r0).concat(ring(b, r1)))), crease: open([q(a, r0), q(b, r1)]) };
  }
  function draw() {
    const key = sa.x.toFixed(2) + sr.x.toFixed(2);
    if (key === last) return;
    last = key;
    const a = rad(sa.x), ca = Math.cos(a), sn = Math.sin(a), e = rad(EL), R = sr.x;
    const piv = [0, 0, TOP + 3], at = (h, z) => [h * ca, h * sn, z];
    const apex = at(IN * Math.cos(e), TOP + 3 + IN * Math.sin(e)), cw = at(-12 * Math.cos(e), TOP + 3 - 12 * Math.sin(e));
    const cp = at(IN * Math.cos(e) + R, CZ);
    put(parts[0], tube(cw, at(-17 * Math.cos(e), TOP + 3 - 17 * Math.sin(e)), 6.5));
    put(parts[1], tube(cw, piv, 3));
    put(parts[2], tube(piv, apex, 3.2));
    put(parts[3], tube(apex, cp, 2.8));
    put(parts[4], tube(cp, [cp[0], cp[1], CZ - 8], 4.4));
    // swung away from us, the arm goes behind the riser
    if (ca + sn < -0.3) riser.before(arm); else riser.after(arm);
  }
  const B = register(stage, (dt) => { const m = stepS(sa, dt) | stepS(sr, dt); draw(); return !!m; });
  bag.add(B.unregister);

  let on = null;
  function aim(p) {
    let ang = REST_A;
    if (p) {
      const [wx, wy] = unproj(C, p[0], p[1], 0);
      ang = (Math.atan2(wy, wx) * 180) / Math.PI;
      if (ang < -120) ang += 360;
      ang = clamp(ang, -60, 150);
    }
    sa.t = ang;
    const act = !!p;
    if (act !== on) { on = act; parts[3].sil.classList.toggle("hi", act); parts[4].sil.classList.toggle("hi", !act); }
    read.textContent = act ? Math.round(((ang % 360) + 360) % 360) + "°" : "rest";
    B.wake();
  }
  aim(null);
  draw();
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sr.t = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "loadingarm",
  means: "A marine loading arm on its riser: the counterweighted arm swings out on its swivel to face the pointer.",
  rules: [1, 3, 5, 8],
  range: [18, 24, 30],
  tour: [[324, 253], [120, 260], [300, 170], null],
  mount,
});
