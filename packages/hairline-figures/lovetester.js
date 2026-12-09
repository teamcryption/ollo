/**
 * Love tester: an upright arcade grip machine on a plinth, a round dial on its
 * front with tick marks and a needle, a grip handle below and a coin slot on
 * the side. The pointer across the machine is how hard the grip: the needle
 * swings up the dial toward it. At rest the needle leans low left, bright.
 * The slider is the spring's stiffness.
 *
 * The pattern: one part follows the pointer (a spring on the needle's sweep);
 * the hit is the pointer's screen x against the dial's fixed ends.
 */
const {
  Cam, clamp, facing, fit, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 19, D = 11, H = 80, DZ = 56, DR = 14, REST = 0.22, A0 = 205, A1 = -25;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-W - 5, -D - 5, 0], [W + 5, D + 5, 0], [W + 5, -D - 5, 0], [-W - 5, D + 5, 0], [-W, -D, H + 6], [W, D, H + 6], [0, D + 8, 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-W - 5, -D - 5, W + 5, D + 5, 4, 1.2, 0, 5);
  box(-W, -D, W, D, 4, 1.2, 5, H);
  box(-W + 3, -D + 3, W - 3, D - 3, 3, 1, H, H + 6);
  const F = (r, a) => P(r * Math.cos(rad(a)), D, DZ + r * Math.sin(rad(a)));
  const ring = []; for (let i = 0; i < 40; i++) ring.push(F(DR + 3, (i / 40) * 360));
  let ticks = "";
  for (let i = 0; i <= 8; i++) { const a = lerp(A0, A1, i / 8); ticks += seg(F(DR - 3, a), F(DR, a)); }
  ticks += seg(P(W, -4, 40), P(W, 4, 40)) + seg(P(-W + 4, D, 16), P(W - 4, D, 16));
  mk("path", { class: "nf lo", d: poly(ring) + ticks }, g);
  box(-8, D, 8, D + 7, 2.5, 0.8, 28, 32);
  const needle = mk("path", { class: "nf hi" }, g);

  let last = NaN;
  function draw(t) {
    t = Math.round(t * 1e4) / 1e4;
    if (t === last) return;
    last = t;
    const a = lerp(A0, A1, t);
    needle.setAttribute("d", seg(F(-2, a), F(DR - 1, a)));
  }

  const sp = spring(REST);
  sp.k = 100 * value; sp.c = 18 * Math.sqrt(value);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  draw(REST);

  const [hx, hy] = P(0, D, DZ), top = P(0, 0, H + 6)[1], bot = P(W, D, 0)[1];
  function rest() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  rest();
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (Math.abs(sx - hx) > 90 || sy < top - 20 || sy > bot + 20) return rest();
      sp.t = clamp((sx - hx + 55) / 110, 0, 1);
      read.textContent = Math.round(sp.t * 100) + "%";
      B.wake();
    },
    leave: rest,
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "lovetester",
  means: "An arcade love tester: the needle swings up the dial toward the pointer, from low left to the top of the scale.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[154, 128], [194, 148], [206, 154], null],
  mount,
});
