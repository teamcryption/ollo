/**
 * City hall: a long civic building with a columned, gabled porch over a wide
 * flight of steps, two storeys of windows and a clock turret on its roof. A
 * flagpole stands on the turret and one on each side of the steps. The
 * pointer picks a pole: its flag rises to the top and flies out, and the
 * others sink and droop, staggered from it. The turret goes with its flag: it
 * climbs out of its foot on the roof when picked and settles into it when
 * not. At rest it stands low, its flag bright. The slider is the stagger.
 *
 * The pattern: one of many, on tweens (cloches). The hit is the pole nearest
 * the pointer; tested where the poles
 * stand at rest.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 120, D = 40, Z0 = 4, ROOF = 41, FY = 54, CX = W / 2;
// each pole: where it stands, its foot and its top, and the flag's rest
const POLES = [
  { x: 12, y: 64, z0: Z0, z1: 68, rest: 0.55 },
  { x: CX, y: 20, z0: 88, z1: 119, rest: 0.2 },
  { x: 108, y: 64, z0: Z0, z1: 68, rest: 0.8 },
];
const FAV = 1, FH = 15, FL = 27, RISE = 24;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.74);
  fit(C, [[-5, -5, 0], [W + 5, -5, 0], [-5, 73, 0], [W + 5, 73, 0], [CX, 20, 124 + RISE]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const onY = (ring, y) => poly(ring.map((q) => P(q.u, y, q.v))), onX = (ring, x) => poly(ring.map((q) => P(x, q.u, q.v)));
  const mark = (d, cls) => mk("path", { d, class: cls }, g);

  block(-5, -5, W + 5, 73, 0, Z0, 5, 1.6);
  block(0, 0, W, D, Z0, ROOF - 3);
  // two storeys of windows on the wings and the end wall
  let win = "";
  for (const z of [10, 24]) {
    for (const x of [8, 22, 91, 105]) win += onY(rrect(x, z, x + 7, z + 9, 0.8, 3), D);
    for (const y of [7, 25]) win += onX(rrect(y, z, y + 8, z + 9, 0.8, 3), W);
  }
  mark(win, "nf");
  // the great door, behind the columns
  mark(onY(rrect(CX - 6, 12, CX + 6, 30, 1.2, 3), D) + seg(P(CX, D, 12), P(CX, D, 30)), "nf");
  block(-2, -2, W + 2, D + 2, ROOF - 3, ROOF);

  // the turret: a foot, the clock stage with a dial on each seen face, a cornice and a tapering cap
  const tw = (r, z0, z1) => block(CX - r, 20 - r, CX + r, 20 + r, z0, z1);
  tw(13, ROOF, 51);
  const turret = mk("g", {}, g), box = (r) => rings(CX - r, 20 - r, CX + r, 20 + r, 1.2, 1);
  const stage1 = solid(turret), face = mk("path", { class: "nf" }, turret), eave = solid(turret), cap = solid(turret);
  const dial = circ(6.6, 36), hands = [[0, 4.6], [3.2, -1]], sq = (r, c) => rrect(CX - r, 20 - r, CX + r, 20 + r, c, 4);
  /** The turret standing `up` above its lowest place: the stage comes up out of the foot. */
  function tower(up) {
    const c = 61 + up, t = 71 + up;
    put(stage1, prism(P, front, ...box(10), 51, t));
    put(eave, prism(P, front, ...box(12), t, t + 3));
    put(cap, { sil: poly(hull(ringAt(P, sq(10, 1), t + 3).concat(ringAt(P, sq(1.6, 0.8), t + 17)))), crease: seg(P(CX + 9.2, 29.2, t + 4), P(CX + 1.6, 21.6, t + 16)) });
    face.setAttribute("d", poly(dial.map((q) => P(CX + q.u, 30, c + q.v))) + poly(dial.map((q) => P(CX + 10, 20 + q.u, c + q.v)))
      + hands.map(([u, v]) => seg(P(CX, 30, c), P(CX + u, 30, c + v)) + seg(P(CX + 10, 20, c), P(CX + 10, 20 - u, c + v))).join(""));
  }

  // the porch: its floor, four columns, the beam and the gable, then the steps before it
  block(34, D, 86, FY, Z0, 12);
  for (const x of [39, 53, 67, 81]) {
    put(solid(g), prism(P, front, disc(x, FY - 4, 3.1), null, 12, 13.5));
    put(solid(g), prism(P, front, disc(x, FY - 4, 2.3), null, 13.5, 35));
  }
  block(34, D, 86, FY, 35, 40);
  const tri = (y, b) => [[32 + b * 2.6, 40 + b], [88 - b * 2.6, 40 + b], [CX, 56 - b * 1.2]].map(([x, z]) => P(x, y, z));
  mark(poly(hull(tri(D - 6, 0).concat(tri(FY + 1, 0)))), "sil");
  mark(poly(tri(FY + 1, 0)), "nf");
  mark(poly(tri(FY + 1, 2)), "nf lo");
  for (let i = 0; i < 4; i++) block(34, FY, 86, 67 - i * 3.2, Z0 + i * 2, Z0 + 2 + i * 2, 0.8, 0.7);

  const flags = POLES.map((p, k) => {
    const grp = k === FAV ? turret : mk("g", {}, g);
    if (k !== FAV) put(solid(grp), prism(P, front, disc(p.x, p.y, 3.4), null, Z0, Z0 + 2.5));
    const pole = solid(grp), ball = mk("path", { class: "sil" }, grp);
    return { ...p, k, pole, ball, cloth: mk("path", { class: "sil" }, grp), fold: mk("path", { class: "nf lo" }, grp), u: tween(p.rest), last: NaN };
  });

  function draw(f, u) {
    if (u === f.last) return;
    f.last = u;
    const up = f.k === FAV ? RISE * u : 0, top = f.z1 + up, [bx, by] = P(f.x, f.y, top + 1.4);
    if (f.k === FAV) tower(up);
    put(f.pole, prism(P, front, disc(f.x, f.y, 0.8, 12), null, f.z0 + up, top));
    f.ball.setAttribute("d", poly(circ(2.6, 20).map((q) => [bx + q.u, by + q.v])));
    const low = f.k === FAV ? f.z0 + FH + 2 + up : 34, z = lerp(low, top - 1, u), L = lerp(9, FL, u), sag = lerp(8, 1, u);
    const at = (t, v) => P(f.x + 0.8 + L * t, f.y + 2.6 * Math.sin(t * 6.2), z - v - sag * t * t);
    const edge = [];
    for (let i = 0; i <= 14; i++) edge.push(at(i / 14, 0));
    for (let i = 14; i >= 0; i--) edge.push(at(i / 14, FH));
    f.cloth.setAttribute("d", poly(edge));
    f.fold.setAttribute("d", [FH / 3, (2 * FH) / 3].map((v) => { let d = ""; for (let i = 0; i < 14; i++) d += seg(at(i / 14, v), at((i + 1) / 14, v)); return d; }).join(""));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const f of flags) { draw(f, tval(f.u, now)); if (!tdone(f.u, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // each pole as a fixed line on the screen; the turret's runs down to the roof
  const lines = POLES.map((p, k) => [P(p.x, p.y, k === FAV ? ROOF : p.z0), P(p.x, p.y, p.z1 + (k === FAV ? RISE * p.rest : 0))]);
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    lines.forEach(([a, b], k) => { const d = Math.hypot(sx - a[0] - 8, sy - clamp(sy, b[1], a[1])); if (d < bd) { bd = d; best = k; } });
    return bd < 62 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    flags.forEach((f, k) => {
      tset(f.u, a < 0 ? f.rest : k === a ? 1 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      f.cloth.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : (a === FAV ? 36 : 16) + " m";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cityhall",
  means: "A city hall with a columned porch and a clock turret: the flag nearest the pointer rises and flies, the turret climbing with its own.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[104, 163], [217, 75], [222, 222], null],
  mount,
});
