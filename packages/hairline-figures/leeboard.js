/**
 * Leeboard: a length of a barge's side, a planked wall with a rubbing strake,
 * and on its near face the leeboard, a fan-shaped board narrow at its head
 * and broad at its foot, hung on one pivot bolt. The pointer is where the
 * board should reach: it swings down on its bolt toward it, on a spring. At
 * rest the board is half lowered, bright. The slider is how stiffly it follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * is the pointer's bearing from the bolt, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XP = -24, ZP = 27, L = 58, Y = 1.2, T = 1.6, A0 = 38, AMIN = 2, AMAX = 92;
const FAN = fillet([[-6, -4.5], [-6, 4.5], [L, 13], [L, -13]], [4, 4, 9, 9], 5);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-58, -5, 0], [58, -5, 36], [58, 4, 0], [-58, 4, 36], [XP - 13, 4, ZP - L - 2], [XP + 13, 4, ZP - L - 2], [XP + L + 2, 4, ZP]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the side: one rounded wall, a strake along it and a seam below
  const [wr, wi] = rings(-58, -5, 58, 0, 2.4, 1);
  const wall = solid(g);
  put(wall, prism(P, front, wr, wi, 0, 36));
  mk("path", { class: "nf lo", d: seg(P(-56, 0, 31), P(56, 0, 31)) + seg(P(-56, 0, 18), P(56, 0, 18)) + seg(P(-56, 0, 6), P(56, 0, 6)) }, wall.g);
  const [sr, si] = rings(-57, 0, 57, 2.4, 1.1, 0.5);
  put(solid(g), prism(P, front, sr, si, 30, 33));

  // the board, nearer than the side, then the bolt on top of it
  const board = mk("path", { class: "sil hi" }, g), face = mk("path", { class: "nf lo" }, g);
  const bolt = mk("circle", { class: "dot m", r: 2.2 }, g);
  const bp = P(XP, Y + T, ZP);
  bolt.setAttribute("cx", bp[0]); bolt.setAttribute("cy", bp[1]);

  const ang = spring(A0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw(deg) {
    const d = Math.round(deg * 20) / 20;
    if (d === last) return;
    last = d;
    const a = (d * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const side = (y) => FAN.map(([u, w]) => P(XP + u * ca + w * sa, y, ZP - u * sa + w * ca));
    const near = side(Y + T), far = side(Y);
    board.setAttribute("d", poly(hull(near.concat(far))));
    face.setAttribute("d", seg(P(XP + 10 * ca, Y + T, ZP - 10 * sa), P(XP + (L - 6) * ca, Y + T, ZP - (L - 6) * sa)));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  const bearing = (deg) => {
    const a = (deg * Math.PI) / 180, q = P(XP + 40 * Math.cos(a), Y, ZP - 40 * Math.sin(a));
    return Math.atan2(q[1] - bp[1], q[0] - bp[0]);
  };
  function aim(deg) {
    ang.t = deg;
    read.textContent = over ? Math.round(deg) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const b = Math.atan2(sy - bp[1], sx - bp[0]);
      over = Math.hypot(sx - bp[0], sy - bp[1]) > 12;
      if (!over) return aim(A0);
      let best = A0, bd = Infinity;
      for (let d = AMIN; d <= AMAX; d += 1) {
        let e = Math.abs(bearing(d) - b); if (e > Math.PI) e = 2 * Math.PI - e;
        if (e < bd) { bd = e; best = d; }
      }
      aim(clamp(best, AMIN, AMAX));
    },
    leave: () => { over = false; aim(A0); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(A0);
  draw(A0);
  return { set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "leeboard",
  means: "A barge's fan-shaped leeboard on its pivot bolt: the board swings down along the side toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[236, 158], [167, 199], [156, 233], null],
  mount,
});
