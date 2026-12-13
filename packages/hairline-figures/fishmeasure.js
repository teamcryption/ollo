/**
 * Fish measuring board: a long board with a back wall, a fixed head stop at one
 * end, a ruler of ticks along its front edge and a hanging hole at the tail. The
 * pointer is where the fish's tail ends: the sliding nose stop runs along the
 * ruler toward it on a spring, and the read-out gives the length in cm. At rest
 * the slider sits part-way down and the head stop is bright. The slider is how
 * quickly the stop follows (a stiffer or softer spring).
 *
 * The pattern: a continuous position (a spring on x); the hit is on the board's
 * top plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, ringAt, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const X0 = -72, X1 = 72, Y0 = -16, Y1 = 16, T = 4, HEAD = -64, REST = 26, UNIT = 0.5;
const SMIN = HEAD + 10, SMAX = X1 - 8;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X0, Y1, 0], [X1, Y0, 0], [X0, Y0, T + 16], [X1, Y0, T + 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(X0, Y0, X1, Y1, 5, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, T));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(X1 - 7, 2, 2.6), T)) }, g);
  // the back wall, then the ruler on the board's top
  const [wr, wi] = rings(X0 + 1, Y0, X1 - 1, Y0 + 4, 1.5, 0.7);
  put(solid(g), prism(P, front, wr, wi, T, T + 10));
  let ticks = "";
  for (let x = HEAD, i = 0; x <= X1 - 4; x += 4, i++) {
    const long = i % 5 === 0;
    ticks += seg(P(x, Y1 - 2, T), P(x, Y1 - (long ? 11 : 6), T));
    if (long && i > 0) place(flatDot(g, C, 0.9, "dot off"), P(x, Y1 - 14, T));
  }
  mk("path", { class: "nf lo", d: ticks }, g);
  // the fixed head stop, then the sliding nose stop with its grip knob
  const head = solid(g);
  const [hr, hi] = rings(X0 + 1, Y0 + 4, HEAD, Y1, 1.4, 0.6);
  put(head, prism(P, front, hr, hi, T, T + 16));
  const slide = solid(g), knob = solid(g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;
  function draw() {
    const s = sp.x;
    if (Math.abs(s - drawn) < 1e-3) return;
    drawn = s;
    const [sr, si] = rings(s, Y0 + 4, s + 5, Y1, 1.2, 0.6);
    put(slide, prism(P, front, sr, si, T, T + 11));
    put(knob, prism(P, front, disc(s + 2.5, 3, 2.2), disc(s + 2.5, 3, 1.4), T + 11, T + 15));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(x) {
    over = x != null;
    sp.t = over ? clamp(x, SMIN, SMAX) : REST;
    head.sil.classList.toggle("hi", !over);
    slide.sil.classList.toggle("hi", over);
    knob.sil.classList.toggle("hi", over);
    read.textContent = over ? Math.round((sp.t - HEAD) * UNIT) + " cm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], T);
      retarget(y < Y0 - 30 || y > Y1 + 30 || x < X0 - 16 || x > X1 + 16 ? null : x);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "fishmeasure",
  means: "A fish measuring board: the sliding nose stop runs along the ruler toward the pointer and reads the length.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[180, 165], [264, 210], [300, 228], null],
  mount,
});
