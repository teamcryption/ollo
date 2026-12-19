/**
 * Stocking frame: a knitting frame, a bench on two trestles with two posts
 * and a rail at the back, a needle bed with a row of hooked needles across
 * the bench, and a round presser bar on two arms hinged at the posts. The
 * nearer the pointer comes to the needles, the further the presser bar
 * swings down onto them, on a spring; the read-out gives its angle. At rest
 * the bar is raised and the needles are bright. The slider is how far the
 * bar may swing.
 *
 * The pattern: a continuous lift (terrain's spring, on one angle); the hit is
 * on the fixed plane of the bench top.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 80, W = 40, BT = 26, HY = 6, HZ = 46, AR = 24, REST = -38, DOWN = 31, N = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[0, 0, 0], [X1, W, 0], [X1, 0, 0], [0, W, 0], [0, 0, 64], [X1, 0, 64], [0, HY + AR, HZ + 8]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(1, 4, 7, W - 4, 2, 0.8, 0, BT - 4);
  box(X1 - 7, 4, X1 - 1, W - 4, 2, 0.8, 0, BT - 4);
  box(0, 0, X1, W, 3, 1.2, BT - 4, BT);
  box(1, 1, 7, 7, 2, 0.8, BT, 64);
  box(X1 - 7, 1, X1 - 1, 7, 2, 0.8, BT, 64);
  box(0, 1, X1, 7, 2, 0.8, 58, 64);
  box(8, 14, X1 - 8, 22, 2, 0.8, BT, BT + 4);
  // the needles: a row of hooked wires lying forward from the bed
  let nd = "";
  for (let k = 0; k < N; k++) {
    const x = 11 + k * ((X1 - 22) / (N - 1));
    nd += open([P(x, 22, BT + 3), P(x, 33, BT + 3), P(x, 35, BT + 4.5), P(x, 33.5, BT + 5.5)]);
  }
  const needles = mk("path", { class: "nf", d: nd }, g);

  const arms = mk("path", { class: "nf" }, g), bar = solid(g);
  const sp = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const a = rad(deg), y = HY + AR * Math.cos(a), z = HZ - AR * Math.sin(a);
    const end = (x) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(x, y + 2.4 * Math.cos(t), z + 2.4 * Math.sin(t)); });
    bar.sil.setAttribute("d", poly(hull(end(7).concat(end(X1 - 7)))));
    bar.cr.setAttribute("d", seg(P(9, y + 1.4, z + 1.6), P(X1 - 9, y + 1.4, z + 1.6)));
    arms.setAttribute("d", seg(P(5, HY, HZ), P(5, y, z)) + seg(P(X1 - 5, HY, HZ), P(X1 - 5, y, z)));
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the bench top, which never moves; nearer the needles swings further
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, BT);
    if (x < -10 || x > X1 + 10 || y < -16 || y > W + 16) return -1;
    return clamp(1 - Math.abs(y - 28) / 34, 0.15, 1);
  }

  let act = -2;
  function setActive(t) {
    if (t === act) return;
    act = t;
    const deg = t < 0 ? REST : Math.round(lerp(REST, DOWN, t * reach));
    sp.t = deg;
    bar.sil.classList.toggle("hi", t >= 0);
    needles.classList.toggle("hi", t < 0);
    read.textContent = t < 0 ? "rest" : deg + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; const t = act; act = -2; setActive(t); }, destroy: bag.dispose };
}

hairline({
  name: "stockingframe",
  means: "A stocking frame: the nearer the pointer comes to the row of needles, the further the presser bar swings down onto them.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[187, 187], [130, 200], [260, 165], null],
  mount,
});
