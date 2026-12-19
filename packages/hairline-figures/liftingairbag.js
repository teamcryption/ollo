/**
 * Lifting air bag: a square rescue air cushion lying flat under a concrete
 * block, with an inflation coupling on its near edge and the air hose curling
 * away along the ground. The pointer's place along the figure is the
 * pressure: the cushion swells into a pillow, its foot and top drawn in, its
 * waist seam out, and lifts the block with it, on a spring. At rest it holds
 * a little air, its outline bright. The slider is the top lift.
 *
 * The pattern: a continuous read (spring on a level); the hit is the
 * pointer's screen x against the figure's rest box, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const A = 30, BW = 20, BH = 24, REST = 6;

function mount({ stage, svg, read }, value) {
  let top = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  const box = [[-A, -A, 0], [A + 24, A, 0], [A, -A, 0], [-A, A, 0], [-BW, -BW, 24 + BH], [BW, BW, 24 + BH], [48, 26, 0]];
  fit(C, box, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cushion = solid(g);
  cushion.sil.classList.add("hi");
  const block = solid(g), coupling = solid(g);
  const hose = mk("path", { class: "nf sil" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const h = clamp(sp.x, 2, 26), e = h * 0.32, r = 5 + e;
    const foot = rrect(-A + e, -A + e, A - e, A - e, r, 6), mid = rrect(-A, -A, A, A, 5 + e * 0.5, 6);
    const tp = rrect(-A + e, -A + e, A - e, A - e, r, 6), inner = rrect(-A + e + 2, -A + e + 2, A - e - 2, A - e - 2, r - 2, 6);
    const pts = ringAt(P, foot, 0).concat(ringAt(P, mid, h / 2), ringAt(P, tp, h));
    put(cushion, { sil: poly(hull(pts)), crease: open(ringAt(P, run(inner, front), h)) + open(ringAt(P, run(mid, front), h / 2)) });
    const [br, bi] = rings(-BW, -BW, BW, BW, 3, 1.2);
    put(block, prism(P, front, br, bi, h, h + BH));
    const zc = h / 2, [cr, ci] = rings(A - 1, -3, A + 6, 3, 2, 0.8);
    put(coupling, prism(P, front, cr, ci, zc - 3, zc + 3));
    const curve = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, x = A + 6 + 14 * t, y = 26 * t * t, z = zc * (1 - t) * (1 - t) + 1.2;
      curve.push(P(x, y, z));
    }
    hose.setAttribute("d", open(curve));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const sc = box.map((q) => P(...q));
  const x0 = Math.min(...sc.map((q) => q[0])), x1 = Math.max(...sc.map((q) => q[0]));
  const y0 = Math.min(...sc.map((q) => q[1])) - 20, y1 = Math.max(...sc.map((q) => q[1])) + 20;
  let f = null;
  function retarget() {
    const h = f === null ? REST : 2 + f * (top - 2);
    sp.t = h;
    read.textContent = f === null ? "rest" : `${((h / 24) * 10).toFixed(1)} bar`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      f = sx < x0 - 20 || sx > x1 + 20 || sy < y0 || sy > y1 ? null : clamp((sx - x0) / (x1 - x0), 0, 1);
      retarget();
    },
    leave: () => { f = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { top = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "liftingairbag",
  means: "A rescue lifting air cushion under a concrete block: toward the pointer's side it swells and lifts the block.",
  rules: [1, 3, 5, 8],
  range: [12, 18, 24],
  tour: [[160, 150], [200, 138], [239, 200], null],
  mount,
});
