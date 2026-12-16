/**
 * Dehorner: a hot-iron dehorner lying on the bench, a thick grip, a long
 * shaft and a cupped tip. The pointer's distance from the tip is how hot it
 * runs: heat rings spread round the tip on the bench and shimmer lines climb
 * above it as the pointer nears. At rest it is warming, the cup bright. The
 * slider is how far the heat reaches.
 *
 * The pattern: a continuous value on a spring, clamped at both ends; the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, rings, ringAt, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TX = 40, TR = 11, TH = 14, REST = 0.35, NR = 3, NS = 3;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 110 * value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-74, -8, 0], [-74, 8, 0], [TX + 42, 0, 0], [TX, 42, 0], [TX, -42, 0], [TX, 0, TH + 50]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // heat rings on the bench, behind everything
  const ringEls = Array.from({ length: NR }, () => mk("path", { class: "nf dash lo" }, g));
  const [gr, gi] = rings(-74, -7, -26, 7, 6, 1.6);
  put(solid(g), prism(P, front, gr, gi, 0, 12));
  const [sr, si] = rings(-26, -2, TX - 6, 2, 2, 0.6);
  put(solid(g), prism(P, front, sr, si, 4.5, 8.5));
  put(solid(g), prism(P, front, disc(TX, 0, TR), disc(TX, 0, TR - 1.6), 0, TH));
  mk("path", { d: poly(ringAt(P, disc(TX, 0, TR - 4, 32), TH)), class: "nf hi" }, g);
  const shim = Array.from({ length: NS }, () => mk("path", { class: "nf lo" }, g));
  const h = spring(REST);
  let last = NaN;

  function draw() {
    if (h.x === last) return;
    last = h.x;
    ringEls.forEach((el, i) => el.setAttribute("d", poly(ringAt(P, disc(TX, 0, TR + 4 + (i + 1) * 9 * h.x, 40), 0))));
    shim.forEach((el, i) => {
      const x0 = TX + (i - 1) * 4.5, y0 = -(i - 1) * 4.5, len = 6 + 40 * h.x, pts = [];
      for (let j = 0; j <= 10; j++) { const t = j / 10; pts.push(P(x0 + Math.sin(t * 9 + i * 2) * 1.6, y0, TH + 4 + i * 2 + t * len)); }
      el.setAttribute("d", open(pts));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    let over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x - TX, y);
      over = d < 150 && x > -90;
      if (over) h.t = clamp(1 - (d - TR) / reach, 0.08, 1);
    }
    if (!over) h.t = REST;
    read.textContent = over ? Math.round(180 + 520 * h.t) + "°C" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: retarget, leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { reach = 110 * v; }, destroy: bag.dispose };
}

hairline({
  name: "dehorner",
  means: "A hot-iron dehorner: its cupped tip runs hotter, heat rings and shimmer growing, as the pointer nears it.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.5],
  tour: [[110, 135], [220, 170], [268, 190], null],
  mount,
});
