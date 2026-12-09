/**
 * Ball winder: a long base clamped to a table, a gear housing with a wheel
 * and crank on its top, and a spindle at the far end where the yarn cake
 * builds. The pointer's place along the base sets how far the crank has
 * turned: the crank swings round the wheel and the cake grows on the spindle.
 * At rest the cake is half wound, its outline bright. The slider is the
 * spring's stiffness.
 *
 * The pattern: one continuous value read from the ground plane (terrain).
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const WX = 20, WY = 20, SX = 74, SY = 20, TOP = 26, REST = 0.45, ZB = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-4, 0, 0], [98, 40, 0], [98, 0, 0], [-4, 40, 0], [SX - 17, SY - 17, 40], [WX - 17, WY - 17, 44], [SX + 17, SY + 17, 30]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-4, 2, 98, 38, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  const [hr, hi] = rings(WX - 12, WY - 11, WX + 12, WY + 11, 5, 1.5);
  put(solid(g), prism(P, front, hr, hi, 4, TOP));
  put(solid(g), prism(P, front, disc(WX, WY, 16, 56), disc(WX, WY, 14.4, 56), TOP, TOP + 2.5));
  put(solid(g), prism(P, front, disc(WX, WY, 3.2, 20), null, TOP + 2.5, TOP + 4.5));
  const crank = mk("g", {}, g), arm = solid(crank), knob = solid(crank);
  const spin = mk("g", {}, g);
  put(solid(spin), prism(P, front, disc(SX, SY, 9, 32), disc(SX, SY, 7.8, 32), 4, ZB));
  const cake = solid(spin), wrap = mk("path", { class: "nf lo" }, spin), post = solid(spin);
  const [ar, ai] = rings(-2.4, -2.4, 17, 2.4, 2.2, 0.8);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, active = false;
  function draw(t) {
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const a = -0.7 + t * Math.PI * 3, R = lerp(7, 16, t), H = lerp(9, 24, t);
    put(arm, prism(P, front, turn(ar, a, WX, WY), turn(ai, a, WX, WY), TOP + 4.5, TOP + 6.5));
    const kx = WX + 15 * Math.cos(a), ky = WY + 15 * Math.sin(a);
    put(knob, prism(P, front, disc(kx, ky, 2.6, 16), disc(kx, ky, 1.8, 16), TOP + 6.5, TOP + 16));
    const pts = [];
    for (const [r, z] of [[0.8, 0], [1, 0.18], [1, 0.72], [0.55, 1]]) pts.push(...ringAt(P, disc(SX, SY, R * r, 40), ZB + H * z));
    cake.sil.setAttribute("d", poly(hull(pts)));
    cake.cr.setAttribute("d", open(ringAt(P, run(disc(SX, SY, R * 0.55 - 1, 40), front), ZB + H)));
    // the last wrap laid on, a dim band round the cake's waist that turns with the crank
    const w = [];
    for (let i = 0; i <= 12; i++) { const f = -0.9 + (i / 12) * 1.8, b = Math.PI / 4 + f; w.push(P(SX + R * Math.cos(b), SY + R * Math.sin(b), ZB + H * (0.45 + 0.22 * Math.sin(f * 2 + a)))); }
    wrap.setAttribute("d", open(w));
    put(post, prism(P, front, disc(SX, SY, 2, 16), null, ZB + H, ZB + H + 5));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function set(t) {
    active = t !== null;
    sp.t = active ? t : REST;
    cake.sil.classList.toggle("hi", !active);
    arm.sil.classList.toggle("hi", active);
    knob.sil.classList.toggle("hi", active);
    read.textContent = active ? Math.round(lerp(30, 150, t)) + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      set(x > -24 && x < 120 && y > -40 && y < 80 ? clamp((x - 4) / 86, 0, 1) : null);
    },
    leave: () => set(null),
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "ballwinder",
  means: "A ball winder: the pointer along the base turns the crank, and the yarn cake grows on the spindle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[125, 170], [221, 217], [278, 246], null],
  mount,
});
