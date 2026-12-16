/**
 * Crow's nest: the top of a mast with a yard across it, two shrouds up to a
 * hooped lookout barrel, and a round hatch lid on the barrel hinged at its far
 * edge. The nearer the pointer comes to the barrel, the wider the lid swings
 * open on a spring, up and back toward the pointer. At rest the lid stands
 * ajar and bright. The slider is how far the lid may open.
 *
 * The pattern: a continuous opening (spring on an angle) from the pointer's
 * distance on the barrel-top plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rad, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 34, T = BZ + 24, YZ = 22, RL = 15.5, REST = 16;
const disc = (r, n = 40) => circ(r, n);
const add = (a, b, k) => a.map((x, i) => x + b[i] * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[-6, -6, 0], [6, 6, 0], [0, -47, YZ], [0, 47, YZ], [18, 18, BZ + 12], [-18, -18, BZ + 12], [-11, -11, T + 30]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), pr = (pts) => pts.map((q) => P(...q));
  const yardRing = (y) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * 2 * Math.PI; return [2.4 * Math.cos(t), y, YZ + 2.4 * Math.sin(t)]; });
  const yard = (y0, y1) => mk("path", { d: poly(hull(pr(yardRing(y0).concat(yardRing(y1))))), class: "sil" }, g);

  // far half of the yard and its shroud, the mast, then the near half
  yard(-46, 0);
  mk("path", { d: seg(P(0, -43, YZ + 2), P(0, -15, BZ + 1)), class: "nf lo" }, g);
  put(solid(g), prism(P, front, disc(4, 24), disc(2.8, 24), 0, BZ + 2));
  yard(0, 46);
  mk("path", { d: poly(pr(yardRing(46))), class: "nf lo" }, g);
  mk("path", { d: seg(P(0, 43, YZ + 2), P(0, 15, BZ + 1)), class: "nf lo" }, g);

  // the barrel: a bulged hull, two hoops on its front, the open top
  const bar = [];
  for (const [r, z] of [[15, BZ], [17.2, BZ + 6], [18, BZ + 12], [17.2, BZ + 18], [16, T]]) bar.push(...ringAt(P, disc(r, 48), z));
  mk("path", { d: poly(hull(bar)), class: "sil" }, g);
  for (const [r, z] of [[16.6, BZ + 4], [17, BZ + 20]]) mk("path", { d: open(ringAt(P, run(disc(r, 48), front), z)), class: "nf lo" }, g);
  mk("path", { d: poly(ringAt(P, disc(16, 48), T)), class: "nf" }, g);
  mk("path", { d: poly(ringAt(P, disc(13.6, 48), T)), class: "nf lo" }, g);

  // the lid, hinged at the far edge about the axis (1, -1, 0)
  const lid = mk("path", { class: "sil" }, g), lidTop = mk("path", { class: "nf lo" }, g), knob = mk("path", { class: "nf" }, g);
  const ax = [Math.SQRT1_2, -Math.SQRT1_2, 0], H = [-RL * Math.SQRT1_2, -RL * Math.SQRT1_2, T];
  function rot(q, a) {
    const v = add(q, H, -1), c = Math.cos(a), s = Math.sin(a), k = cross(ax, v), d = ax[0] * v[0] + ax[1] * v[1] + ax[2] * v[2];
    return add(H, v.map((x, i) => x * c + k[i] * s + ax[i] * d * (1 - c)), 1);
  }
  const lidRing = (cx, cy, r, z, a) => Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * 2 * Math.PI; return P(...rot([cx + r * Math.cos(t), cy + r * Math.sin(t), z], a)); });

  const ang = spring(REST);
  let last = NaN, over = false;
  function draw() {
    const deg = Math.round(ang.x * 10) / 10;
    if (deg === last) return;
    last = deg;
    const a = rad(deg), kx = 6 * Math.SQRT1_2;
    lid.setAttribute("d", poly(hull(lidRing(0, 0, RL, T, a).concat(lidRing(0, 0, RL, T + 2, a)))));
    lidTop.setAttribute("d", poly(lidRing(0, 0, RL - 2, T + 2, a)));
    knob.setAttribute("d", poly(hull(lidRing(kx, kx, 2.4, T + 2, a).concat(lidRing(kx, kx, 2.4, T + 4.6, a)))));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], T), d = Math.hypot(x, y);
      if (d < 95) { over = true; ang.t = clamp(REST + (80 - REST) * reach * clamp(1 - (d - 14) / 70, 0.12, 1), REST, 82); }
    }
    if (!over) ang.t = REST;
    read.textContent = over ? `${Math.round(ang.t)}°` : "rest";
    B.wake();
  }
  lid.classList.add("hi");
  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "crowsnest",
  means: "A lookout barrel on a masthead: its hatch lid swings open wider the nearer the pointer comes.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.85, 1],
  tour: [[200, 133], [150, 235], [250, 175], null],
  mount,
});
