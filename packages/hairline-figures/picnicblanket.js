/**
 * Picnic blanket: a checked blanket half unrolled on a patch of grass, its
 * roll lying across it, and a wicker basket with two flaps and a handle
 * behind. The pointer along the blanket sets how far it unrolls: the roll
 * follows and thins, and near the far end the basket's flaps lift open. At
 * rest the blanket is half out, its roll bright.
 *
 * The pattern: one value along an axis (a spring on where the pointer is).
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 100, W = 54, U0 = 0.5, BX0 = 58, BX1 = 92, BY0 = -34, BY1 = -10, BZ = 16, BM = (BY0 + BY1) / 2;

function mount({ stage, svg, read }) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-14, -40, 0], [L + 14, W + 12, 0], [L + 14, -40, 0], [-14, W + 12, 0], [BX1, BM, BZ + 16]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the grass: a soft lawn shape under everything
  const [lr, li] = rings(-14, -40, L + 14, W + 12, 22, 2);
  put(solid(g), prism(P, front, lr, li, -3, 0));

  // the basket: woven body, a back flap, the handle, a front flap
  const [br, bi] = rings(BX0, BY0, BX1, BY1, 3, 1.2);
  const body = solid(g);
  put(body, prism(P, front, br, bi, 0, BZ));
  let weave = "";
  for (const z of [4, 8, 12]) weave += seg(P(BX0 + 1, BY1, z), P(BX1 - 1, BY1, z));
  mk("path", { d: weave, class: "nf lo" }, body.g);
  const back = mk("path", { class: "sil" }, g);
  const handle = mk("path", { class: "nf" }, g);
  const hp = [];
  for (let i = 0; i <= 16; i++) { const t = (i / 16) * Math.PI; hp.push(P(BX0 + 6 + (BX1 - BX0 - 12) * (1 - Math.cos(t)) / 2, BM, BZ + 14 * Math.sin(t))); }
  handle.setAttribute("d", open(hp));
  const frontFlap = mk("path", { class: "sil" }, g);

  // the blanket, its checks and the roll
  const blanket = mk("path", { class: "sil" }, g), checks = mk("path", { class: "nf lo" }, g), roll = mk("path", { class: "sil" }, g), rollEnd = mk("path", { class: "nf lo" }, g);
  const u = spring(U0);
  let last = NaN;

  function flap(y0, y1, a) {
    const dy = y1 - y0, c = Math.cos(a), s = Math.sin(a), yf = y0 + dy * c, zf = BZ + Math.abs(dy) * s;
    return poly([P(BX0, y0, BZ), P(BX1, y0, BZ), P(BX1, yf, zf), P(BX0, yf, zf)]);
  }
  function draw() {
    const v = u.x;
    if (v === last) return;
    last = v;
    const xr = v * L, r = 3 + 7 * Math.sqrt(1 - v);
    blanket.setAttribute("d", poly([[0, 0], [xr, 0], [xr, W], [0, W]].map(([x, y]) => P(x, y, 0.4))));
    let d = "";
    for (let x = 10; x < xr - 2; x += 10) d += seg(P(x, 0, 0.4), P(x, W, 0.4));
    for (let y = 9; y < W; y += 9) d += seg(P(0, y, 0.4), P(Math.max(0, xr - 1), y, 0.4));
    checks.setAttribute("d", d);
    const circle = (y) => Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(xr + r * Math.cos(t), y, r + r * Math.sin(t)); });
    roll.setAttribute("d", poly(hull(circle(-1).concat(circle(W + 1)))));
    const inner = Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(xr + r * 0.45 * Math.cos(t), W + 1, r + r * 0.45 * Math.sin(t)); });
    rollEnd.setAttribute("d", poly(circle(W + 1)) + poly(inner));
    const a = rad(75) * clamp((v - 0.62) / 0.38, 0, 1);
    back.setAttribute("d", flap(BM, BY0, a));
    frontFlap.setAttribute("d", flap(BM, BY1, a));
  }

  const B = register(stage, (dt) => { const m = stepS(u, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(over) {
    u.t = over == null ? U0 : over;
    roll.classList.toggle("hi", over == null);
    blanket.classList.toggle("hi", over != null);
    read.textContent = over == null ? "rest" : Math.round(over * 100) + "%";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -10 || x > L + 10 || y < -4 || y > W + 6) return set(null);
    set(clamp(x / L, 0.1, 1));
  }
  set(null);
  draw();
  bag.add(pointer(stage, { move, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: () => {}, destroy: bag.dispose };
}

hairline({
  name: "picnicblanket",
  means: "A checked blanket on a lawn: the pointer along it unrolls the blanket that far, and near the end the basket opens.",
  rules: [1, 3, 5, 6],
  range: [0, 1, 1],
  tour: [[150, 170], [210, 200], [260, 190], null],
  mount,
});
