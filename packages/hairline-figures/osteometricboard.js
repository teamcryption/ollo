/**
 * Osteometric board: a long measuring board with a fixed headboard at one
 * end, a low back wall along its length, a printed scale near its front edge
 * and a sliding end block on a foot. The pointer is where the bone ends: the
 * block slides along the scale to it on a spring and the read-out gives the
 * length. At rest the block stands part way, bright. The slider is the snap
 * step of the scale, in cm.
 *
 * The pattern: a continuous position (a spring on one number); the hit is on
 * the board's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 100, D = 30, T = 5, BW = 6, BH = 22, BD = 24, REST = 58;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let snap = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-9, -6, -T], [L + 3, D + 2, -T], [L + 3, -6, -T], [-9, D + 2, -T], [-9, -6, 30], [L + 3, -6, 15]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(-9, -6, L + 3, D + 2, 2.5, 1.2);
  put(solid(g), prism(P, front, br, bi, -T, 0));
  // the scale: a tick every 2 cm, longer every 10, mid every 5
  let d = "";
  for (let i = 0; i <= L; i += 2) {
    const len = i % 10 === 0 ? 5 : i % 10 === 5 ? 3.5 : 2;
    d += seg(P(i, D, 0), P(i, D - len, 0));
  }
  d += seg(P(0, D - 6.5, 0), P(L, D - 6.5, 0));
  mk("path", { d, class: "nf lo" }, g);
  // the headboard, then the back wall running from it
  const [hr, hi] = rings(-9, -6, -1, D + 2, 1.6, 0.8);
  put(solid(g), prism(P, front, hr, hi, 0, 30));
  const [wr, wi] = rings(-1, -6, L + 3, -1.5, 1.2, 0.6);
  put(solid(g), prism(P, front, wr, wi, 0, 15));

  // the sliding block: a foot plate on the board, an upright on it, an index line to the scale
  const foot = solid(g), up = solid(g), index = mk("path", { class: "nf" }, g);
  up.sil.classList.add("hi");
  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const b = sp.x;
    if (Math.abs(b - last) < 0.005) return;
    last = b;
    const [fr, fi] = rings(b, -1.2, b + BW + 8, BD, 1.4, 0.7);
    put(foot, prism(P, front, fr, fi, 0, 3));
    const [ur, ui] = rings(b, -1.2, b + BW, BD - 3, 1.4, 0.8);
    put(up, prism(P, front, ur, ui, 3, BH));
    index.setAttribute("d", seg(P(b, BD, 3), P(b, D - 1, 0)) + seg(P(b + BW, BD - 3, 9), P(b + BW + 6, BD - 3, 3)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { sp.t = REST; read.textContent = "rest"; B.wake(); return; }
    const [x, y] = unproj(C, p[0], p[1], 0);
    if (y < -16 || y > D + 16 || x < -16 || x > L + 14) return aim(null);
    const s = Math.max(1, snap);
    sp.t = clamp(Math.round(x / s) * s, 10, L - BW - 6);
    read.textContent = Math.round(sp.t) + " cm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { snap = v; }, destroy: bag.dispose };
}

hairline({
  name: "osteometricboard",
  means: "A bone-measuring board: the sliding end block runs along the scale to the pointer and gives the length.",
  rules: [1, 3, 5, 8],
  range: [1, 2, 10],
  tour: [[180, 185], [250, 221], [215, 205], null],
  mount,
});
