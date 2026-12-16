/**
 * Photostat: a copy camera on its bed, a box camera at the back, a pleated
 * bellows and a lens board with its barrel riding the bed. The pointer is
 * where the lens should stand: the board slides along the bed to the point
 * nearest it and the bellows draws out or folds behind it, pleat by pleat.
 * At rest the bellows is half out and the lens barrel is bright. The slider
 * is how quickly the board follows (a stiffer or softer spring).
 *
 * The pattern: a continuous position (a spring on the board); the hit reads
 * the pointer's screen x against the bed's axis, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 21, H = 14, BK = -30, N = 12, MIN = -14, MAX = 38, REST = 6, LR = 7, LL = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-50, -16, 0], [MAX + 3 + LL, 16, 0], [52, -16, 0], [-50, 16, 0], [-48, -16, 40], [MAX, 16, 40]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-50, -9, MAX + 12, 9, 3, 1);
  const bed = solid(g);
  put(bed, prism(P, front, br, bi, 0, 4));
  const [kr, ki] = rings(-48, -16, BK, 16, 4, 1.4);
  put(solid(g), prism(P, front, kr, ki, 4, ZC + 17));
  const bell = mk("path", { class: "sil" }, g), pleats = mk("path", { class: "nf lo" }, g);
  const board = solid(g), barrel = mk("path", { class: "sil hi" }, g), glass = mk("path", { class: "nf" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const bx = sp.x;
    if (bx === last) return;
    last = bx;
    const fr = Array.from({ length: N + 1 }, (_, i) => [BK + ((bx - BK) * i) / N, i % 2 ? H - 2.5 : H]);
    const corner = ([x, h], sy, sz) => P(x, sy * h, ZC + sz * h);
    bell.setAttribute("d", poly(hull(fr.flatMap((f) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => corner(f, a, b))))));
    let d = "";
    for (const f of fr.slice(1, -1)) d += open([corner(f, -1, 1), corner(f, 1, 1), corner(f, 1, -1)]);
    d += open(fr.map((f) => corner(f, 1, 1))) + open(fr.map((f) => corner(f, -1, 1))) + open(fr.map((f) => corner(f, 1, -1)));
    pleats.setAttribute("d", d);
    const [r, i] = rings(bx, -16, bx + 3, 16, 1.2, 0.5);
    put(board, prism(P, front, r, i, 4, ZC + 17));
    const disc = (x, rr) => circ(rr, 28).map((q) => P(x, q.u, ZC + q.v));
    barrel.setAttribute("d", poly(hull(disc(bx + 3, LR).concat(disc(bx + 3 + LL, LR)))));
    glass.setAttribute("d", poly(disc(bx + 3 + LL, LR - 1)) + poly(disc(bx + 3 + LL, LR - 3.5)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const A = P(0, 0, ZC), E = P(1, 0, ZC), top = P(-48, -16, 44)[1] - 10, bot = P(MAX, 16, 0)[1] + 10;
  function aim(p) {
    const k = p ? (p[0] - A[0]) / (E[0] - A[0]) : NaN;
    const over = p && p[1] > top && p[1] < bot && k > -56 && k < MAX + 24;
    sp.t = over ? clamp(k - 6, MIN, MAX) : REST;
    read.textContent = over ? `${Math.round(sp.t - BK)} cm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "photostat",
  means: "A photostat copy camera: the lens board slides along the bed toward the pointer and the pleated bellows draws out behind it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[235, 152], [150, 120], [275, 217], null],
  mount,
});
