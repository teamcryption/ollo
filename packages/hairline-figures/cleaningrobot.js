/**
 * Cleaning robot: a ride-size floor scrubber robot on a tiled floor, its body
 * with a hood, a wide brush deck under its nose, a squeegee bar behind and a
 * sensor mast on top. Dust specks lie on the tiles; behind the robot runs the
 * clean stripe it has scrubbed, edged by two guides, with no specks in it.
 * The pointer is how far it should scrub: the robot drives there on a spring
 * and the stripe grows or shrinks with it. At rest it is part way along, its
 * sensor bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim along one axis; the hit is on the floor's
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const X0 = -80, X1 = 80, Y0 = -48, Y1 = 48, T = 16, W = 13, START = -72, XMIN = -40, XMAX = 52, REST = 2;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[X0, Y0, -4], [X1, Y1, -4], [X0, Y1, -4], [X1, Y0, -4], [XMAX, 0, 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the floor: a slab with its tile joints
  put(solid(g), prism(P, front, rrect(X0, Y0, X1, Y1, 6, 6), rrect(X0 + 1.5, Y0 + 1.5, X1 - 1.5, Y1 - 1.5, 4.5, 6), -4, 0));
  let joints = "";
  for (let x = X0 + T; x < X1; x += T) joints += seg(P(x, Y0 + 1.5, 0), P(x, Y1 - 1.5, 0));
  for (let y = Y0 + T; y < Y1; y += T) joints += seg(P(X0 + 1.5, y, 0), P(X1 - 1.5, y, 0));
  mk("path", { class: "nf lo", d: joints }, g);
  // dust specks, a fixed scatter; those inside the stripe hide as it is cleaned
  const specks = [];
  for (let k = 0; k < 70; k++) {
    const x = X0 + 6 + ((k * 37.3) % 148), y = Y0 + 6 + ((k * 23.7 + (k % 5) * 9) % 84);
    const el = flatDot(g, C, 0.9, "dot off"); place(el, P(x, y, 0.1));
    specks.push({ x, y, el, on: true });
  }
  const guides = mk("path", { class: "nf dash" }, g);
  // the robot: squeegee, body, hood, brush deck, mast
  const squee = solid(g), body = solid(g), hood = solid(g), deck = solid(g), mast = solid(g);
  const sensor = mk("path", { class: "nf hi" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw(x) {
    if (x === last) return;
    last = x;
    const end = x - 22;
    guides.setAttribute("d", seg(P(START, -W, 0.1), P(end, -W, 0.1)) + seg(P(START, W, 0.1), P(end, W, 0.1)) + seg(P(START, -W, 0.1), P(START, W, 0.1)));
    for (const s of specks) {
      const on = !(Math.abs(s.y) < W && s.x > START && s.x < x + 18);
      if (on !== s.on) { s.on = on; if (on) guides.before(s.el); else s.el.remove(); }
    }
    let [o, i] = rings(x - 24, -W, x - 20, W, 1.5, 0.6); put(squee, prism(P, front, o, i, 0, 4));
    [o, i] = rings(x - 20, -11, x + 10, 11, 6, 1.6); put(body, prism(P, front, o, i, 2, 20));
    [o, i] = rings(x - 18, -9, x + 2, 9, 5, 1.4); put(hood, prism(P, front, o, i, 20, 25));
    [o, i] = rings(x + 8, -W - 1, x + 18, W + 1, 4, 1.2); put(deck, prism(P, front, o, i, 0, 7));
    put(mast, prism(P, front, disc(x - 12, 0, 1.6, 14), null, 25, 34));
    sensor.setAttribute("d", prism(P, front, disc(x - 12, 0, 4, 24), disc(x - 12, 0, 3, 24), 34, 37).sil);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function aim(x) {
    sp.t = x == null ? REST : clamp(x, XMIN, XMAX);
    read.textContent = x == null ? "rest" : Math.round((sp.t - 22 - START) * 2 * W / 100) + " m²";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); aim(y > Y0 && y < Y1 && x > X0 && x < X1 ? x : null); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cleaningrobot",
  means: "A floor scrubber robot on dusty tiles: it drives to where the pointer is, leaving a clean stripe behind it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[180, 150], [264, 191], [300, 210], null],
  mount,
});
