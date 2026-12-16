/**
 * Standing frame: a padded board hinged at its foot on a post over a wheeled
 * base, a footplate across its lower end, two straps across it and a strut
 * under it. The pointer is where the head should go: the board tilts on its
 * hinge toward it, from nearly flat to nearly upright, and the read-out gives
 * the angle. At rest the board lies at a slant, its footplate bright. The
 * slider is how quickly the board follows.
 *
 * The pattern: a continuous aim (terrain's spring, on one angle); the hit is
 * on the board's vertical plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rad, rings, rrect, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const XP = 34, ZP = 30, L = 76, WB = 14, TH = 3, A0 = 8, A1 = 86, REST = 26, XB = -34;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  const W = (u, v, w, a) => [XP - u * Math.cos(a) + w * Math.sin(a), v, ZP + u * Math.sin(a) + w * Math.cos(a)];
  const ext = [[XB, -24, 0], [XP + 10, 24, 0], [XP + 10, -24, 0], [XB, 24, 0]];
  for (const a of [A0, A1]) for (const v of [-WB, WB]) ext.push(W(L, v, TH, rad(a)), W(0, v, TH + 14, rad(a)));
  fit(C, ext, 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(XB, -24, XP + 10, 24, 6, 1.8);
  put(solid(g), prism(P, front, br, bi, 3, 8));
  for (const [x, y] of [[XB + 5, -19], [XB + 5, 19], [XP + 5, -19], [XP + 5, 19]]) place(flatDot(g, C, 1.6, "dot off"), P(x, y, 0));
  const [pr, pi] = rings(XP - 4, -5, XP + 4, 5, 2.5, 1);
  put(solid(g), prism(P, front, pr, pi, 8, ZP));
  const strut = mk("path", { class: "nf sil" }, g);
  const board = solid(g), straps = mk("path", { class: "nf lo" }, board.g), foot = solid(g);
  const outer = rrect(0, -WB, L, WB, 5, 4), inner = rrect(1.6, -WB + 1.6, L - 1.6, WB - 1.6, 3.4, 4);
  const plate = rrect(-WB + 2, TH, WB - 2, TH + 14, 3, 4), plateIn = rrect(-WB + 3.2, TH + 1.2, WB - 3.2, TH + 12.8, 1.8, 4);
  const sp = spring(rad(REST), { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const at = (ring, w) => ring.map((q) => P(...W(q.u, q.v, w, a)));
    put(board, { sil: poly(hull(at(outer, 0).concat(at(outer, TH)))), crease: poly(at(inner, TH)) });
    const strap = (u) => seg(P(...W(u, -WB + 1.6, TH, a)), P(...W(u, WB - 1.6, TH, a)));
    straps.setAttribute("d", strap(L * 0.42) + strap(L * 0.46) + strap(L * 0.7) + strap(L * 0.74));
    strut.setAttribute("d", seg(P(XB + 14, 0, 8), P(...W(L * 0.45, 0, 0, a))));
    // the footplate stands across the board's foot; its crease goes on whichever face the camera sees
    const fp = (ring, u) => ring.map((q) => P(...W(u, q.u, q.v, a)));
    const seen = Math.tan(a) < 1.2 ? 1 : 5;
    put(foot, { sil: poly(hull(fp(plate, 1).concat(fp(plate, 5)))), crease: poly(fp(plateIn, seen)) });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const o = P(0, 0, 0), ax = P(1, 0, 0), az = P(0, 0, 1);
  const a1 = ax[0] - o[0], a2 = ax[1] - o[1], b1 = az[0] - o[0], b2 = az[1] - o[1], det = a1 * b2 - a2 * b1;
  const onPlane = (sx, sy) => { const dx = sx - o[0], dy = sy - o[1]; return [(dx * b2 - dy * b1) / det, (a1 * dy - a2 * dx) / det]; };

  let over = null;
  function retarget() {
    sp.t = rad(over === null ? REST : over);
    board.sil.classList.toggle("hi", over !== null);
    foot.sil.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : Math.round(over) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, z] = onPlane(p[0], p[1]);
      over = x < XB - 30 || x > XP + 30 || z < -10 || z > ZP + L + 20 ? null
        : clamp(Math.atan2(z - ZP, Math.max(1, XP - x)) * 180 / Math.PI, A0, A1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "standingframe",
  means: "A standing frame: the board tilts on its foot hinge toward the pointer, from nearly flat up to upright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[177, 95], [161, 40], [140, 150], null],
  mount,
});
