/**
 * Ski start gate: the start platform with the timing post on one side, a stop
 * post on the other and the start wand across the opening at shin height. The
 * pointer is the racer's shins: the wand swings open on its hinge toward it,
 * downhill, and lights. At rest the wand sits just off its stop and the
 * timing post's start light is bright. The slider is how quickly the wand
 * follows (the spring).
 *
 * The pattern: a continuous aim on one angle round a fixed hinge, read on the
 * wand's own plane, which never moves; clamped to the wand's travel.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, rad, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HX = -19, ZW = 14, LW = 38, REST = 7, MAX = 82, LEAD = 30;
const obox = (P, o, u, v, L, W, T) => {
  const p = [];
  for (const a of [0, L]) for (const b of [-W / 2, W / 2]) for (const c of [0, T]) p.push(P(o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + c));
  const h = hull(p);
  return poly(fillet(h, h.map(() => 0.9), 3));
};
const disc = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.6);
  const tip = (a) => [HX + (LW + 2) * Math.cos(rad(a)), (LW + 2) * Math.sin(rad(a)), ZW];
  fit(C, [[-28, -10, 0], [26, 10, 0], [26, -10, 0], [-28, 10, 0], [-24, -5, 34], tip(0), tip(45), tip(MAX)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-28, -10, 26, 10, 4, 1.4);
  put(solid(g), prism(P, front, pr, pi, -3, 0));
  const [tr, ti] = rings(-27, -5, -21, 5, 2, 0.9);
  put(solid(g), prism(P, front, tr, ti, 0, 30));
  const [hr, hi] = rings(-28.5, -6, -19.5, 6, 2.5, 1);
  put(solid(g), prism(P, front, hr, hi, 30, 34));
  const s = P(-21, 3, 26);
  const lamp = mk("path", { class: "dot", d: poly(Array.from({ length: 10 }, (_, i) => [s[0] + 1.6 * Math.cos(i * 0.628), s[1] + 1.6 * Math.sin(i * 0.628)])) }, g);
  put(solid(g), prism(P, front, disc(20, 0, 1.7), null, 0, ZW + 4));
  put(solid(g), prism(P, front, disc(20, 0, 2.4), disc(20, 0, 1.6), ZW + 4, ZW + 5.5));
  put(solid(g), prism(P, front, disc(HX, 0, 2.6), disc(HX, 0, 1.8), ZW - 2, ZW + 4));
  const wand = mk("path", { class: "sil" }, g), pad = mk("path", { class: "sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const a = rad(sp.x), u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
    wand.setAttribute("d", obox(P, [HX, 0, ZW], u, v, LW, 2.2, 2.2));
    pad.setAttribute("d", obox(P, [HX + u[0] * 8, u[1] * 8, ZW - 1.2], u, v, 14, 3.8, 4.6));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    const on = over !== null;
    wand.classList.toggle("hi", on);
    pad.classList.toggle("hi", on);
    lamp.setAttribute("class", on ? "dot off" : "dot");
    read.textContent = on ? Math.round(over) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZW), dx = x - HX, d = Math.hypot(dx, y);
      if (d > 75) { over = null; retarget(); return; }
      if (d < 4) return;
      over = clamp(Math.atan2(y, dx) * 180 / Math.PI + LEAD, 0, MAX);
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
  name: "skistartgate",
  means: "A ski start gate: the start wand swings open on its hinge toward the pointer, as a racer's shins push through.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[275, 198], [218, 168], [87, 204], null],
  mount,
});
