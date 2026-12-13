/**
 * Prompt box: the prompter's box at the front of a stage, a low rounded case
 * with a book rest inside and a half-round hood hinged along its back edge,
 * a grip on the hood's lip. The pointer's height over the box is how far the
 * hood should open: it tilts back on its hinge on a spring. At rest the hood
 * stands a little open, bright. The slider is the widest opening.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * maps the pointer's screen height between two fixed points, never the pose.
 * The book rest moves in front of the hood once the hood stands behind it.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 3, X1 = 61, BZ = 16, R = 22, REST = 0.35, N = 18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[0, -24, 0], [64, 44, 0], [64, -24, 0], [0, 44, 0], [32, -20, BZ + 46], [32, 22, BZ + 46]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, 64, 44, 6, 2.2);
  put(solid(g), prism(P, front, br, bi, 0, BZ));
  // the book rest: a slanted board inside the opening
  const desk = mk("path", { class: "", d: poly(hull([P(14, 26, BZ), P(50, 26, BZ), P(50, 16, BZ + 9), P(14, 16, BZ + 9)])) }, g);
  const hood = mk("path", { class: "sil hi" }, g), endFace = mk("path", { class: "nf lo" }, g), grip = mk("path", { class: "sil" }, g);
  const ang = spring(REST * maxA);
  let last = NaN, over = false, behind = false;

  /** A hood point: the arc sample (y, z above the box) turned back by phi about the hinge at y 0. */
  const turn = (x, y, h, s, c) => P(x, y * c - h * s, BZ + y * s + h * c);
  const arc = Array.from({ length: N + 1 }, (_, i) => { const t = (i / N) * Math.PI; return [R - R * Math.cos(t), R * Math.sin(t)]; });

  function draw() {
    const a = Math.round(ang.x * 10) / 10;
    if (a === last) return;
    last = a;
    const s = Math.sin(rad(a)), c = Math.cos(rad(a));
    const A = arc.map(([y, h]) => turn(X0, y, h, s, c)), Bn = arc.map(([y, h]) => turn(X1, y, h, s, c));
    hood.setAttribute("d", poly(hull(A.concat(Bn))));
    endFace.setAttribute("d", poly(Bn));
    const ly = 2 * R, gr = circ(2.2, 12);
    const G0 = gr.map((q) => turn(26, ly + q.u, q.v + 1.5, s, c)), G1 = gr.map((q) => turn(38, ly + q.u, q.v + 1.5, s, c));
    grip.setAttribute("d", poly(hull(G0.concat(G1))));
    const b = a > 55;
    if (b !== behind) { behind = b; if (b) grip.after(desk); else hood.before(desk); }
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  const yShut = P(32, 2 * R, BZ)[1], yOpen = () => P(32, 2 * R * Math.cos(rad(maxA)), BZ + 2 * R * Math.sin(rad(maxA)))[1];
  const xs = [P(0, 44, 0)[0] - 12, P(64, 0, 0)[0] + 12];
  function show() {
    read.textContent = over ? `${Math.round(ang.t)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      over = p[0] > xs[0] && p[0] < xs[1];
      ang.t = over ? clamp((yShut - p[1]) / (yShut - yOpen()), 0, 1) * maxA : REST * maxA;
      show();
    },
    leave: () => { over = false; ang.t = REST * maxA; show(); },
  }));
  bag.add(() => svg.replaceChildren());
  show();
  return {
    set: (v) => { maxA = v; if (!over) ang.t = REST * maxA; B.wake(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "promptbox",
  means: "A theatre prompt box: the pointer's height tilts its half-round hood back on the hinge, opening the box.",
  rules: [1, 3, 5, 6, 8],
  range: [50, 80, 105],
  tour: [[177, 100], [177, 148], [177, 215], null],
  mount,
});
