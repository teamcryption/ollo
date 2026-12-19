/**
 * Hub borer: a wheelwright's bench machine. A barrel-shaped wagon hub, its
 * spoke mortises cut round the middle, lies in a cradle at the far end; an
 * auger on a sliding carriage runs along the bench at it, fed by a crank. The
 * pointer is where the bit's tip should be: the carriage slides on a spring,
 * the crank turns with the feed, and the bit sinks into the bore. At rest the
 * bit has just bitten and the crank grip is bright. The slider is how quickly
 * the carriage follows.
 *
 * The pattern: a continuous aim along one axis (terrain's spring); the hit is
 * on the fixed plane through the bore's axis.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZA = 24, HX = 40, REST = 36, LO = 16, HI = 46;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[0, -13, 0], [120, 13, 0], [0, 13, 0], [120, -13, 0], [20, 0, ZA + 15], [110, 0, ZA + 14]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const circX = (x, r, cy = 0, cz = ZA, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, cy + r * Math.cos(t), cz + r * Math.sin(t)); });

  // the bench, the carriage rails, the cradle
  const [br, bi] = rings(0, -13, 120, 13, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 8));
  mk("path", { class: "nf lo", d: seg(P(44, -5, 8), P(118, -5, 8)) + seg(P(44, 5, 8), P(118, 5, 8)) }, g);
  const [cr, ci] = rings(10, -9, 36, 9, 2, 0.8);
  put(solid(g), prism(P, front, cr, ci, 8, 12));
  // the hub: a barrel, its end crease, the spoke mortises, the bore
  mk("path", { class: "sil", d: poly(hull([[6, 11], [12, 14], [34, 14], [HX, 11]].flatMap(([x, r]) => circX(x, r)))) }, g);
  let marks = poly(circX(HX, 8.5)) + open([12, 34].map((x) => P(x, 14 * Math.cos(1.2), ZA + 14 * Math.sin(1.2))));
  for (const deg of [8, 52, 96]) {
    const f = (x, a) => P(x, 14 * Math.cos(a), ZA + 14 * Math.sin(a)), a = (deg * Math.PI) / 180;
    marks += poly([f(20, a - 0.12), f(26, a - 0.12), f(26, a + 0.12), f(20, a + 0.12)]);
  }
  mk("path", { class: "nf lo", d: marks }, g);
  const bore = mk("path", { class: "nf", d: poly(circX(HX, 3.4)) }, g);
  // the auger: bit, shaft, carriage and collar, crank
  const bit = mk("path", { class: "sil" }, g), flutes = mk("path", { class: "nf lo" }, g);
  const shaft = mk("path", { class: "sil" }, g);
  const block = solid(g), collar = mk("path", { class: "sil" }, g);
  const arm = mk("path", { class: "nf sil" }, g), boss = mk("path", { class: "sil" }, g), grip = mk("path", { class: "sil" }, g);

  const xt = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const x0 = Math.max(HX, t), x1 = t + 22;
    bit.setAttribute("d", poly(hull(circX(x0, 2.8).concat(circX(x1, 2.8)))));
    let fl = "";
    for (let s = t; s < x1 - 1; s += 4) {
      const pts = [];
      for (let k = 0; k <= 8; k++) { const a = -0.3 + (k / 8) * 2.2, x = s + (k / 8) * 3; if (x >= x0) pts.push(P(x, 2.8 * Math.cos(a), ZA + 2.8 * Math.sin(a))); }
      if (pts.length > 1) fl += open(pts);
    }
    flutes.setAttribute("d", fl);
    const xe = t + 64;
    shaft.setAttribute("d", poly(hull(circX(x1, 1.7, 0, ZA, 12).concat(circX(xe, 1.7, 0, ZA, 12)))));
    const [r, i] = rings(t + 40, -7, t + 50, 7, 2, 0.8);
    put(block, prism(P, front, r, i, 8, ZA - 5));
    collar.setAttribute("d", poly(hull(circX(t + 41, 5.2).concat(circX(t + 49, 5.2)))));
    const th = 2.2 + (HI - t) * 0.32, ey = 12 * Math.cos(th), ez = ZA + 12 * Math.sin(th);
    arm.setAttribute("d", seg(P(xe, 0, ZA), P(xe, ey, ez)));
    boss.setAttribute("d", poly(circX(xe, 2.6, 0, ZA, 16)));
    grip.setAttribute("d", poly(hull(circX(xe, 2.2, ey, ez, 14).concat(circX(xe + 8, 2.2, ey, ez, 14)))));
  }

  const B = register(stage, (dt) => { const m = stepS(xt, dt); draw(xt.x); return m; });
  bag.add(B.unregister);

  function aim(x) {
    xt.t = x === null ? REST : x;
    grip.classList.toggle("hi", x === null);
    bit.classList.toggle("hi", x !== null);
    read.textContent = x === null ? "rest" : Math.max(0, Math.round((HX - x) * 4)) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZA);
      aim(x < -10 || x > 130 || Math.abs(y) > 30 ? null : clamp(x, LO, HI));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { xt.k = 100 * v; xt.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "hubborer",
  means: "A hub boring machine: the auger's carriage slides toward the pointer, the crank turns, and the bit sinks into the hub.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[171, 129], [146, 116], [128, 107], null],
  mount,
});
