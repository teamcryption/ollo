/**
 * Follow-me car: a small airport car, low body, a tapered cabin and a sign
 * board folded on its roof, hinged at the rear edge, three lamps on its face.
 * The pointer's place along the car flips the board up to face the aircraft
 * behind, the further back the higher, and its lamps light as it stands. At
 * rest the board lies a little raised, bright, its lamps dark. The slider is
 * how far the board may stand.
 *
 * The pattern: one part answering where the pointer stands (spring).
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, ringAt, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 72, W = 32, Z0 = 6, ZB = 19, ZR = 31, HX = 49, BL = 22, Y0 = 6, Y1 = W - 6, REST = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[-2, -2, 0], [L + 2, W + 2, 0], [L + 2, -2, 0], [-2, W + 2, 0], [HX, Y0, ZR + BL + 2], [HX, Y1, ZR + BL + 2], [HX - BL, Y0, ZR + 4]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (cx, y, r) => {
    const pts = [];
    for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push(P(cx + r * Math.cos(t), y, 7 + r * Math.sin(t))); }
    return poly(pts);
  };

  // far wheels, body, cabin (a top smaller than its foot), windows
  for (const cx of [14, 58]) mk("path", { d: wheel(cx, 0, 7), class: "lo" }, g);
  const [bR, bI] = rings(0, 0, L, W, 7, 1.6);
  put(solid(g), prism(P, front, bR, bI, Z0, ZB));
  mk("path", { d: open([P(7, W, 13), P(L - 7, W, 13)]), class: "nf lo" }, g);
  const foot = rrect(12, 1.5, 56, W - 1.5, 5, 6), top = rrect(20, 4, 51, W - 4, 4, 6), inner = rrect(21.2, 5.2, 49.8, W - 5.2, 2.8, 6);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, ZB).concat(ringAt(P, top, ZR)))), crease: open(ringAt(P, run(inner, front), ZR)) });
  const win = (x0, x1) => poly(fillet([P(x0, W - 2.2, ZB + 2.5), P(x1, W - 2.2, ZB + 2.5), P(x1 - 3, W - 3.6, ZR - 2.5), P(x0 + 3, W - 3.6, ZR - 2.5)], [1, 1, 1, 1]));
  mk("path", { d: win(17, 33) + win(36, 51), class: "nf lo" }, g);

  // the board: a plate hinged along y at (HX, ZR), lamps on its upper face
  const board = mk("path", { class: "sil" }, g);
  const face = mk("path", { class: "nf lo" }, g);
  const lamps = [0, 1, 2].map(() => mk("circle", { r: 1.9, class: "dot off" }, g));
  for (const cx of [14, 58]) {
    mk("path", { d: wheel(cx, W, 7), class: "sil" }, g);
    mk("path", { d: wheel(cx, W, 2.6), class: "nf lo" }, g);
  }
  board.classList.add("hi");

  const ang = spring(REST);
  let last = NaN, lit = "";
  function at(a, u, y, t) {
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    return P(HX - u * c + t * s, y, ZR + 0.6 + u * s + t * c);
  }
  function draw(a) {
    if (a === last) return;
    last = a;
    const pts = [];
    for (const u of [0, BL]) for (const y of [Y0, Y1]) for (const t of [0, 1.6]) pts.push(at(a, u, y, t));
    const h = hull(pts);
    board.setAttribute("d", poly(fillet(h, h.map(() => 1.6))));
    face.setAttribute("d", poly(fillet([at(a, 2.5, Y0 + 2.5, 1.6), at(a, BL - 2.5, Y0 + 2.5, 1.6), at(a, BL - 2.5, Y1 - 2.5, 1.6), at(a, 2.5, Y1 - 2.5, 1.6)], [1.2, 1.2, 1.2, 1.2])));
    lamps.forEach((el, k) => { const q = at(a, BL * 0.55, Y0 + 5 + k * ((Y1 - Y0 - 10) / 2), 1.6); el.setAttribute("cx", q[0]); el.setAttribute("cy", q[1]); });
    const cls = a > 60 ? "dot" : a > 32 ? "dot m" : "dot off";
    if (cls !== lit) { lit = cls; lamps.forEach((el) => el.setAttribute("class", cls)); }
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);
  draw(REST);

  // the hit: the pointer on the ground plane, along the car's length
  let on = false, cur = 0;
  function setUp(t) {
    on = t !== null; cur = on ? t : 0;
    ang.t = on ? REST + t * (maxA - REST) : REST;
    read.textContent = on ? Math.round((ang.t / 90) * 100) + "%" : "rest";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -30 || x > L + 40 || y < -45 || y > W + 30) return setUp(null);
    setUp(clamp((x + 10) / (L + 10), 0, 1));
  }
  setUp(null);
  bag.add(pointer(stage, { move, leave: () => setUp(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; if (on) setUp(cur); }, destroy: bag.dispose };
}

hairline({
  name: "followme",
  means: "An airport follow-me car whose roof sign board flips up and lights its lamps as the pointer moves toward the rear.",
  rules: [1, 3, 5, 8],
  range: [45, 90, 90],
  tour: [[140, 170], [200, 175], [256, 183], null],
  mount,
});
