/**
 * Kick sled: a chair on two long steel runners, with a handlebar rising
 * from the backrest. The pointer ahead of it pulls the sled forward along
 * its own tracks, gliding on a spring; away, it slides back to a short lead.
 * The handlebar is bright. The slider is how far it may glide.
 *
 * The pattern: one part answering where the pointer stands (spring).
 */
const {
  Cam, fit, facing, open, prism, proj, rings, seg, unproj, clamp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RL = 72, YS = [0, 18], LEAD = 6, MAXG = 34;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxG = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[0, -4, 0], [RL + 6 + MAXG, 22, 0], [40, -4, 58], [RL + MAXG, 22, 8], [0, 22, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  // the tracks ahead, painted first, on the ground that never moves
  mk("path", { d: YS.map((y) => seg(P(-4, y, 0), P(RL + MAXG + 10, y, 0))).join(""), class: "nf dash" }, svg);
  const g = mk("g", {}, svg);
  const runner = (y) => {
    put(solid(g), prism(P, front, rings(0, y - 0.9, RL, y + 0.9, 0.9, 0.3)[0], null, 0, 1.6));
    mk("path", { d: open([P(RL - 1, y, 0.8), P(RL + 4, y, 2), P(RL + 6, y, 5), P(RL + 5, y, 8), P(RL + 2, y, 9)]), class: "nf sil" }, g);
  };
  runner(YS[0]);
  // legs under the seat, then seat, backrest and the handlebar posts
  let legs = "";
  for (const y of YS) for (const x of [50, 64]) legs += seg(P(x, y, 1.6), P(x - 1, y, 18));
  mk("path", { d: legs, class: "nf sil" }, g);
  put(solid(g), prism(P, front, ...rings(43, YS[0] + 0.6, 47, YS[1] - 0.6, 1.5, 0.6), 19, 36));
  put(solid(g), prism(P, front, ...rings(47, -2, 68, 20, 3, 1.2), 18, 21));
  let posts = "";
  for (const y of [1, 17]) posts += seg(P(45, y, 35), P(40, y, 56));
  mk("path", { d: posts, class: "nf sil" }, g);
  const bar = solid(g);
  put(bar, prism(P, front, ...rings(38.5, -5, 41.5, 23, 1.4, 0.5), 55, 58));
  bar.sil.classList.add("hi");
  runner(YS[1]);

  const o = spring(LEAD);
  const o0 = P(0, 0, 0), o1 = P(1, 0, 0);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    g.setAttribute("transform", `translate(${((o1[0] - o0[0]) * v).toFixed(2)} ${((o1[1] - o0[1]) * v).toFixed(2)})`);
  }
  const B = register(stage, (dt) => { const m = stepS(o, dt); draw(o.x); return m; });
  bag.add(B.unregister);
  draw(LEAD);

  function setGlide(d) {
    o.t = d === null ? LEAD : clamp(d, LEAD, maxG);
    read.textContent = d === null ? "rest" : (o.t / 10).toFixed(1) + " m";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -10 || x > RL + MAXG + 20 || y < -30 || y > 50) return setGlide(null);
    setGlide(x - 50);
  }
  setGlide(null);
  bag.add(pointer(stage, { move, leave: () => setGlide(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxG = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "kicksled",
  means: "A kick sled on two long runners: it glides forward along its tracks toward the pointer, the handlebar lit.",
  rules: [1, 3, 5, 8],
  range: [14, 34, 34],
  tour: [[170, 185], [229, 217], [283, 244], null],
  mount,
});
