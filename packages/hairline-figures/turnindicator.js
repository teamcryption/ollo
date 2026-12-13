/**
 * Turn indicator: an aircraft turn-and-slip instrument, a square flange with
 * four corner screws, a round case behind it and a bezel in front. On the
 * dial: a needle on a hub, two rate-turn ticks, and a curved glass tube under
 * it with a ball in it. The pointer is the turn: the needle and the ball lean
 * toward it on one spring. At rest they lean a little left, the needle bright.
 * The read-out is the lean in degrees. The slider is the spring.
 *
 * The pattern: a continuous lean (terrain's spring, on an angle); the hit is
 * the pointer's x against the dial's fixed centre, which never moves.
 */
const { Cam, clamp, fillet, fit, hull, poly, open, proj, seg, rad, spring, stepS, disposer, mk, pointer, register } = HL;

const R = 31, HALF = 37, REST = -9, MAX = 32;
const N = [Math.SQRT1_2, Math.SQRT1_2, 0], E = [Math.SQRT1_2, -Math.SQRT1_2, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.85);
  const F0 = (u, w, dep) => [E[0] * u + N[0] * dep, E[1] * u + N[1] * dep, 40 + w];
  fit(C, [F0(-HALF, -HALF, 3), F0(HALF, HALF, 3), F0(-HALF, HALF, 3), F0(HALF, -HALF, 3), F0(0, R, -18), F0(0, -R, 8)], 200, 166);
  const P = proj(C);
  const F = (u, w, dep) => P(...F0(u, w, dep));
  const ring = (cu, cw, r, dep, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return F(cu + r * Math.cos(t), cw + r * Math.sin(t), dep); });
  const g = mk("g", {}, svg);
  // the case, the flange plate and its screws, the bezel
  mk("path", { class: "sil", d: poly(hull(ring(0, 0, R - 2, -18).concat(ring(0, 0, R - 2, 0)))) }, g);
  const sq = fillet([[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]], [8, 8, 8, 8], 5);
  mk("path", { class: "sil", d: poly(hull(sq.map(([u, w]) => F(u, w, 0)).concat(sq.map(([u, w]) => F(u, w, 3))))) }, g);
  mk("path", { class: "nf lo", d: poly(sq.map(([u, w]) => F(u, w, 3))) }, g);
  for (const [u, w] of [[-29, -29], [29, -29], [29, 29], [-29, 29]]) {
    mk("path", { class: "nf", d: poly(ring(u, w, 2.6, 3, 16)) }, g);
    mk("path", { class: "nf lo", d: seg(F(u - 1.6, w + 1.6, 3), F(u + 1.6, w - 1.6, 3)) }, g);
  }
  mk("path", { class: "sil", d: poly(hull(ring(0, 0, R, 3).concat(ring(0, 0, R, 7)))) }, g);
  mk("path", { class: "nf lo", d: poly(ring(0, 0, R - 3.5, 7)) }, g);
  // the dial: the centre tick and two rate-turn ticks
  for (const a of [-20, 0, 20]) {
    const s = Math.sin(rad(a)), c = Math.cos(rad(a));
    mk("path", { class: a ? "nf sil" : "nf lo", d: seg(F(s * 21, c * 21, 6), F(s * 26, c * 26, 6)) }, g);
  }
  // the inclinometer: a curved glass tube, its two reference lines, the ball
  const TC = 22, TR = 37, TW = 3.4, SPAN = 24;
  const arc = (r) => Array.from({ length: 17 }, (_, i) => { const t = rad(-SPAN + (2 * SPAN * i) / 16); return [r * Math.sin(t), TC - r * Math.cos(t)]; });
  const tube = arc(TR + TW).concat(arc(TR - TW).reverse());
  mk("path", { class: "nf sil", d: poly(tube.map(([u, w]) => F(u, w, 6))) }, g);
  for (const s of [-1, 1]) {
    const t = rad(s * 6);
    mk("path", { class: "nf lo", d: seg(F((TR - TW) * Math.sin(t), TC - (TR - TW) * Math.cos(t), 6), F((TR + TW) * Math.sin(t), TC - (TR + TW) * Math.cos(t), 6)) }, g);
  }
  const ball = mk("path", { class: "sil" }, g);
  const needle = mk("path", { class: "hi" }, g);
  mk("path", { class: "sil", d: poly(ring(0, 0, 3.6, 6.5, 20)) }, g);
  const lean = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    if (Math.abs(lean.x - last) < 1e-3) return;
    last = lean.x;
    const a = rad(lean.x), s = Math.sin(a), c = Math.cos(a);
    const pt = (along, side) => F(along * s + side * c, along * c - side * s, 6.3);
    needle.setAttribute("d", poly([pt(23, 0), pt(3, 1.8), pt(-6, 1.3), pt(-6, -1.3), pt(3, -1.8)]));
    const tb = rad(clamp(lean.x * 0.65, -SPAN + 5, SPAN - 5));
    ball.setAttribute("d", poly(ring(TR * Math.sin(tb), TC - TR * Math.cos(tb), TW - 0.6, 6.2, 18)));
  }

  const B = register(stage, (dt) => { const m = stepS(lean, dt); draw(); return m; });
  bag.add(B.unregister);

  const cx = F(0, 0, 6)[0], cy = F(0, 0, 6)[1];
  let over = null;
  function retarget() {
    lean.t = over ?? REST;
    read.textContent = over === null ? "rest" : (over < 0 ? "L " : "R ") + Math.abs(Math.round(over)) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => {
      over = Math.hypot(q[0] - cx, q[1] - cy) > 170 ? null : clamp((q[0] - cx) / 100, -1, 1) * MAX;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { lean.k = 100 * v; lean.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "turnindicator",
  means: "An aircraft turn-and-slip indicator: the needle and the ball in its glass tube lean toward the pointer, read in degrees.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[281, 120], [120, 140], [230, 170], null],
  mount,
});
