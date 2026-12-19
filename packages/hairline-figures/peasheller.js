/**
 * Pea sheller: a cast body clamped to a base, a flared hopper on top and two
 * rollers whose ends show on the front face, the right one carrying a crank.
 * The pointer is where the crank handle goes: the crank turns to point at it
 * on a spring, and the rollers turn against each other through their gears.
 * At rest the crank hangs a little forward with its knob bright. The slider
 * is how quickly the crank follows.
 *
 * The pattern: a continuous aim round a fixed hub; the hit is solved in the
 * crank's own plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const HUB = [9, 24, 22], ARM = 19, REST = -2.1, DOWN = -Math.PI / 2;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-30, -22, 0], [30, 22, 0], [-26, -20, 56], [26, 20, 56], [HUB[0] + ARM, 34, HUB[2]], [HUB[0], 34, HUB[2] + ARM], [HUB[0], 34, HUB[2] - ARM]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-30, -22, 30, 22, 4, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, 3));
  const [br, bi] = rings(-20, -14, 20, 14, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 3, 36));
  // the hopper flares out: foot small, top wide
  const foot = rrect(-14, -10, 14, 10, 3, 4), top = rrect(-24, -18, 24, 18, 4, 4), inner = rrect(-22.5, -16.5, 22.5, 16.5, 3, 4);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 36).concat(ringAt(P, top, 54)))), crease: open(ringAt(P, run(inner, front), 54)) });
  // the roller ends on the front face
  const disc = (cx, cz, y, r, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(cx + r * Math.cos(t), y, cz + r * Math.sin(t)); });
  mk("path", { class: "nf lo", d: poly(disc(-8, 22, 14.2, 6.5)) + poly(disc(9, 22, 14.2, 6.5)) }, g);
  const spokes = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "sil", d: poly(hull(disc(HUB[0], HUB[2], 14.2, 2.4, 12).concat(disc(HUB[0], HUB[2], HUB[1], 2.4, 12)))) }, g);
  const arm = mk("path", { class: "nf sil" }, g);
  const knob = mk("circle", { r: 2.2, class: "dot" }, g);
  // screen basis of the crank's plane, for the hit
  const H = P(...HUB), ex = P(HUB[0] + 1, HUB[1], HUB[2]), ez = P(HUB[0], HUB[1], HUB[2] + 1);
  const ax = [ex[0] - H[0], ex[1] - H[1]], az = [ez[0] - H[0], ez[1] - H[1]], det = ax[0] * az[1] - ax[1] * az[0];

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const e = [HUB[0] + ARM * Math.cos(a), HUB[1], HUB[2] + ARM * Math.sin(a)];
    arm.setAttribute("d", seg(H, P(...e)) + seg(P(...e), P(e[0], e[1] + 10, e[2])));
    place(knob, P(e[0], e[1] + 10, e[2]));
    const s = (cx, f) => seg(P(cx, 14.2, 22), P(cx + 5.5 * Math.cos(f), 14.2, 22 + 5.5 * Math.sin(f)));
    spokes.setAttribute("d", s(-8, -a * 1.5) + s(9, a * 1.5 + 1));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(aim) {
    over = aim != null;
    sp.t = sp.t + wrap((over ? aim : REST) - sp.t);
    arm.classList.toggle("hi", over);
    knob.setAttribute("class", over ? "dot m" : "dot");
    read.textContent = over ? Math.round((Math.abs(wrap(aim - DOWN)) / Math.PI) * 60) + " rpm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - H[0], dy = p[1] - H[1];
      if (Math.hypot(dx, dy) > 150 || Math.hypot(dx, dy) < 3) return retarget(Math.hypot(dx, dy) < 3 ? sp.t : null);
      const u = (dx * az[1] - dy * az[0]) / det, w = (ax[0] * dy - ax[1] * dx) / det;
      retarget(Math.atan2(w, u));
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
  name: "peasheller",
  means: "A pea sheller with a hopper and two rollers: the crank turns to the pointer and the rollers turn with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[208, 186], [135, 140], [188, 257], null],
  mount,
});
