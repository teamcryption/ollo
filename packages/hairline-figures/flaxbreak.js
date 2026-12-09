/**
 * Flax break: a long wooden beam on two legs with two blades along its top,
 * and a hinged upper jaw, its own blade between them and a handle at its
 * free end. The pointer's place along the beam sets the jaw's angle: toward
 * the hinge it stands open, toward the handle it swings down to crush the
 * stems. At rest the jaw is half open, bright. The slider is the spring's
 * stiffness.
 *
 * The pattern: one continuous value read from the ground plane (terrain).
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, rings, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HX = 0, HZ = 41, MAX = 26, REST = 0.35;
function rbox(P, front, map, u0, v0, u1, v1, w0, w1, r, b) {
  const [ring, inner] = rings(u0, v0, u1, v1, r, b), pts = [];
  for (const q of ring) pts.push(P(...map(q.u, q.v, w0)), P(...map(q.u, q.v, w1)));
  return { sil: poly(hull(pts)), crease: open(run(inner, front).map((q) => P(...map(q.u, q.v, w1)))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  const s = Math.sin(rad(MAX)), c = Math.cos(rad(MAX));
  fit(C, [[-8, 0, 0], [108, 20, 0], [108, 0, 0], [-8, 20, 0], [122 * c, 10, HZ + 122 * s + 9], [-8, 0, 50]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };
  put(solid(g), box(-9, 5, -1, 15, 0, HZ + 6, 2.5, 1));
  put(solid(g), box(12, 3, 20, 17, 0, 26, 2.5, 1));
  put(solid(g), box(86, 3, 94, 17, 0, 26, 2.5, 1));
  put(solid(g), box(-2, 0, 108, 20, 26, 34, 3, 1.5));
  put(solid(g), box(6, 3.5, 106, 6.5, 34, 38.5, 1.2, 0.5));
  const jaw = mk("g", {}, g), blade = solid(jaw), bar = solid(jaw), grip = solid(jaw);
  put(solid(g), box(6, 13.5, 106, 16.5, 34, 38.5, 1.2, 0.5));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw(t) {
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const th = rad(lerp(MAX, 1, t)), cs = Math.cos(th), sn = Math.sin(th);
    const map = (u, v, w) => [HX + u * cs - w * sn, v, HZ + u * sn + w * cs];
    put(blade, rbox(P, front, map, 3, 8.5, 104, 11.5, -5, 2, 1.2, 0.5));
    put(bar, rbox(P, front, map, -4, 3, 106, 17, 2, 9, 3, 1.4));
    put(grip, rbox(P, front, map, 104, 7.5, 122, 12.5, 3.5, 7.5, 2, 0.7));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  bar.sil.classList.add("hi");

  function set(t) {
    sp.t = t === null ? REST : t;
    read.textContent = t === null ? "rest" : Math.round(lerp(MAX, 1, t)) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      set(x > -20 && x < 130 && y > -50 && y < 70 ? clamp((x - 8) / 96, 0, 1) : null);
    },
    leave: () => set(null),
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "flaxbreak",
  means: "A flax break: the pointer along the beam swings the hinged wooden jaw down onto the blades to crush the stems.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 170], [231, 230], [290, 260], null],
  mount,
});
