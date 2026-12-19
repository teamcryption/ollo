/**
 * Runway sweeper: a sweeper truck, a hopper body behind a tall cab with a
 * beacon, and a long cylindrical broom carried on two arms ahead of it. The
 * pointer is where the sweeping should go: the broom lowers to the ground
 * and swings its angle toward the pointer's side. At rest the broom rides
 * raised and slightly angled, and the beacon is bright. The slider is the
 * broom's widest angle.
 *
 * The pattern: one part answering where the pointer stands (spring, on an
 * angle); the hit is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, fillet, hull, poly, prism, proj, rings, seg, unproj, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 78, W = 30, BX = L + 22, BY = W / 2, HALF = 30, BR = 5.5, UP = 14, REST_A = 12;

function mount({ stage, svg, read }, value) {
  let maxA = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[0, -16, 0], [BX + 18, W + 16, 0], [BX + 18, -16, 0], [0, W + 16, 0], [52, 0, 48], [0, 0, 36]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (cx, y) => {
    const pts = [];
    for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push(P(cx + 7 * Math.cos(t), y, 7 + 7 * Math.sin(t))); }
    return poly(pts);
  };
  for (const cx of [14, 62]) mk("path", { d: wheel(cx, 2), class: "lo" }, g);
  // the hopper body, a low chassis under the cab, and the cab with its beacon
  const [hR, hI] = rings(0, 1, 46, W - 1, 5, 1.6);
  put(solid(g), prism(P, front, hR, hI, 8, 36));
  mk("path", { d: seg(P(4, W - 1, 22), P(42, W - 1, 22)), class: "nf lo" }, g);
  const [chR, chI] = rings(44, 2, L, W - 2, 3, 1);
  put(solid(g), prism(P, front, chR, chI, 8, 14));
  const [cR, cI] = rings(50, 0, L - 4, W, 5, 1.6);
  put(solid(g), prism(P, front, cR, cI, 8, 44));
  const win = [[L - 4, 5, 28], [L - 4, W - 5, 28], [L - 4, W - 5, 40], [L - 4, 5, 40]].map((q) => P(...q));
  const side = [[54, W, 28], [L - 9, W, 28], [L - 9, W, 40], [54, W, 40]].map((q) => P(...q));
  mk("path", { d: poly(fillet(win, [2, 2, 2, 2])) + poly(fillet(side, [2, 2, 2, 2])), class: "nf lo" }, g);
  const [lR, lI] = rings(58, 11, 66, 19, 2, 0.8);
  const beacon = solid(g);
  put(beacon, prism(P, front, lR, lI, 44, 48));
  for (const cx of [14, 62]) mk("path", { d: wheel(cx, W), class: "sil" }, g);

  // the broom: two arms from the cab's nose to its hub, and a cylinder turned by a, at height z
  const arms = mk("path", { class: "nf lo" }, g), body = mk("path", { class: "sil" }, g), cap = mk("path", { class: "nf lo" }, g);
  const ang = spring(REST_A), hz = spring(UP);
  let last = "";
  function draw() {
    const key = ang.x.toFixed(2) + "," + hz.x.toFixed(2);
    if (key === last) return;
    last = key;
    const a = rad(ang.x), d = [Math.sin(a), Math.cos(a), 0], z = hz.x;
    const ring = (off) => Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * Math.PI * 2, c = Math.cos(t) * BR, s = Math.sin(t) * BR;
      return P(BX + d[0] * off + c * d[1], BY + d[1] * off - c * d[0], z + s);
    });
    const far = ring(-HALF), near = ring(HALF);
    body.setAttribute("d", poly(hull(far.concat(near))));
    cap.setAttribute("d", poly(near));
    arms.setAttribute("d", seg(P(L, 8, 12), P(BX - d[0] * 8, BY - d[1] * 8, z)) + seg(P(L, W - 8, 12), P(BX + d[0] * 8, BY + d[1] * 8, z)));
  }
  const B = register(stage, (dt) => { const m1 = stepS(ang, dt), m2 = stepS(hz, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);
  draw();

  let on = null;
  function setAim(t) {
    const live = t !== null;
    if (live !== on) { on = live; beacon.sil.classList.toggle("hi", !live); body.classList.toggle("hi", live); }
    ang.t = live ? clamp(t, -1, 1) * maxA : REST_A;
    hz.t = live ? BR : UP;
    read.textContent = live ? Math.round(ang.t) + "°" : "rest";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -10 || x > BX + 50 || y < -50 || y > W + 50) return setAim(null);
    setAim((y - BY) / 40);
  }
  setAim(null);
  bag.add(pointer(stage, { move, leave: () => setAim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; if (on) B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "runwaysweeper",
  means: "A runway sweeper truck whose long front broom lowers to the ground and angles toward the pointer's side.",
  rules: [1, 3, 5, 8],
  range: [15, 30, 40],
  tour: [[320, 208], [227, 255], [195, 268], null],
  mount,
});
