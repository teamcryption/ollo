/**
 * Open-air cinema: a wide screen on a post frame at the back of a lawn, two
 * rows of striped deckchairs facing it, and a projector on a stand at the
 * front. The pointer aims the projector: its beam turns to follow the
 * pointer across the lawn and the picture's frame slides along the screen.
 * At rest the beam is aimed a little left and the picture is bright. The
 * slider is how far the beam may turn.
 *
 * The pattern: one continuous value on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SX = 40, SZ0 = 22, SZ1 = 58, LX = 0, LY = 66, LZ = 20, FW = 17, FH = 12, REST = -12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-50, -8, -3], [50, -8, -3], [-50, 74, -3], [50, 74, -3], [-46, -2, SZ1 + 2], [46, -2, SZ1 + 2]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls) => mk("path", { d, class: "nf " + cls }, g);
  const face = (pts, cls, r = 1) => mk("path", { d: poly(fillet(pts.map((q) => P(...q)), pts.map(() => r), 4)), class: cls }, g);
  const box = (x0, y0, z0, x1, y1, z1, r = 1.4, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // the lawn, its curved front edge
  const lawn = rrect(-50, -8, 50, 74, 14, 10);
  put(solid(g), prism(P, front, lawn, rrect(-48.4, -6.4, 48.4, 72.4, 12.4, 10), -3, 0));
  // the frame: two posts and a top beam; the screen plate between them
  box(-45, -3, 0, -41, 1, SZ1 + 3, 1.2, 0.6);
  box(-41, -2, SZ1, 41, 0, SZ1 + 3, 0.8, 0.5);
  face([[-SX, 0, SZ0], [SX, 0, SZ0], [SX, 0, SZ1], [-SX, 0, SZ1]], "sil", 1.2);
  face([[-SX + 2, 0, SZ0 + 2], [SX - 2, 0, SZ0 + 2], [SX - 2, 0, SZ1 - 2], [-SX + 2, 0, SZ1 - 2]], "nf lo", 0.8);
  box(41, -3, 0, 45, 1, SZ1 + 3, 1.2, 0.6);
  line(seg(P(-43, 1, 0), P(-43, 10, 0)) + seg(P(43, 1, 0), P(43, 10, 0)), "lo");
  // the beam, painted on the lawn behind the chairs
  const pic = mk("path", { class: "nf" }, g), beam = mk("path", { class: "nf dash" }, g);

  // a deckchair facing the screen: legs, a slanted striped sling, the arm bars
  const chair = (x, y) => {
    const legs = (xx) => { box(xx, y + 0.5, 0, xx + 1.6, y + 2.1, 9, 0.7, 0.4); box(xx, y + 11.6, 0, xx + 1.6, y + 13.2, 7, 0.7, 0.4); };
    legs(x);
    face([[x + 1, y + 1.5, 9], [x + 12, y + 1.5, 9], [x + 12, y + 9, 5], [x + 1, y + 9, 5]], "", 0.8);
    face([[x + 1, y + 9, 5], [x + 12, y + 9, 5], [x + 12, y + 13, 22], [x + 1, y + 13, 22]], "", 0.8);
    line(seg(P(x + 4.7, y + 9.3, 6), P(x + 4.7, y + 12.8, 21)) + seg(P(x + 8.3, y + 9.3, 6), P(x + 8.3, y + 12.8, 21)), "lo");
    legs(x + 11.4);
  };
  for (const y of [14, 36]) for (const x of [-34, -14, 18]) chair(x, y);
  // the projector's stand and body, the lens towards the screen
  box(LX - 2, LY - 2, 0, LX + 2, LY + 2, LZ - 5, 1.6, 0.6);
  box(LX - 5, LY - 5, LZ - 5, LX + 5, LY + 5, LZ - 4, 1, 0.5);
  const proj3 = solid(g), lens = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST);
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 0.01) return;
    drawn = sp.x;
    const a = (sp.x * Math.PI) / 180, bx = LX + Math.tan(a) * LY;
    const fr = [[bx - FW, SZ0 + 6], [bx + FW, SZ0 + 6], [bx + FW, SZ0 + 6 + 2 * FH], [bx - FW, SZ0 + 6 + 2 * FH]].map(([x, z]) => [clamp(x, -SX + 3, SX - 3), 0.2, z]);
    pic.setAttribute("d", poly(fillet(fr.map((q) => P(...q)), [1, 1, 1, 1], 4)));
    const s = Math.sin(a), c = Math.cos(a), R = (u, v) => [LX + u * c + v * s, LY - v * c + u * s];
    const ln = [...R(0, 7), LZ];
    beam.setAttribute("d", fr.map((q) => seg(P(...ln), P(...q))).join(""));
    const ring = [];
    for (const [u, v] of [[-4, -6], [4, -6], [4, 6], [-4, 6]]) for (const z of [LZ - 4, LZ + 4]) ring.push(P(...R(u, v), z));
    const hp = hull(ring);
    put(proj3, { sil: poly(fillet(hp, hp.map(() => 1.2), 4)), crease: open([P(...R(-3.4, 5.4), LZ + 3.4), P(...R(3.4, 5.4), LZ + 3.4), P(...R(3.4, -5.4), LZ + 3.4)]) });
    const lp = [];
    for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; lp.push(P(...R(2.2 * Math.cos(t), -6.6), LZ + 2.2 * Math.sin(t))); }
    lens.setAttribute("d", poly(lp));
  }

  const B = register(stage, (d) => { const m = stepS(sp, d); draw(); return m; });
  bag.add(B.unregister);

  let at = null;
  function retarget() {
    sp.t = at ? clamp((Math.atan2(at[0] - LX, LY - Math.min(at[1], LY - 8)) * 180) / Math.PI, -max, max) : REST;
    pic.classList.add("hi");
    read.textContent = at ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => { at = unproj(C, p[0], p[1], 0); retarget(); }, leave: () => { at = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "outdoorcinema",
  means: "An open-air cinema: the projector at the back of the deckchairs turns its beam to follow the pointer along the screen.",
  rules: [1, 3, 5, 8],
  range: [10, 22, 26],
  tour: [[160, 150], [250, 170], [200, 200], null],
  mount,
});
