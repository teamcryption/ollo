/**
 * Needle telegraph: a diamond board standing on a case, five needles pivoted
 * in a row across its middle and twenty letter places marked as dots, ten
 * above the row and ten below. The pointer picks a letter place: the two
 * needles that spell it tilt to point at it, staggered from the middle of the
 * pair, and its dot is bright; the read-out gives their tilt. At rest one
 * letter is spelled. The slider is the stagger.
 *
 * The pattern: one of many (riffle), picked on the board's plane, which never
 * moves; a 700ms tween per needle for which letter.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const W = 46, H = 56, ZB = 14, ZC = ZB + H - 1, SP = 14, NL = 11, D = [12, 22, 32, 42];
const XN = [0, 1, 2, 3, 4].map((i) => (i - 2) * SP);
const LET = [];
for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (const s of [1, -1]) LET.push({ i, j, x: (XN[i] + XN[j]) / 2, z: ZC + s * D[j - i - 1] });
const FAV = LET.findIndex((l) => l.i === 1 && l.j === 3 && l.z > ZC);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-54, -12, 0], [54, 3, 0], [54, -12, 0], [-54, 3, 0], [0, 0, ZC + H], [-W, 3, ZC], [W, 3, ZC]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-54, -12, 54, 3, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, ZB));
  const dia = fillet([[0, ZC + H], [W, ZC], [0, ZC - H], [-W, ZC]], [7, 7, 7, 7], 4);
  const at = (y) => dia.map(([x, z]) => P(x, y, z));
  const board = solid(g);
  put(board, { sil: poly(hull(at(-1).concat(at(3)))), crease: poly(at(3)) });
  const dots = LET.map((l) => { const c = mk("circle", { r: 1.7, class: "dot off" }, g); place(c, P(l.x, 3.2, l.z)); return c; });
  const needles = XN.map((x, i) => {
    const el = mk("path", { class: "sil" }, g), pv = mk("circle", { r: 1.1, class: "dot m" }, g);
    place(pv, P(x, 3.8, ZC));
    return { i, x, el, tw: tween(0), drawn: NaN };
  });

  function draw(n, deg) {
    if (Math.abs(deg - n.drawn) < 0.01) return;
    n.drawn = deg;
    const a = deg * Math.PI / 180, dx = Math.sin(a), dz = Math.cos(a), w = 1.4;
    const pts = [[NL * dx, NL * dz], [-w * dz, w * dx], [-NL * dx, -NL * dz], [w * dz, -w * dx]];
    n.el.setAttribute("d", poly(fillet(pts, [0.5, 0.8, 0.5, 0.8], 3).map(([u, v]) => P(n.x + u, 3.6, ZC + v))));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const n of needles) { draw(n, tval(n.tw, now)); if (!tdone(n.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  const aim = (l, n) => { const dx = l.x - n.x, dz = l.z - ZC; return (dz > 0 ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz)) * 180 / Math.PI; };
  const o = P(0, 3, 0), ax = P(1, 3, 0), az = P(0, 3, 1);
  const a1 = ax[0] - o[0], a2 = ax[1] - o[1], b1 = az[0] - o[0], b2 = az[1] - o[1], det = a1 * b2 - a2 * b1;
  const onPlane = (sx, sy) => { const dx = sx - o[0], dy = sy - o[1]; return [(dx * b2 - dy * b1) / det, (a1 * dy - a2 * dx) / det]; };

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now(), l = LET[a < 0 ? FAV : a], mid = (l.i + l.j) / 2;
    for (const n of needles) tset(n.tw, n.i === l.i || n.i === l.j ? aim(l, n) : 0, now, Math.abs(n.i - mid) * stag);
    dots.forEach((d, k) => d.setAttribute("class", k === (a < 0 ? FAV : a) ? "dot" : "dot off"));
    read.textContent = a < 0 ? "rest" : Math.round(Math.abs(aim(l, needles[l.i]))) + "°";
    B.wake();
  }
  function hit(p) {
    const [x, z] = onPlane(p[0], p[1]);
    if (Math.abs(x) / (W + 8) + Math.abs(z - ZC) / (H + 8) > 1) return -1;
    let best = -1, bd = Infinity;
    LET.forEach((l, k) => { const d = Math.hypot(l.x - x, l.z - z); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "needletelegraph",
  means: "A five-needle telegraph: two needles tilt to point at the letter place under the pointer, and its dot lights.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[170, 89], [215, 140], [189, 50], null],
  mount,
});
