/**
 * Massage gun: a pistol body seen side on, a grip angled back under it to a
 * battery foot, a tapered neck and a round head on its shaft. The pointer is
 * the sore spot: the nearer it comes to the nose, the further the head drives
 * out on its shaft and the higher the beat, on a spring. At rest the head sits
 * close in, bright. The slider is the shaft's reach.
 *
 * The pattern: a continuous value from distance (terrain's falloff, clamped);
 * the hit is on a fixed plane at the body's height, against the head's rest.
 */
const {
  Cam, clamp, fit, hull, lerp, poly, proj, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const A = [Math.SQRT1_2, -Math.SQRT1_2, 0], ZB = 48, RB = 9, REST = 0.15;
const add = (...vs) => [0, 1, 2].map((j) => vs.reduce((s, v) => s + v[j], 0));
const mul = (v, k) => v.map((x) => x * k);

function ringAround(P, c, d, r, n) {
  let u = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [d[1], -d[0], 0]; const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
}
function tube(P, a, b, r0, r1) {
  const d = add(b, mul(a, -1)), n = Math.hypot(...d), e = mul(d, 1 / n);
  return poly(hull(ringAround(P, a, e, r0, 28).concat(ringAround(P, b, e, r1, 28))));
}
const at = (s, z) => add(mul(A, s), [0, 0, z]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [at(-28, ZB + RB), at(-28, ZB - RB), at(-16, 0), at(16 + 6 + 26 + 15, ZB + 8), at(-6, 0)], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);

  // the battery foot, the grip, the body with a grip band, the neck
  mk("path", { d: tube(P, at(-13, 1), at(-13, 11), 8, 7.4) }, g);
  mk("path", { d: tube(P, at(-12, 9), at(-4, ZB - 4), 5.2, 5.6) }, g);
  mk("path", { class: "sil", d: tube(P, at(-24, ZB), at(16, ZB), RB, RB) }, g);
  const band = ringAround(P, at(-17, ZB), A, RB, 28).filter((_, i) => i < 15);
  mk("path", { class: "nf lo", d: band.map((p, i) => (i ? "L" : "M") + p[0].toFixed(2) + " " + p[1].toFixed(2)).join("") }, g);
  mk("path", { d: tube(P, at(16, ZB), at(22, ZB), 7.5, 5) }, g);

  const shaft = mk("path", {}, g), head = mk("path", { class: "sil hi" }, g), cup = mk("path", { class: "nf lo" }, g);
  const e = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const len = 4 + 22 * v * reach, end = at(22 + len, ZB), c = P(...at(22 + len + 6, ZB));
    shaft.setAttribute("d", tube(P, at(21, ZB), end, 2.6, 2.6));
    const circle = (r) => poly(Array.from({ length: 28 }, (_, k) => { const a = (k / 28) * Math.PI * 2; return [c[0] + r * C.S * Math.cos(a), c[1] + r * C.S * Math.sin(a)]; }));
    head.setAttribute("d", circle(7));
    cup.setAttribute("d", circle(4.2));
  }

  const B = register(stage, (dt) => { const m = stepS(e, dt); draw(e.x); return m; });
  bag.add(B.unregister);

  function set(v) {
    e.t = v;
    read.textContent = v === REST ? "rest" : Math.round(lerp(15, 53, v)) + " Hz";
    B.wake();
  }
  const nose = at(35, ZB);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZB), d = Math.hypot(x - nose[0], y - nose[1]);
      set(d > 90 ? REST : lerp(1, 0.3, clamp((d - 10) / 60, 0, 1)));
    },
    leave: () => set(REST),
  }));
  draw(REST);
  set(REST);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = NaN; draw(e.x); }, destroy: bag.dispose };
}

hairline({
  name: "massagegun",
  means: "A massage gun seen side on: the nearer the pointer to its nose, the further the head drives out and the higher the beat.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[330, 100], [273, 110], [200, 150], null],
  mount,
});
