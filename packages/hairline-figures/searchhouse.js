/**
 * House search: five small houses in a row on a base, each with its own
 * roof, chimney, door and windows, and a big magnifier standing in front on
 * a rail. The pointer slides the magnifier along the rail: the house seen
 * through the lens grows to fill it, and the ones beside it grow less. At
 * rest the lens stands over the second house, half grown, its rim bright.
 * The slider is how strong the lens is.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, STEP = 28, FAV = 1, LY = 34, R = 23, LZ = 45, RIM = 3.4, TH = 4, X1 = (N - 1) * STEP;
// width, wall height, roof rise, chimney side, depth
const KIND = [[15, 10, 8, 1, 15], [16, 9, 10, -1, 14], [14, 15, 7, 1, 14], [17, 9, 8, 1, 15], [14, 12, 11, -1, 14]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let pow = value;
  const C = Cam(45, 0.5, 1.9);
  const bx0 = -18, bx1 = X1 + LY + 18, by0 = -16, by1 = LY + 13;
  fit(C, [[bx0, by0, -4], [bx1, by0, -4], [bx0, by1, -4], [bx1, by1, -4], [LY + 18, LY, LZ + R + RIM], [LY - 8, LY, LZ + R + RIM]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);

  { const [r, i] = rings(bx0, by0, bx1, by1, 7, 1.6); put(solid(g), prism(P, front, r, i, -4, 0)); }
  { const [r, i] = rings(LY - 16, LY - 2.5, X1 + LY + 12, LY + 2.5, 2.5, 0.8); put(solid(g), prism(P, front, r, i, 0, 1.5)); }

  // a house: a gabled block facing the lens, its roof running back, grown about the middle of its foot
  const houses = KIND.map((k, i) => {
    const grp = mk("g", {}, g);
    return { k, x: i * STEP, ch: mk("path", { class: "sil" }, grp), el: solid(grp), roof: mk("path", { class: "nf lo" }, grp), marks: mk("path", { class: "nf lo" }, grp), s: spring(1), last: NaN };
  });
  function drawHouse(h, s) {
    if (s === h.last) return;
    h.last = s;
    const [w, wall, rise, side, d] = h.k, a = w / 2, at = (u, v, z) => P(h.x + u * s, v * s, z * s), y = d / 2, ap = wall + rise, e = a + 1.8, ez = wall - (1.8 * rise) / a;
    const gable = [[-a, 0], [a, 0], [a, wall], [0, ap], [-a, wall]];
    put(h.el, { sil: poly(hull(gable.flatMap(([u, z]) => [at(u, y, z), at(u, -y, z)]))), crease: "" });
    // the roof: the far slope's verge, the near slope lying over the wall, its eaves proud of it
    h.roof.setAttribute("d", poly([at(0, y + 1, ap + 0.6), at(e, y + 1, ez + 0.6), at(e, -y - 1, ez + 0.6), at(0, -y - 1, ap + 0.6)]) + seg(at(0, y + 1, ap + 0.6), at(-e, y + 1, ez + 0.6)));
    const c = side * a * 0.5, cz = ap - (Math.abs(c) * rise) / a, cw = 1.5, p = [];
    for (const u of [c - cw, c + cw]) for (const v of [-4, -1]) for (const z of [cz - 2, ap + 3]) p.push(at(u, v, z));
    h.ch.setAttribute("d", poly(hull(p)));
    const box = (u0, z0, u1, z1) => poly([at(u0, y, z0), at(u1, y, z0), at(u1, y, z1), at(u0, y, z1)]);
    h.marks.setAttribute("d", open([at(-a + 2.5, y, 0), at(-a + 2.5, y, 6), at(-a + 6, y, 6), at(-a + 6, y, 0)]) + box(1, 3, a - 2, 6.6) + (wall > 11 ? box(-a + 2.5, 9, -0.5, 12.4) + box(1, 9, a - 2, 12.4) : "")
      + poly([at(a, 2.5, 3), at(a, -2.5, 3), at(a, -2.5, 6.4), at(a, 2.5, 6.4)]));
  }

  // the magnifier: foot, handle, rim; the glass is left clear
  const foot = solid(g), handle = solid(g), rim = solid(g), shine = mk("path", { class: "nf lo" }, g);
  const ringPts = (x, y, r) => { const c = []; for (let i = 0; i < 64; i++) { const t = (i / 64) * Math.PI * 2; c.push(P(x + r * Math.cos(t), y, LZ + r * Math.sin(t))); } return c; };
  const inside = (p, q) => { // the part of the far opening seen through the near one: its lower left wall
    const o = [];
    for (let i = 0; i < p.length; i++) { const t = (i / p.length) * Math.PI * 2; if (Math.cos(t - 3.83) > 0.08) o.push(p[i]); }
    return open(o);
  };
  let lastX = NaN;
  function drawLens(x) {
    if (x === lastX) return;
    lastX = x;
    { const [r, i] = rings(x - 8, LY - 5.5, x + 8, LY + 5.5, 4, 1); put(foot, prism(P, front, r, i, 1.5, 5)); }
    { const [r, i] = rings(x - 3, LY - 3, x + 3, LY + 3, 3, 0.8); put(handle, prism(P, front, r, i, 5, LZ - R - RIM - 1)); }
    const n = LY + TH / 2, f = LY - TH / 2;
    rim.sil.setAttribute("d", poly(hull(ringPts(x, n, R + RIM).concat(ringPts(x, f, R + RIM)))) + poly(ringPts(x, n, R)));
    rim.cr.setAttribute("d", inside(ringPts(x, f, R)) + poly(ringPts(x, n, R + RIM - 1)));
    const a = [];
    for (let i = 0; i <= 10; i++) { const t = 1.75 + i * 0.09; a.push(P(x + (R - 4) * Math.cos(t), LY, LZ + (R - 4) * Math.sin(t))); }
    shine.setAttribute("d", open(a));
  }

  // through the lens the eye meets the houses' row this much farther back along x
  const BACK = LY, lens = spring(FAV * STEP + BACK);
  const B = register(stage, (dt) => {
    let moving = stepS(lens, dt);
    drawLens(lens.x);
    for (const h of houses) { if (stepS(h.s, dt)) moving = true; drawHouse(h, h.s.x); }
    return moving;
  });
  bag.add(B.unregister);

  const O = P(0, 0, 0), kx = P(1, 0, 0)[0] - O[0];
  function aim(p) {
    let x = null;
    if (p && p[1] > 20 && p[1] < 306) { x = (p[0] - O[0]) / kx; if (x < -34 || x > X1 + 44) x = null; }
    const at = x === null ? FAV * STEP : clamp(x, 0, X1), gain = x === null ? pow * 0.4 : pow;
    lens.t = at + BACK;
    for (const h of houses) { const d = Math.abs(h.x - at) / STEP; h.s.t = 1 + gain * Math.exp(-d * d * 2.2); }
    read.textContent = x === null ? "rest" : "×" + Math.max(...houses.map((h) => h.s.t)).toFixed(1);
    B.wake();
  }
  rim.sil.classList.add("hi");
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { pow = v; }, destroy: bag.dispose };
}

hairline({
  name: "searchhouse",
  means: "A magnifier on a rail before a row of small houses: it slides to the pointer, and the house in the lens grows.",
  rules: [1, 3, 5, 6],
  range: [0.5, 0.85, 1.05],
  tour: [[123, 114], [198, 151], [273, 189], null],
  mount,
});
