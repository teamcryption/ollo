/**
 * Message sign trailer: a small two-wheeled trailer with a drawbar, a mast
 * standing from its deck and a wide sign board on the mast. The pointer
 * nearing it raises the board up the mast and turns it to face the pointer,
 * both on springs, the turn clamped; the read-out gives the board's turn.
 * At rest the board stands half raised, turned a little aside, bright. The
 * slider is how far the board may turn.
 *
 * The pattern: a continuous aim (springs on a height and an angle); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MX = -4, BW = 60, BH = 34, T = 2.5, ZB = [24, 44], REST = 16, FACE = 45;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxT = value;
  const C = Cam(45, 0.5, 2.9);
  const top = ZB[1] + BH;
  fit(C, [[-24, -16, 0], [48, 16, 0], [48, -16, 0], [-24, 16, 0], [MX - 22, -22, top], [MX + 22, 22, top], [MX + 24, -24, top], [MX - 24, 24, top]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (y, cls) => {
    const pts = [];
    for (let k = 0; k < 24; k++) { const t = (k / 24) * Math.PI * 2; pts.push(P(7.5 * Math.cos(t), y, 7.5 + 7.5 * Math.sin(t))); }
    mk("path", { d: poly(pts), class: cls }, g);
  };
  wheel(-14, "lo");
  const [bR, bI] = rings(-22, -12, 22, 12, 4, 1.4);
  put(solid(g), prism(P, front, bR, bI, 9, 17));
  const [dR, dI] = rings(22, -2, 46, 2, 1, 0.5);
  put(solid(g), prism(P, front, dR, dI, 10, 13));
  wheel(14, "sil");
  const mast = solid(g), board = mk("path", { class: "sil" }, g), face = mk("path", { class: "nf lo" }, g);

  const h = spring(ZB[0]), a = spring(REST);
  let last = "";
  function draw() {
    const key = h.x.toFixed(2) + "," + a.x.toFixed(2);
    if (key === last) return;
    last = key;
    put(mast, prism(P, front, disc(MX, 0, 2), disc(MX, 0, 1.2), 17, h.x + BH / 2));
    const th = rad(FACE + a.x), n = [Math.cos(th), Math.sin(th)], u = [-n[1], n[0]];
    const corners = (off, inset) => [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([s, k]) => {
      const w = s * (BW / 2 - inset), z = h.x + inset + k * (BH - 2 * inset);
      return [MX + n[0] * off + u[0] * w, n[1] * off + u[1] * w, z];
    });
    const flat = (cs, r) => fillet(cs.map((q) => P(...q)), [r, r, r, r]);
    board.setAttribute("d", poly(hull(flat(corners(3, 0), 2.5).concat(flat(corners(3 + T, 0), 2.5)))));
    face.setAttribute("d", poly(flat(corners(3 + T, 1.8), 1.5)));
  }
  const B = register(stage, (dt) => { const m1 = stepS(h, dt), m2 = stepS(a, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);
  draw();
  board.classList.add("hi");

  let at = null;
  function retarget() {
    if (at === null) { h.t = ZB[0]; a.t = REST; } else {
      let d = (Math.atan2(at[1], at[0] - MX) * 180) / Math.PI - FACE;
      d = ((d + 540) % 360) - 180;
      h.t = ZB[1]; a.t = clamp(d, -maxT, maxT);
    }
    read.textContent = at === null ? "rest" : Math.round(a.t) + "°";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    at = Math.hypot(x - MX, y) > 120 ? null : [x, y];
    retarget();
  }
  retarget();
  bag.add(pointer(stage, { move, leave: () => { at = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxT = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "messagesign",
  means: "A message sign trailer: the sign board rises up its mast and turns to face the pointer.",
  rules: [1, 3, 5, 8],
  range: [20, 40, 50],
  tour: [[177, 150], [120, 200], [270, 250], null],
  mount,
});
