/**
 * Fluid bed dryer: a plinth with a back frame, a lift ram under a tapered
 * product bowl, an expansion chamber above and a domed filter housing with an
 * exhaust stack on top. The pointer's height is how far the process has run:
 * the ram lifts the bowl up to seal against the chamber and the filter bag
 * inflates the dome, on one spring. At rest the bowl hangs part-way, its dome
 * bright. The slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous value from the pointer's screen height against the
 * rest pose's fixed marks (spotlights' spring, on one number).
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 22, RF = 11, RC = 25, CH0 = 58, CH1 = 92, LIFT = 22, REST = 0.35;
const disc = (r, n = 40) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[-36, -36, 0], [36, 36, 0], [36, -36, 0], [-36, 36, 0], [0, 0, CH1 + 34], [36, -36, CH1 + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-36, -36, 36, 36, 9, 2);
  put(solid(g), prism(P, front, pr, pi, 0, 6));
  // the frame: a column up the right-hand corner, holding the chamber
  const [fr, fi] = rings(26, -34, 36, -24, 3, 1);
  put(solid(g), prism(P, front, fr, fi, 6, CH1 - 4));
  const [ar, ai] = rings(14, -33, 30, -25, 2, 0.8);
  put(solid(g), prism(P, front, ar, ai, CH0 + 8, CH0 + 13));
  const ram = solid(g), bowl = solid(g);
  bowl.cr.setAttribute("class", "lo nf");
  put(solid(g), prism(P, front, disc(RC), disc(RC - 2), CH0, CH1));
  const band = mk("path", { class: "nf lo" }, g);
  band.setAttribute("d", open(ringAt(P, run(disc(RC + 0.01), front), CH0 + 6)));
  const dome = mk("path", { class: "sil hi" }, g), seam = mk("path", { class: "nf lo" }, g);
  const stack = solid(g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw(v) {
    const r = Math.round(v * 1000) / 1000;
    if (r === last) return;
    last = r;
    const z1 = CH0 - LIFT * (1 - v) + 2, z0 = z1 - 26;
    put(ram, prism(P, front, disc(4, 24), null, 6, z0 + 1));
    const foot = ringAt(P, disc(RF), z0), top = ringAt(P, disc(RB), z1);
    put(bowl, { sil: poly(hull(foot.concat(top))), crease: open(ringAt(P, run(disc(RB - 2), front), z1 - 3)) });
    const H = 9 + 17 * v, pts = [];
    for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); pts.push(...ringAt(P, disc((RC - 1) * Math.cos(t) + 2 * Math.sin(t), 32), CH1 + H * Math.sin(t))); }
    dome.setAttribute("d", poly(hull(pts)));
    seam.setAttribute("d", open(ringAt(P, run(disc(RC - 4), front), CH1 + H * 0.55)));
    put(stack, prism(P, front, disc(5, 24), disc(3.6, 24), CH1 + H - 2, CH1 + H + 8));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const y0 = P(0, 0, 10)[1], y1 = P(0, 0, CH1 + 20)[1], xc = P(0, 0, 0)[0];
  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(over * 100) + "%";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      over = Math.abs(sx - xc) > 150 ? null : clamp((y0 - sy) / (y0 - y1), 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "fluidbed",
  means: "A fluid bed dryer: the higher the pointer, the further the bowl lifts to seal and the filter dome inflates.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 86], [200, 230], [200, 50], null],
  mount,
});
