/**
 * Holystone: a block of sandstone on a planked deck, a long push pole set in
 * the socket on its top with a T grip. The pointer is where the stroke goes:
 * the stone scrubs along the deck toward it on a spring, the pole riding with
 * it, and every turn of direction counts a stroke. At rest it sits left of
 * centre on its sanded trail. The slider is how quickly the stone follows.
 *
 * The pattern: a continuous position (terrain's spring, on one axis); the hit
 * is on the deck's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const L = 74, W = 34, DZ = 4, SX = 46, SH = 12, REST = -16, PL = 52;
const DIR = [0, -0.62, 0.78];

function tube(P, a, d, r, l0, l1, n = 18) {
  const ref = Math.abs(d[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
  let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (o) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => a[j] + d[j] * o + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  return poly(hull(ring(l0).concat(ring(l1))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  const top = (x) => [x + DIR[0] * PL, DIR[1] * PL, SH + DIR[2] * PL];
  fit(C, [[-L, -W, -DZ], [L, W, -DZ], [L, -W, -DZ], [-L, W, -DZ], top(SX), top(-SX), [-SX - 12, top(0)[1], top(0)[2]], [SX + 12, top(0)[1], top(0)[2]]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [dr, di] = rings(-L, -W, L, W, 4, 1.4);
  put(solid(g), prism(P, front, dr, di, -DZ, 0));
  // plank seams, staggered butt joints, and the treenails
  const seams = [];
  for (let k = 1; k < 6; k++) { const y = -W + (k * 2 * W) / 6; seams.push(seg(P(-L + 2, y, 0), P(L - 2, y, 0))); }
  for (let k = 0; k < 6; k++) {
    const y0 = -W + (k * 2 * W) / 6, y1 = y0 + (2 * W) / 6, bx = k % 2 ? -26 : 30;
    seams.push(seg(P(bx, y0, 0), P(bx, y1, 0)));
    for (const x of [bx - 3, bx + 3]) place(flatDot(g, C, 0.9, "dot off"), P(x, (y0 + y1) / 2, 0));
  }
  mk("path", { class: "nf lo", d: seams.join("") }, g);
  mk("path", { class: "nf dash", d: seg(P(-SX - 10, 0, 0), P(SX + 10, 0, 0)) }, g);
  const stone = solid(g), sock = mk("path", { class: "nf lo" }, g);
  const pole = mk("path", { class: "sil" }, g), grip = mk("path", { class: "sil" }, g);
  stone.sil.classList.add("hi");
  const [sr, si] = rings(-13, -10, 13, 10, 3.5, 1.4);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false, strokes = 0, lastT = REST, dir = 0;

  function draw() {
    const x = sp.x;
    if (Math.abs(x - drawn) < 1e-3) return;
    drawn = x;
    const sh = (r) => r.map((q) => ({ ...q, u: q.u + x }));
    put(stone, prism(P, front, sh(sr), sh(si), 0, SH));
    sock.setAttribute("d", poly(circ(2.6, 16).map((q) => P(x + q.u, q.v, SH))));
    pole.setAttribute("d", tube(P, [x, 0, SH], DIR, 1.5, -1, PL));
    grip.setAttribute("d", tube(P, top(x), [1, 0, 0], 1.6, -9, 9));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(t) {
    if (over) {
      const d = Math.sign(t - lastT);
      if (Math.abs(t - lastT) > 1.5 && d !== dir) { dir = d; strokes++; }
      if (Math.abs(t - lastT) > 1.5) lastT = t;
      sp.t = t;
      read.textContent = strokes + (strokes === 1 ? " stroke" : " strokes");
    } else { sp.t = REST; read.textContent = "rest"; }
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) < L + 24 && Math.abs(y) < W + 30;
      retarget(clamp(x, -SX, SX));
    },
    leave: () => { over = false; retarget(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(REST);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "holystone",
  means: "A holystone on a planked deck: the stone scrubs along the deck toward the pointer, and each turn counts a stroke.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 190], [241, 207], [300, 222], null],
  mount,
});
