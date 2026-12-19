/**
 * Alaskan mill: a round log lying along x, its near end showing growth
 * rings, and the chainsaw mill standing across it, two upright posts, a top
 * rail riding the log, the bar running through below, and the saw's motor
 * hanging off the near post. The kerf it leaves runs along the log behind
 * it. The pointer is where along the log to cut to: the frame slides there
 * on a spring. At rest the frame stands a third of the way in, its rail
 * bright. The slider is how quickly the frame follows.
 *
 * The pattern: a continuous input (terrain's spring) on a fixed plane at the
 * log's top.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LR = 22, LZ = 24, X0 = -80, X1 = 80, YP = 31, ZB = 33, ZR = 50, REST = -25;

function tube(P, a, b, r0, r1, n = 24) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const ref = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [e[1] * ref[2] - e[2] * ref[1], e[2] * ref[0] - e[0] * ref[2], e[0] * ref[1] - e[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  return poly(hull(ring(a, r0).concat(ring(b, r1))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[X0, -YP - 4, 0], [X1, YP + 20, 0], [X1, -YP - 4, 0], [X0, YP + 20, 0], [X0, 0, ZR + 6], [X1, 0, ZR + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const back = mk("g", {}, g);
  const farPost = solid(back), farBar = mk("path", { class: "sil" }, back);
  mk("path", { class: "sil", d: tube(P, [X0, 0, LZ], [X1, 0, LZ], LR, LR, 48) }, g);
  const face = [], ringAt = (r) => poly(Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return P(X1, r * Math.cos(t), LZ + r * Math.sin(t)); }));
  face.push(ringAt(LR - 0.2));
  mk("path", { class: "nf", d: face[0] }, g);
  mk("path", { class: "nf lo", d: ringAt(15) + ringAt(8) + ringAt(2.5) }, g);
  const kerf = mk("path", { class: "nf lo" }, g);
  const fr = mk("g", {}, g);
  const nearBar = mk("path", { class: "sil" }, fr), nearPost = solid(fr), rail = solid(fr), motor = solid(fr), handle = mk("path", { class: "nf sil" }, fr);
  const xs = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const yk = Math.sqrt(LR * LR - (ZB - LZ) ** 2);

  function draw() {
    const x = xs.x;
    if (x === last) return;
    last = x;
    const post = (y0, y1) => { const [r, i] = rings(x - 3, y0, x + 3, y1, 1.5, 0.6); return prism(P, front, r, i, ZB - 3, ZR); };
    put(farPost, post(-YP - 3, -YP + 3));
    farBar.setAttribute("d", poly(hull([P(x - 3, -YP - 6, ZB), P(x + 3, -YP - 6, ZB), P(x - 3, -yk, ZB), P(x + 3, -yk, ZB), P(x - 3, -YP - 6, ZB - 1.5), P(x + 3, -YP - 6, ZB - 1.5)])));
    kerf.setAttribute("d", seg(P(X0, yk, ZB), P(x, yk, ZB)));
    nearBar.setAttribute("d", poly(hull([P(x - 3, yk, ZB), P(x + 3, yk, ZB), P(x - 3, YP + 6, ZB), P(x + 3, YP + 6, ZB), P(x - 3, yk, ZB - 1.5), P(x + 3, YP + 6, ZB - 1.5)])));
    put(nearPost, post(YP - 3, YP + 3));
    const [rr, ri] = rings(x - 4, -YP - 4, x + 4, YP + 4, 2, 0.8);
    put(rail, prism(P, front, rr, ri, ZR, ZR + 4));
    const [mr, mi] = rings(x - 9, YP + 4, x + 9, YP + 18, 4, 1.2);
    put(motor, prism(P, front, mr, mi, ZB - 10, ZB + 8));
    handle.setAttribute("d", open([P(x - 6, YP + 11, ZB + 8), P(x - 6, YP + 11, ZB + 15), P(x + 6, YP + 11, ZB + 15), P(x + 6, YP + 11, ZB + 8)]));
  }

  const B = register(stage, (dt) => { const m = stepS(xs, dt); draw(); return m; });
  bag.add(B.unregister);

  function go(x) {
    xs.t = x ?? REST;
    rail.sil.classList.add("hi");
    read.textContent = x == null ? "rest" : Math.round((x - X0) * 2) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZR);
      if (Math.abs(y) > 60 || x < X0 - 20 || x > X1 + 20) return go(null);
      go(clamp(x, X0 + 12, X1 - 12));
    },
    leave: () => go(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  go(null);
  return { set: (v) => { xs.k = 100 * v; xs.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "alaskanmill",
  means: "An Alaskan chainsaw mill: the frame slides along the log toward the pointer, cutting a slab as it goes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 120], [220, 160], [280, 190], null],
  mount,
});
