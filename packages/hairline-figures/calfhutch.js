/**
 * Calf hutch: a tapered hutch with a round-topped doorway, and in front of it
 * a small yard of rails on posts, closed by a barred gate hung on the near
 * corner post. The pointer is where the gate should swing: it opens toward
 * it, outward from the yard. At rest the gate stands ajar and the doorway is
 * bright. The slider is the reach of the swing.
 *
 * The pattern: one continuous angle on a spring, read from the pointer on
 * the ground plane, which never moves, round the hinge.
 */
const {
  Cam, circ, clamp, facing, fit, fillet, hull, open, poly, prism, proj, rrect, ringAt, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const HX = 40, W = 34, YX = 78, GH = 20, A0 = 0.38, AMAX = 1.95, rad = Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 100;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[0, 0, 0], [YX + 30, W, 0], [YX + 4, 0, 0], [0, W, 0], [4, 4, 38], [YX + 30, W + 14, 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the hutch: a foot ring and a smaller, rounder top ring
  const foot = rrect(0, 0, HX, W, 6, 10), top = rrect(5, 3, HX - 7, W - 3, 12, 10), inner = rrect(7, 5, HX - 9, W - 5, 10, 10);
  const hutch = solid(g);
  put(hutch, { sil: poly(hull(ringAt(P, foot, 0).concat(ringAt(P, top, 38)))), crease: open(ringAt(P, run(inner, front), 38)) });
  // the doorway, on the sloped front face
  const fx = (z) => HX - (7 * z) / 38 + 0.3, door = [];
  for (let i = 0; i <= 12; i++) { const t = Math.PI - (i / 12) * Math.PI; door.push([11 + 6 * (1 + Math.cos(t)), 16 + 6 * Math.sin(t)]); }
  const doorPts = [[11, 0.5]].concat(door, [[23, 0.5]]).map(([y, z]) => P(fx(z), y, z));
  const doorway = mk("path", { class: "nf", d: open(doorPts) }, g);

  // the yard: far fence, near fence, posts and two rails each
  const post = (x, y) => put(solid(g), prism(P, front, disc(x, y, 1.4), disc(x, y, 0.8), 0, GH + 2));
  const rails = (y) => mk("path", { class: "nf", d: [7, GH].map((z) => "M" + P(HX, y, z).join(",") + "L" + P(YX, y, z).join(",")).join("") }, g);
  rails(0); [HX + 1.5, 59, YX].forEach((x) => post(x, 0));
  rails(W); [HX + 1.5, 59, YX].forEach((x) => post(x, W));

  // the gate: a rounded frame on the hinge post, with three bars
  const frame = mk("path", { class: "nf sil" }, g), bars = mk("path", { class: "nf lo" }, g);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const dx = Math.sin(a), dy = -Math.cos(a), L = W - 3;
    const at = (s, z) => P(YX + dx * s, W + dy * s, z);
    const corners = [at(2, 2), at(L, 2), at(L, GH), at(2, GH)];
    frame.setAttribute("d", poly(fillet(corners, [2, 2, 2, 2])));
    bars.setAttribute("d", [0.25, 0.5, 0.75].map((f) => "M" + at(2 + f * (L - 2), 2).join(",") + "L" + at(2 + f * (L - 2), GH).join(",")).join(""));
  }
  const sp = spring(A0);
  draw(A0);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the ground, as an angle round the hinge
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -10 || x > YX + 50 || y < -20 || y > W + 50) return -1;
    return clamp(Math.atan2(x - YX, W - y), 0, AMAX);
  }
  function set(a) {
    sp.t = a < 0 ? A0 : A0 + (a - A0) * reach;
    doorway.classList.toggle("hi", a < 0);
    frame.classList.toggle("hi", a >= 0);
    read.textContent = a < 0 ? "rest" : Math.round(sp.t / rad) + "°";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "calfhutch",
  means: "A calf hutch with a railed yard: the yard's barred gate swings open on its hinge post toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [30, 80, 100],
  tour: [[300, 220], [279, 280], [240, 290], null],
  mount,
});
