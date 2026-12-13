/**
 * Linking machine: a knitter's dial linker, a round dial ringed with fine
 * upright points on a column over a square foot, a hub knob in the middle.
 * The pointer is where the next stitch goes on: the dial turns until its
 * marked point faces the hand. At rest the marked point sits front right,
 * bright. The slider is how quickly the dial follows (a stiffer or softer
 * spring).
 *
 * The pattern: a continuous aim (terrain's spring, on one angle); the hit is
 * on the dial's resting top plane, which never moves.
 */
const {
  Cam, circ, facing, fit, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const R = 44, N = 40, ZD = 50, TOP = ZD + 4, PIN = 8, REST = rad(25);
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-R - 2, -R - 2, 0], [R + 2, R + 2, 0], [R + 2, -R - 2, TOP + PIN], [-R - 2, R + 2, TOP + PIN], [-26, -26, 0], [26, 26, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-26, -26, 26, 26, 7, 1.6);
  put(solid(g), prism(P, front, fr, fi, 0, 5));
  put(solid(g), prism(P, front, circ(9, 32), circ(7.6, 32), 5, 9));
  put(solid(g), prism(P, front, circ(4.5, 28), null, 9, ZD - 3));
  put(solid(g), prism(P, front, circ(12, 40), null, ZD - 3, ZD));
  put(solid(g), prism(P, front, circ(R + 2, 96), circ(R, 96), ZD, TOP));
  const pins = mk("path", { class: "nf sil" }, g), mark = mk("path", { class: "nf hi" }, g);
  const tipDot = mk("circle", { class: "dot", r: 1.8 }, g);
  put(solid(g), prism(P, front, circ(9, 36), circ(7.8, 36), TOP, TOP + 4));
  put(solid(g), prism(P, front, circ(4, 24), circ(3, 24), TOP + 4, TOP + 7));
  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  const pin = (a) => "M" + P(R * Math.cos(a), R * Math.sin(a), TOP).join(",") + "L" + P((R + 1.4) * Math.cos(a), (R + 1.4) * Math.sin(a), TOP + PIN).join(",");
  function draw() {
    if (Math.abs(th.x - drawn) < 1e-5) return;
    drawn = th.x;
    let d = "";
    for (let i = 1; i < N; i++) d += pin(th.x + (i / N) * Math.PI * 2);
    pins.setAttribute("d", d);
    mark.setAttribute("d", pin(th.x));
    place(tipDot, P((R + 1.4) * Math.cos(th.x), (R + 1.4) * Math.sin(th.x), TOP + PIN));
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(a) {
    th.t = th.t + wrap((a ?? REST) - th.t);
    read.textContent = a === null ? "rest" : ((Math.round((a * 180) / Math.PI) + 360) % 360) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP), r = Math.hypot(x, y);
      retarget(r > R + 40 || r < 6 ? null : Math.atan2(y, x));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "linkingmachine",
  means: "A dial linking machine ringed with points: the dial turns until its marked point faces the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[235, 164], [67, 80], [359, 67], null],
  mount,
});
