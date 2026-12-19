/**
 * Jack-up rig: four tall square legs standing on spud cans, racked bar by
 * bar, and the hull with its deckhouse held on them. The nearer the pointer
 * comes to the hull, the higher the hull jacks itself up its legs, out of
 * the swell; the legs stand still. At rest the hull rides low, bright, the
 * legs towering over it. The slider is the hull's reach.
 *
 * The pattern: one continuous lift on a spring; the hit is the distance to the
 * hull's rest pose.
 */
const {
  Cam, circ, clamp, fit, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HREST = 26, HMAX = 62, HT = 12, LT = 100, W = 3, SEA = 12;
const LEGS = [[-22, -16], [-22, 16], [22, -16], [22, 16]];
const box = (P, front, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
  const [o, i] = rings(x0, y0, x1, y1, r, b);
  return prism(P, front, o, i, z0, z1);
};
const disc = (x, y, r) => circ(r, 32).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-30, -24, 0], [30, 24, 0], [30, -24, 0], [-30, 24, 0], [-22, -16, LT], [22, 16, LT], [22, -16, LT], [-22, 16, LT]], 200, 164);
  const P = proj(C), front = HL.facing(C);
  const g = mk("g", {}, svg);

  for (const [x, y] of LEGS) put(solid(g), prism(P, front, disc(x, y, 6), disc(x, y, 4.6), 0, 3));
  const lower = LEGS.map(() => solid(g));
  const hull = solid(g);
  hull.sil.classList.add("hi");
  // paint order above the deck: far leg, left leg, deckhouse, right leg, near leg
  const ups = [solid(g), solid(g)], house = solid(g);
  ups.push(solid(g), solid(g));

  function leg(x, y, z0, z1) {
    const b = box(P, front, x - W, y - W, x + W, y + W, z0, z1, 1, 0.6);
    let bars = "";
    for (let z = 8; z < LT; z += 7) {
      if (z < z0 + 1 || z > z1 - 1) continue;
      bars += seg(P(x + W, y - W + 0.8, z), P(x + W, y + W, z)) + seg(P(x - W + 0.8, y + W, z), P(x + W, y + W, z));
    }
    return { sil: b.sil, crease: b.crease + bars };
  }

  const lift = spring(HREST);
  let drawn = NaN;
  function draw() {
    const h = lift.x;
    if (Math.abs(h - drawn) < 1e-3) return;
    drawn = h;
    const top = h + HT;
    LEGS.forEach(([x, y], k) => {
      put(lower[k], leg(x, y, 3, h + 1));
      put(ups[k], leg(x, y, top - 1, LT));
    });
    const hb = box(P, front, -30, -24, 30, 24, h, top, 4, 1.6);
    put(hull, { sil: hb.sil, crease: hb.crease + seg(P(30, -20, h + 4), P(30, 20, h + 4)) + seg(P(-26, 24, h + 4), P(30, 24, h + 4)) });
    const dh = box(P, front, -10, -8, 8, 10, top, top + 10, 1.6, 0.8);
    put(house, { sil: dh.sil, crease: dh.crease + seg(P(8, -4, top + 6), P(8, 6, top + 6)) });
  }
  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(); return m; });
  bag.add(B.unregister);

  const anchor = P(0, 0, HREST + HT / 2);
  function aim(t) {
    lift.t = t == null ? HREST : clamp(HREST + (HMAX - HREST) * t * reach, HREST, HMAX);
    read.textContent = t == null ? "rest" : Math.round(lift.t - SEA) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const d = Math.hypot(p[0] - anchor[0], p[1] - anchor[1]);
      aim(d > 150 ? null : clamp(1 - (d - 20) / 110, 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { reach = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "jackuprig",
  means: "A jack-up rig: the hull climbs its four tall legs, out of the swell, as the pointer nears it.",
  rules: [1, 3, 5],
  range: [0.6, 1, 1],
  tour: [[250, 235], [222, 205], [200, 180], null],
  mount,
});
