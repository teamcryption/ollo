/**
 * Galvanometer: a centre-zero meter. A low case carries a dial plate standing
 * upright with a fan of scale ticks, a needle on a pivot, and two terminal
 * posts in front. The pointer's place left or right of the dial is the
 * current: the needle swings toward it on a spring. At rest the needle leans
 * a little right, bright. The slider is the full-scale swing.
 *
 * The pattern: a continuous read (spring on an angle); the hit is the
 * pointer's screen x against the pivot's rest point, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, seg, rad,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const W = 44, D = 16, HB = 12, YF = 0, YB = -3, PZ = HB + 10, LN = 33, TOP = HB + 52, REST = 14;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let swing = value, f = null;
  const C = Cam(45, 0.5, 2.4);
  const box = [[-W, -D, 0], [W, D, 0], [W, -D, 0], [-W, D, 0], [-38, YB, TOP], [38, YF, TOP]];
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-W, -D, W, D, 7, 2);
  put(solid(g), prism(P, front, br, bi, 0, HB));
  // the dial plate: a rounded slab standing in x-z, its face toward the viewer
  const plate = rrect(-38, HB, 38, TOP, 16, 8);
  const at = (y) => plate.map((q) => P(q.u, y, q.v));
  const ps = solid(g);
  put(ps, { sil: poly(hull(at(YB).concat(at(YF)))), crease: poly(at(YF)) });
  ps.cr.classList.add("nf");
  // the scale: a fan of ticks round the pivot, a longer one at zero
  let ticks = "";
  for (let a = -60; a <= 60; a += 12) {
    const t = rad(a), r0 = a === 0 ? 33 : 36;
    ticks += seg(P(r0 * Math.sin(t), YF + 0.3, PZ + r0 * Math.cos(t)), P(39 * Math.sin(t), YF + 0.3, PZ + 39 * Math.cos(t)));
  }
  mk("path", { d: ticks, class: "nf lo" }, g);
  const needle = mk("path", { class: "nf hi" }, g);
  mk("path", { d: poly(circ(3, 16).map((q) => P(q.u, YF + 0.4, PZ + q.v))) }, g);
  // two terminal posts on the case's front
  for (const x of [-28, 28]) put(solid(g), prism(P, front, disc(x, 9, 3.6), disc(x, 9, 2.4), HB, HB + 6));

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const t = rad(sp.x);
    needle.setAttribute("d", seg(P(-6 * Math.sin(t), YF + 0.4, PZ - 6 * Math.cos(t)), P(LN * Math.sin(t), YF + 0.4, PZ + LN * Math.cos(t))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const pv = P(0, YF, PZ), sc = box.map((q) => P(...q));
  const x0 = Math.min(...sc.map((q) => q[0])) - 20, x1 = Math.max(...sc.map((q) => q[0])) + 20;
  const y0 = Math.min(...sc.map((q) => q[1])) - 20, y1 = Math.max(...sc.map((q) => q[1])) + 20;
  function retarget() {
    sp.t = f === null ? REST : f * swing;
    read.textContent = f === null ? "rest" : `${Math.round(f * 50)} µA`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      f = sx < x0 || sx > x1 || sy < y0 || sy > y1 ? null : clamp((sx - pv[0]) / 110, -1, 1);
      retarget();
    },
    leave: () => { f = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { swing = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "galvanometer",
  means: "A centre-zero galvanometer: the needle swings across the scale toward the side the pointer is on.",
  rules: [1, 3, 5, 8],
  range: [30, 50, 60],
  tour: [[258, 191], [140, 196], [212, 150], null],
  mount,
});
