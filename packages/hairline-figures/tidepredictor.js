/**
 * Tide predictor: a cabinet with a crank on its side, a paper board on its
 * lid and a pen riding a post in front of it. The pointer's place across the
 * machine is how far the crank has turned: the crank follows on its spring,
 * the pen rises and falls with the tide, and the curve it drew runs behind it
 * on the paper. At rest the pen stands high, bright. The slider is how stiff
 * the crank's spring is.
 *
 * The pattern: a continuous input on a spring; the hit is the machine's rest
 * box on screen, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 30, PX = 14, ZL = 36, AMP = 10, REST = 1.1, TURN = Math.PI * 3, CK = [-14, 18, 15], L = 10;
const penZ = (th) => ZL + AMP * (1 + Math.sin(th) * 0.8 + 0.2 * Math.sin(th * 2.3));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  const box = [[-34, -18, 0], [34, 18, 0], [34, -18, 0], [-34, 18, 0], [-30, -14, 66], [30, -14, 66], [CK[0], 26, CK[2] - L]];
  fit(C, box, 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [cr, ci] = rings(-34, -18, 34, 18, 5, 1.8);
  put(solid(g), prism(P, front, cr, ci, 0, TOP));
  const [pr, pi] = rings(-30, -15, 30, -11, 1.4, 0.6);
  put(solid(g), prism(P, front, pr, pi, TOP, 64));
  const curve = mk("path", { class: "nf lo" }, g);
  put(solid(g), prism(P, front, ...rings(PX - 2, -9, PX + 2, -5, 1.6, 0.6), TOP, 66));
  const pen = solid(g);
  // the crank on the near side: hub, arm and handle
  const hub = mk("path", { class: "nf" }, g), arm = mk("path", { class: "nf" }, g), knob = mk("path", {}, g);
  const vring = (x, y, z, r, n = 16) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t)); });
  hub.setAttribute("d", poly(vring(CK[0], CK[1] + 0.3, CK[2], 3.2)));
  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(th.x - drawn) < 1e-4) return;
    drawn = th.x;
    const z = penZ(th.x), cpts = [];
    for (let x = -28; x <= PX - 3; x += 1.5) cpts.push(P(x, -11.1, penZ(th.x - (PX - 3 - x) * 0.13) + 3));
    curve.setAttribute("d", open(cpts));
    put(pen, prism(P, front, ...rings(PX - 5, -11, PX + 5, -3, 1.8, 0.8), z, z + 6));
    const ex = CK[0] + L * Math.cos(th.x), ez = CK[2] + L * Math.sin(th.x);
    arm.setAttribute("d", seg(P(CK[0], CK[1] + 0.6, CK[2]), P(ex, CK[1] + 0.6, ez)));
    knob.setAttribute("d", poly(hull(vring(ex, CK[1] + 0.6, ez, 1.8, 12).concat(vring(ex, CK[1] + 7, ez, 1.8, 12)))));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  const sc = box.map((q) => P(...q));
  const X0 = Math.min(...sc.map((q) => q[0])), X1 = Math.max(...sc.map((q) => q[0]));
  const Y0 = Math.min(...sc.map((q) => q[1])), Y1 = Math.max(...sc.map((q) => q[1]));
  let over = null;
  function retarget() {
    th.t = over == null ? REST : REST + over * TURN;
    pen.sil.classList.add("hi");
    read.textContent = over == null ? "rest" : ((penZ(th.t) - ZL) / (2 * AMP) * 4).toFixed(1) + " m";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      over = sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10 ? null : clamp((sx - X0) / (X1 - X0), 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "tidepredictor",
  means: "A tide-predicting machine: the pointer turns the crank, and the pen on its post rises and falls, drawing the tide on the paper.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[115, 213], [234, 121], [285, 239], null],
  mount,
});
