/**
 * Zoo enclosure: a giraffe house on an island habitat, a moat round it, acacias
 * and boulders inside and a viewing deck on the visitors' side. The house's
 * tall roller door rises as the pointer comes to it, showing the calf indoors,
 * and the giraffe outside walks along to meet the pointer. At rest the door
 * hangs part way, bright at its foot, the giraffe out by the trees. The slider
 * is how far the door may rise.
 *
 * The pattern: one continuous input moving two things (a spring each), hit on
 * the ground.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 172, H = 150, S = 1.36, X1 = 62, Y0 = 12, Y1 = 60, YC = 36, WALL = 50, DOOR = [24, 48, 47], REST = [0.3, 98];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, H, -9], [W, 0, -9], [W, H, -9], [14, YC, 72]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls = "", to = g) => mk("path", { d, class: cls }, to);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, to = g) => { const [o, i] = rings(x0, y0, x1, y1, r, 0.8), s = solid(to); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const at = (pts, z) => pts.map(([x, y]) => P(x, y, z));
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => [x + q.u, y + q.v]);

  // the slab, the moat cut into it and the island standing in the moat
  box(0, 0, W, H, -9, 0, 8);
  const moat = fillet([[6, 6], [124, 6], [146, 30], [146, 104], [118, 132], [30, 138], [6, 118]], [12, 14, 16, 20, 20, 18, 16], 8);
  path(poly(at(moat, 0)), "sil");
  const far = moat.filter(([x, y]) => (x < 20 || y < 20) && x + y < 130).sort((a, b) => (a[0] - a[1]) - (b[0] - b[1]));
  path(open(far.map(([x, y]) => P(x + 1, y + 1, -5))), "nf lo");
  path([[134, 40, 60], [136, 74, 96]].map(([x, a, b]) => seg(P(x, a, -5), P(x, b, -5))).join("") + [[126, 40, 66], [123, 84, 104]].map(([y, a, b]) => seg(P(a, y, -5), P(b, y, -5))).join(""), "nf lo");
  const isle = fillet([[14, 14], [112, 14], [128, 34], [128, 94], [106, 116], [34, 120], [14, 106]], [8, 12, 14, 16, 18, 14, 12], 8);
  path(poly(hull([...at(isle, 0), ...at(isle, -6)])), "sil");
  path(poly(at(isle.map(([x, y]) => [70 + (x - 70) * 0.965, 66 + (y - 66) * 0.965]), 0)), "nf lo");

  const ball = ([a, b], r) => Array.from({ length: 14 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 7), b + r * S * Math.sin(i * Math.PI / 7)]);
  /** A giraffe side on, walking along x: far legs, tail, neck, body, near legs, head, patches. */
  function giraffe(to, k) {
    const s = mk("g", {}, to), el = Array.from({ length: 10 }, (_, i) => path("", i === 9 ? "nf lo" : i === 1 ? "nf" : "", s));
    return (x, y, way, step) => {
      const q = (u, z, v = 0) => P(x + way * u * k, y + v * k, z * k), limb = (...pts) => poly(hull(pts.flatMap(([u, z, r, v]) => ball(q(u, z, v), r * k))));
      const sw = 3 * Math.sin(step);
      const leg = (u, d, v) => limb([u, 23, 2, v], [u + d * 0.4, 12, 1.3, v], [u + d, 1.2, 1.2, v]);
      el[0].setAttribute("d", leg(-7, sw, -2.5)); el[2].setAttribute("d", leg(9, -sw, -2.5));
      el[1].setAttribute("d", open([q(-11, 27), q(-14, 22), q(-13.5, 15)]));
      el[3].setAttribute("d", limb([10, 29, 4], [20, 52, 2.1]));
      el[4].setAttribute("d", limb([-7, 26, 5], [8, 28.5, 5.6]));
      el[5].setAttribute("d", leg(-8.5, -sw, 2.5)); el[6].setAttribute("d", leg(8, sw, 2.5));
      el[7].setAttribute("d", limb([19, 55, 0.9], [18.2, 59, 1]));
      el[8].setAttribute("d", limb([20, 53.5, 2.9], [27.5, 50.5, 1.8]));
      el[9].setAttribute("d", [[-8, 27, 2], [-2, 29, 2.1], [4, 26.5, 2], [9, 30, 2], [-4, 24, 1.5], [12.5, 35, 1.7], [15, 41, 1.5], [17.5, 46.5, 1.2]].map(([u, z, r], i) => poly([0, 1, 2, 3, 4].map((n) => { const a = n * 1.257 + i; return q(u + r * Math.cos(a), z + r * Math.sin(a), 2); }))).join(""));
    };
  }
  /** A flat-topped acacia: a forked trunk under two wide crowns. */
  const acacia = (x, y, h, r, to) => {
    const limb = (a, b, r0, r1) => path(poly(hull([...ball(P(...a), r0), ...ball(P(...b), r1)])), "", to);
    limb([x, y, 1], [x, y, h * 0.5], 1.9, 1.5); limb([x, y, h * 0.5], [x - 7, y + 3, h], 1.2, 0.8); limb([x, y, h * 0.5], [x + 8, y - 3, h], 1.2, 0.8);
    for (const [dx, dy, dz, k] of [[0, 0, 0, 1], [-3, -2, 5, 0.62]]) {
      const c = disc(x + dx, y + dy, r * k), m = disc(x + dx, y + dy, r * k * 0.7);
      path(poly(hull([...at(c, h + dz), ...at(m, h + dz - 3), ...at(m, h + dz + 4)])), "sil", to);
    }
  };
  const rock = (x, y, r, h, to) => {
    const a = fillet([[x - r, y - r * 0.5], [x - r * 0.2, y - r], [x + r, y - r * 0.6], [x + r * 0.9, y + r * 0.7], [x - r * 0.4, y + r]], Array(5).fill(r * 0.5), 5), b = a.map(([u, v]) => [x + (u - x) * 0.5 - 1, y + (v - y) * 0.5 - 1]);
    path(poly(hull([...at(a, 0), ...at(b, h)])), "sil", to); path(open(at(b, h).slice(8)), "nf lo", to);
  };

  // indoors: the back wall's foot, hay and the calf; the front wall goes over them with the doorway cut out
  const inside = mk("g", {}, svg);
  path(poly([P(X1, DOOR[0], 0), P(X1, DOOR[1], 0), P(X1, DOOR[1], DOOR[2]), P(X1, DOOR[0], DOOR[2])]), "", inside);
  path(seg(P(X1 - 22, 16, 0), P(X1 - 22, 56, 0)), "nf lo", inside);
  giraffe(inside, 0.62)(45, YC + 1, 1, 0.8);
  const house = mk("g", {}, svg), p = (y, z) => P(X1, y, z), hole = [p(DOOR[0], 0), p(DOOR[0], DOOR[2]), p(DOOR[1], DOOR[2]), p(DOOR[1], 0)];
  mk("path", { class: "sil", "fill-rule": "evenodd", d: poly([p(Y0, 0), p(Y0, WALL), p(YC, 70), p(Y1, WALL), p(Y1, 0)]) + poly(hole) }, house);
  path(poly([P(X1, Y1, 0), P(X1, Y1, WALL), P(18, Y1, WALL), P(18, Y1, 0)]), "sil", house);
  for (const x of [24, 37, 50]) path(poly(fillet([[x, 28], [x + 8, 28], [x + 8, 40], [x, 40]], [1, 1, 1, 1]).map(([u, z]) => P(u, Y1, z))), "nf", house);
  path([8, 16].map((z) => seg(P(19, Y1, z), P(X1 - 1, Y1, z))).join(""), "nf lo", house);
  path(poly(fillet([P(14, YC, 73), P(X1 + 5, YC, 73), P(X1 + 5, Y1 + 5, 48.5), P(14, Y1 + 5, 48.5)], [1, 1, 1, 1])), "sil", house);
  path([0.25, 0.5, 0.75].map((t) => seg(P(15, YC + 29 * t, 73 - 24.5 * t), P(X1 + 4, YC + 29 * t, 73 - 24.5 * t))).join(""), "nf lo", house);
  path(poly([P(X1 + 5, Y0 - 5, 48.5), P(X1 + 5, YC, 73), P(X1 + 5, Y1 + 5, 48.5), P(X1 + 5, Y1 + 5, 45), P(X1 + 5, YC, 69.5), P(X1 + 5, Y0 - 5, 45)]), "", house);
  const door = path("", "sil", house), slats = path("", "nf lo", house), foot = path("", "nf hi", house);

  acacia(106, 26, 40, 17, svg);
  const out = mk("g", {}, svg), walk = giraffe(out, 0.92), near = mk("g", {}, svg);
  rock(44, 92, 10, 10, near); rock(58, 98, 6, 6, near); acacia(26, 100, 25, 14, near); rock(104, 104, 8, 7, near);
  // the viewing deck: posts, floor, railings and steps
  for (const y of [47, 72, 97]) box(149, y - 1.5, 152, y + 1.5, 0, 10, 0.5, near);
  box(146, 42, 168, 102, 10, 13, 1.5, near);
  for (let i = 0; i < 3; i++) box(150, 102 + i * 5, 164, 107 + i * 5, 0, 10 - i * 3.2, 0.6, near);
  path(Array.from({ length: 7 }, (_, i) => seg(P(147, 43 + i * 9.6, 13), P(147, 43 + i * 9.6, 21)) + seg(P(167, 43 + i * 9.6, 13), P(167, 43 + i * 9.6, 21))).join("") + open([P(167, 101, 21), P(167, 43, 21), P(147, 43, 21), P(147, 101, 21)]), "nf", near);

  const lift = spring(REST[0]), gx = spring(REST[1]);
  let last = "";
  function draw() {
    const key = lift.x.toFixed(3) + gx.x.toFixed(2);
    if (key === last) return;
    last = key;
    const z = 1 + lift.x * (DOOR[2] - 6), [a, b, h] = DOOR;
    door.setAttribute("d", poly([p(a, z), p(a, h), p(b, h), p(b, z)]));
    let d = "";
    for (let s = z + 5; s < h - 1; s += 5) d += seg(p(a + 1, s), p(b - 1, s));
    slats.setAttribute("d", d);
    foot.setAttribute("d", poly([p(a, z), p(a, z + 2.4), p(b, z + 2.4), p(b, z)]));
    walk(gx.x, 78, 1, gx.x * 0.32);
  }
  const B = register(stage, (dt) => { const a = stepS(lift, dt), b = stepS(gx, dt); draw(); return a || b; });
  bag.add(B.unregister);
  function aim() {
    const t = over ? clamp(1 - (Math.hypot(over[0] - X1, over[1] - YC) - 12) / 90, 0.06, 1) * reach : REST[0];
    lift.t = t; gx.t = over ? clamp(over[0] - 4, 70, 102) : REST[1];
    read.textContent = over ? Math.round(t * 480) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([px, py]) => { over = unproj(C, px, py, 0); aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); aim();
  return { set: (v) => { reach = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "zooenclosure",
  means: "A giraffe house on its moated island: the tall door rises as the pointer nears it and the giraffe walks over.",
  rules: [3, 4, 5, 8],
  range: [0.6, 1, 1.04],
  tour: [[222, 165], [290, 190], [218, 243], null],
  mount,
});
