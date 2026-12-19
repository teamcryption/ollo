/**
 * Wing chun wooden dummy: a round post on a floor plate, two upper arms, a
 * middle arm and a bent leg. The pointer is the opponent: the arms and leg
 * turn on the post to face it, on a spring, within a clamped reach. At rest
 * they stand turned a little off the front, the middle arm bright. The
 * slider is the reach, in degrees either side of the front.
 *
 * The pattern: a continuous aim (officechairs' swivel, on one angle); the
 * hit is on a fixed plane at arm height, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rad, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 104, FRONT = rad(45), REST = rad(4);
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
// local footprints along +u: [ring, inner, z0, z1, offset angle]
const ARMS = [
  [rings(8.4, -2.2, 32, 2.2, 1.6, 0.7), 72, 76.5, rad(26)],
  [rings(8.4, -2.2, 32, 2.2, 1.6, 0.7), 72, 76.5, rad(-26)],
  [rings(8.4, -2.2, 29, 2.2, 1.6, 0.7), 50, 54, 0],
];
const LEG = [rings(8.4, -2.2, 26, 2.2, 1.6, 0.7), rings(21.5, -2.2, 26, 2.2, 1.6, 0.7)];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = rad(value);
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-26, -26, 0], [26, 26, 0], [-26, 26, 0], [26, -26, 0], [0, 0, H + 3], [-30, 0, 75], [0, -30, 75], [22, 22, 75]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-24, -24, 24, 24, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  const back = mk("g", {}, g);
  put(solid(g), prism(P, front, circ(9, 40), null, 4, H));
  put(solid(g), prism(P, front, circ(9.6, 40), circ(8.2, 40), H, H + 3));
  const fore = mk("g", {}, g);

  const limbs = ARMS.map(([rr, z0, z1, off]) => ({ off, g: mk("g", {}, fore), draw(el, a) { put(el.s, prism(P, front, turn(rr[0], a), turn(rr[1], a), z0, z1)); } }));
  limbs.forEach((l) => { l.s = solid(l.g); });
  const leg = { off: 0, g: mk("g", {}, fore) };
  leg.v = solid(leg.g); leg.h = solid(leg.g);
  limbs.push(leg);
  limbs[2].s.sil.classList.add("hi");

  function draw(a) {
    for (const l of limbs) {
      const d = a + l.off;
      if (l === leg) {
        put(leg.v, prism(P, front, turn(LEG[1][0], d), null, 8, 26));
        put(leg.h, prism(P, front, turn(LEG[0][0], d), turn(LEG[0][1], d), 26, 29.5));
      } else l.draw(l, d);
      const near = Math.cos(d) + Math.sin(d) > 0;
      if (near !== l.near) { l.near = near; (near ? fore : back).appendChild(l.g); }
    }
  }

  const sp = spring(REST, { k: 100, c: 18 });
  let drawn = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (!(Math.abs(sp.x - drawn) < 1e-4)) { drawn = sp.x; draw(sp.x); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function aim() {
    sp.t = over ? FRONT + clamp(wrap(Math.atan2(over[1], over[0]) - FRONT), -reach, reach) : REST;
    const deg = Math.round((sp.t - FRONT) * 180 / Math.PI);
    read.textContent = over ? (deg > 0 ? "+" : "") + deg + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 60), r = Math.hypot(x, y);
      over = r > 6 && r < 110 ? [x, y] : null;
      aim();
    },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  aim();
  return { set: (v) => { reach = rad(v); aim(); }, destroy: bag.dispose };
}

hairline({
  name: "woodendummy",
  means: "A wing chun wooden dummy: its arms and leg turn on the post to face the pointer, within a clamped reach.",
  rules: [1, 3, 5, 8],
  range: [30, 60, 80],
  tour: [[135, 148], [249, 156], [200, 212], null],
  mount,
});
