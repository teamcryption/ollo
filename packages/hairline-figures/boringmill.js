/**
 * Boring mill: a long bed with a rotary table and a workpiece at its far
 * end, and a tall column at its near end carrying the headstock. The pointer
 * says where to bore: the spindle slides out of the headstock toward it on a
 * spring and stops at the work's face. At rest the spindle is a little out
 * and bright. The slider is the longest reach.
 *
 * The pattern: a continuous reach along one axis; the hit is the plane at the
 * spindle's height, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZS = 30, YS = 20, HX = 84, FACE = 48, REST = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 0, 0], [130, 40, 0], [130, 0, 0], [0, 40, 0], [104, 6, 82], [126, 34, 82], [20, 10, 46]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const disc = (x, y, r) => circ(r, 40).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  box(0, 0, 130, 40, 0, 6, 4, 2);
  put(solid(g), prism(P, front, disc(33, YS, 18), disc(33, YS, 16), 6, 12));
  box(20, 8, 46, 32, 12, 44, 3, 1.4);
  const sleeve = mk("path", { class: "sil hi" }, g), nose = mk("path", { class: "nf lo" }, g);
  box(HX, 2, 104, 38, 14, 46, 4, 1.6);
  box(104, 10, 122, 30, 6, 82, 5, 2);

  const cyl = (x0, x1, r) => { const pts = []; for (const x of [x0, x1]) for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push(P(x, YS + r * Math.cos(t), ZS + r * Math.sin(t))); } return pts; };
  const e = spring(REST);
  let last = NaN, over = false;
  function draw() {
    const x = Math.round(e.x * 10) / 10;
    if (x === last) return;
    last = x;
    const tip = HX - 8 - x;
    sleeve.setAttribute("d", poly(hull(cyl(tip, HX, 7))));
    const ring = [];
    for (let i = 0; i <= 24; i++) { const t = (i / 24) * Math.PI * 2; ring.push(P(tip + 3, YS + 7 * Math.cos(t), ZS + 7 * Math.sin(t))); }
    nose.setAttribute("d", poly(ring.filter((_, i) => i <= 6 || i >= 18)));
  }

  const B = register(stage, (dt) => { const m = stepS(e, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(v) {
    e.t = v;
    read.textContent = over ? Math.round(v * 5) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x] = unproj(C, sx, sy, ZS); over = true; aim(clamp(HX - 8 - x, 0, max)); },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST);
  return { set: (v) => { max = Math.min(v, HX - 8 - FACE); }, destroy: bag.dispose };
}

hairline({
  name: "boringmill",
  means: "A horizontal boring mill: the spindle slides out of the headstock toward the pointer, up to the face of the work.",
  rules: [1, 3, 5, 8],
  range: [14, 22, 28],
  tour: [[220, 155], [184, 140], [160, 135], null],
  mount,
});
