/**
 * Storefront: a small corner shop, a cornice and two flat windows above, a
 * blank fascia, a wide display window and a glazed door below, with a planter
 * and a bench on the pavement. The striped awning rolls out of its box under
 * the fascia: its front bar follows the pointer out over the pavement, its
 * arm unfolding with it. At rest it is out a little way, bright. The slider
 * is how far it can go.
 *
 * The pattern: one continuous value followed by a spring.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 82, D = 26, TOP = 80, BASE = 3, HZ = 45, DROP = 0.4, VAL = 5, AX0 = 3, AX1 = 79, STRIPES = 8, MIN = 5, REST = 15, MAX = 42;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-6, -4, 0], [90, 76, 0], [90, -4, 0], [-6, 76, 0], [-2, -2, TOP + 5], [W + 2, -2, TOP + 5]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.6, b = 1.2) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(par);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const quad = (f, u0, z0, u1, z1) => poly(fillet([[u0, z0], [u1, z0], [u1, z1], [u0, z1]], [0.8, 0.8, 0.8, 0.8], 3).map(([u, z]) => f(u, z)));
  const onY = (u, z) => P(u, D, z), onX = (u, z) => P(W, u, z);

  box(g, -6, -4, 90, 76, 0, BASE, 4, 2);
  const shop = box(g, 0, 0, W, D, BASE, TOP);
  box(g, -2, -2, W + 2, D + 2.5, TOP, TOP + 4, 1.6, 1.4);
  // upstairs windows, the fascia, the display window and its goods, the door
  const up = (x) => quad(onY, x, 60, x + 16, 75) + seg(onY(x + 8, 60), onY(x + 8, 75));
  mk("path", { class: "nf lo", d: up(7) + up(33) + up(59) + quad(onY, 3, 48, 79, 56.5) + quad(onX, 6, 59, 20, 75) + quad(onX, 6, 12, 20, 36) + seg(onX(6, 24), onX(20, 24)) }, shop.g);
  mk("path", { class: "nf", d: quad(onY, 5, 11, 51, 39) + quad(onY, 58, BASE, 76, 39) }, shop.g);
  const vase = (x, w, h) => poly(fillet([[x - w * 0.6, 12.6], [x + w * 0.6, 12.6], [x + w, 12.6 + h * 0.55], [x + w * 0.4, 12.6 + h], [x - w * 0.4, 12.6 + h], [x - w, 12.6 + h * 0.55]], [1, 1, 3, 0.6, 0.6, 3], 4).map(([u, z]) => onY(u, z)));
  mk("path", { class: "nf lo", d: seg(onY(28, 11), onY(28, 39)) + vase(12, 4, 14) + vase(21.5, 3, 9) + vase(36, 3.4, 10) + vase(44.5, 4, 16) + quad(onY, 61, 14, 73, 36) + seg(onY(60.2, 12), onY(62.6, 12)) }, shop.g);
  // the planter by the door and the bench out on the pavement
  const blob = (x, y, z, r) => circ(r, 28).map((q) => { const [a, b] = P(x, y, z); return [a + q.u * C_S, b + q.v * C_S]; });
  const C_S = P(1, 0, 0)[0] * 1.41 - P(0, 0, 0)[0] * 1.41;
  mk("path", { class: "sil", d: poly(blob(84, 33, 18, 5)) }, g);
  box(g, 80.5, 29.5, 87.5, 36.5, BASE, 11, 1.4, 1);
  for (const x of [13, 41]) box(g, x, 61, x + 2.4, 68, BASE, 8, 0.8, 0.4);
  box(g, 10, 59.5, 46, 69.5, 8, 10, 1.6, 1);

  // the awning: its arm, the striped cloth, the scalloped valance, the box
  const arm = mk("path", { class: "nf" }, g), cloth = mk("path", { class: "sil hi" }, g), stripes = mk("path", { class: "nf lo" }, g), val = mk("path", { class: "sil hi" }, g), drops = mk("path", { class: "nf lo" }, g);
  box(g, AX0 - 1, D, AX1 + 1, D + 3, HZ - 2, HZ + 2, 1.2, 0.8);
  const out = spring(REST), PW = (AX1 - AX0) / STRIPES;
  let last = NaN;
  function draw(o) {
    if (o === last) return;
    last = o;
    const y = D + 2 + o, z = HZ - o * DROP, el = D + 2 + o * 0.62;
    arm.setAttribute("d", open([P(AX1 - 1, D, HZ - 13), P(AX1 - 1, el, HZ - 13 - o * 0.06), P(AX1 - 1, y, z)]));
    cloth.setAttribute("d", poly(fillet([P(AX0, D + 1, HZ), P(AX1, D + 1, HZ), P(AX1, y, z), P(AX0, y, z)], [1, 1, 1.5, 1.5], 3)));
    let s = "", t = "";
    for (let k = 1; k < STRIPES; k++) { s += seg(P(AX0 + k * PW, D + 1, HZ), P(AX0 + k * PW, y, z)); t += seg(P(AX0 + k * PW, y, z), P(AX0 + k * PW, y, z - VAL * 0.62)); }
    stripes.setAttribute("d", s);
    drops.setAttribute("d", t);
    const edge = [P(AX1, y, z), P(AX0, y, z)];
    for (let k = 0; k < STRIPES; k++) for (let i = 0; i <= 8; i++) edge.push(P(AX0 + (k + i / 8) * PW, y, z - VAL * (0.6 + 0.4 * Math.sin((i / 8) * Math.PI))));
    val.setAttribute("d", poly(edge));
  }
  draw(out.x);
  const B = register(stage, (dt) => { const m = stepS(out, dt); draw(out.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on a fixed level plane at the bar's middle height
  let at = null;
  function aim(y) {
    at = y;
    out.t = y === null ? REST : clamp(y - D - 2, MIN, reach);
    read.textContent = y === null ? "rest" : Math.round(out.t * 5) + " cm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: ([sx, sy]) => aim(unproj(C, sx, sy, 32)[1]), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(at); }, destroy: bag.dispose };
}

hairline({
  name: "storefront",
  means: "A shop front with a display window and a door: its striped awning rolls out over the pavement as far as the pointer.",
  rules: [1, 3, 5, 8],
  range: [26, 36, 42],
  tour: [[140, 190], [190, 160], [170, 215], null],
  mount,
});
