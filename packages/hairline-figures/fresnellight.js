/**
 * Fresnel light: a film-set spotlight, a round lamp head with a stepped
 * Fresnel lens, held in a yoke on a tripod stand, four barn doors hinged
 * round its face. The pointer opens the doors: the farther it is from the
 * lens, the wider they swing, each on its own spring. At rest the doors stand
 * at uneven angles and the lens rim is bright. The slider is the stiffness.
 *
 * The pattern: a continuous angle (spotlights), read from a fixed screen
 * point, so nothing under the pointer moves the hit.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, rad, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HZ = 108, RB = 11, RF = 13, XB = -16, XF = 12, H = 13, LT = 15, LS = 11;
const REST = [52, 66, 104, 82], OFF = [-8, -4, 4, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0], [XF + LT, 0, HZ + H + LT], [XB, 0, HZ + RB], [XF + LS, H + LS, HZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const feet = [90, 210, 330].map((a) => [32 * Math.cos(rad(a)), 32 * Math.sin(rad(a)), 0]);
  mk("path", { class: "nf", d: feet.map((f) => seg(P(0, 0, 44), P(...f))).join("") }, g);
  for (const f of feet) mk("circle", { class: "dot off", r: 1.6, cx: P(...f)[0], cy: P(...f)[1] }, g);
  put(solid(g), prism(P, front, circ(2.4, 16), circ(1.4, 16), 40, HZ - 16));
  mk("path", { class: "nf", d: open([P(-2, 15, HZ - 16), P(-2, -15, HZ - 16), P(-2, -15, HZ)]) }, g);
  const ring = (x, r, n = 36) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return P(x, r * Math.cos(t), HZ + r * Math.sin(t)); });
  mk("path", { class: "sil", d: poly(hull(ring(XB, RB).concat(ring(XF, RF)))) }, g);
  const lens = mk("path", { class: "nf", d: poly(ring(XF + 0.2, RF - 2)) }, g);
  for (const r of [7.5, 4]) mk("path", { class: "nf lo", d: poly(ring(XF + 0.3, r)) }, g);
  mk("path", { class: "nf", d: open([P(-2, 15, HZ - 16), P(-2, 15, HZ)]) }, g);
  // the four doors, far to near: hinge ends, length, and the way they open
  const doors = [
    { a: [XF, -H, HZ - H], b: [XF, -H, HZ + H], L: LS, dir: (s, c) => [s, c, 0] },
    { a: [XF, -H, HZ - H], b: [XF, H, HZ - H], L: LT, dir: (s, c) => [s, 0, c] },
    { a: [XF, -H, HZ + H], b: [XF, H, HZ + H], L: LT, dir: (s, c) => [s, 0, -c] },
    { a: [XF, H, HZ - H], b: [XF, H, HZ + H], L: LS, dir: (s, c) => [s, -c, 0] },
  ].map((d, k) => ({ ...d, k, el: mk("path", { class: "" }, g), sp: spring(REST[k], { k: 100 * value, c: 18 * Math.sqrt(value) }), last: NaN }));
  const mid = P(XF, 0, HZ);
  let over = false;

  function draw(d) {
    if (d.sp.x === d.last) return;
    d.last = d.sp.x;
    const f = rad(d.sp.x), v = d.dir(Math.sin(f), Math.cos(f)), far = (p) => P(p[0] + d.L * v[0], p[1] + d.L * v[1], p[2] + d.L * v[2]);
    d.el.setAttribute("d", poly(fillet([P(...d.a), P(...d.b), far(d.b), far(d.a)], [0.5, 0.5, 2, 2])));
  }
  const B = register(stage, (dt) => { let m = false; for (const d of doors) { if (stepS(d.sp, dt)) m = true; draw(d); } return m; });
  bag.add(B.unregister);

  function aim(t) {
    for (const d of doors) {
      d.sp.t = over ? clamp(lerp(40, 120, t) + OFF[d.k], 20, 125) : REST[d.k];
      d.el.classList.toggle("hi", over);
    }
    lens.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(lerp(40, 120, t)) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const r = Math.hypot(p[0] - mid[0], p[1] - mid[1]);
      over = r < 200;
      aim(clamp((r - 12) / 130, 0, 1));
    },
    leave: () => { over = false; aim(0); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(0);
  return {
    set: (v) => { for (const d of doors) { d.sp.k = 100 * v; d.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "fresnellight",
  means: "A film-set Fresnel light on a stand: its four barn doors swing open wider the farther the pointer is from the lens.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[223, 63], [216, 164], [330, 200], null],
  mount,
});
