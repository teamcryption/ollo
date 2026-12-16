/**
 * Kipp generator: three glass bulbs stacked on a round foot, the big lower
 * bulb, the middle bulb with a side outlet and its tap, and the funnel bulb
 * on top. The pointer's place across the figure is how far the tap opens:
 * the handle turns from across the outlet to along it, and the acid level
 * line rises into the middle bulb, on a spring. At rest the tap is shut and
 * the level, bright, stands low in the middle bulb.
 *
 * The pattern: a continuous read (spring on a level); the hit is the
 * pointer's screen x across the foot's rest box, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, ringAt, run, seg, rad,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const BULBS = [[26, 28, 21], [66, 23, 15], [105, 18, 14]], MID = BULBS[1];
const LV0 = 60, LV1 = 77, OZ = 68, REST = 0.15, UX = Math.SQRT1_2, UY = -Math.SQRT1_2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let f = null;
  const C = Cam(45, 0.5, 1.95);
  const box = [[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0], [0, 0, 126], [44 * UX, 44 * UY, OZ + 10]];
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(30, 48), circ(28, 48), 0, 4));
  const neck = (r, z0, z1) => put(solid(g), prism(P, front, circ(r, 24), circ(r - 1, 24), z0, z1));
  const bulb = ([zc, R, h]) => {
    const pts = [];
    for (let i = -7; i <= 7; i++) { const t = rad((i / 7) * 82); pts.push(...ringAt(P, circ(R * Math.cos(t), 36), zc + h * Math.sin(t))); }
    mk("path", { d: poly(hull(pts)), class: "sil" }, g);
  };
  bulb(BULBS[0]);
  neck(11, 42, 54);
  bulb(MID);
  // the side outlet: a short tube along u, with a tap handle on top
  const tube = (a, r) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2, w = r * Math.cos(t); return P(a * UX - w * UY, a * UY + w * UX, OZ + r * Math.sin(t)); });
  mk("path", { d: poly(hull(tube(22, 4).concat(tube(42, 4)))), class: "sil" }, g);
  mk("path", { d: poly(tube(42, 4)), class: "nf lo" }, g);
  const handle = mk("path", { class: "nf sil" }, g);
  const level = mk("path", { class: "nf hi" }, g);
  neck(5, 79, 93);
  bulb(BULBS[2]);
  neck(7, 117, 126);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const z = lerp(LV0, LV1, sp.x), r = MID[1] * Math.cos(Math.asin(clamp((z - MID[0]) / MID[2], -1, 1))) - 0.6;
    level.setAttribute("d", open(ringAt(P, run(circ(r, 48), front), z)));
    const a = rad(90 * sp.x), cx = 32 * UX, cy = 32 * UY, dx = Math.cos(a) * -UY + Math.sin(a) * UX, dy = Math.cos(a) * UX + Math.sin(a) * UY;
    handle.setAttribute("d", seg(P(cx - 6 * dx, cy - 6 * dy, OZ + 5), P(cx + 6 * dx, cy + 6 * dy, OZ + 5)) + seg(P(cx, cy, OZ + 4), P(cx, cy, OZ + 5)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const sc = box.map((q) => P(...q));
  const x0 = Math.min(...sc.map((q) => q[0])), x1 = Math.max(...sc.map((q) => q[0]));
  const y0 = Math.min(...sc.map((q) => q[1])) - 20, y1 = Math.max(...sc.map((q) => q[1])) + 20;
  function retarget() {
    sp.t = f === null ? REST : f;
    read.textContent = f === null ? "rest" : `${Math.round(lerp(10, 90, f))} ml`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      f = sx < x0 - 30 || sx > x1 + 30 || sy < y0 || sy > y1 ? null : clamp((sx - x0) / (x1 - x0), 0, 1);
      retarget();
    },
    leave: () => { f = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "kippgenerator",
  means: "A Kipp generator: the tap turns open and the acid level rises into the middle bulb, the farther right the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[261, 128], [150, 240], [290, 140], null],
  mount,
});
