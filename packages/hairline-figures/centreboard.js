/**
 * Centreboard: a dinghy's bottom panel with the centreboard trunk standing
 * along its middle, a pivot pin through the trunk's side, and the board
 * itself, a rounded blade that swings down out of the trunk's slot below the
 * hull. The pointer is where the board should point: it pivots toward it on
 * a spring. At rest the board hangs part-way down, bright. The slider is how
 * stiffly the board follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * is the pointer's bearing from the pin, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XP = -30, ZP = 8, L = 62, W = 7, T = 1.4, A0 = 44, AMIN = 4, AMAX = 90;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-56, -12, -4], [56, 12, -4], [56, -12, 0], [-56, 12, 0], [XP + 6, 0, ZP - L - 2], [XP + 74, 0, 20]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the board, painted first: the hull and the trunk cover what is inside
  const outline = rrect(-4, -W, L, W, 5, 6);
  const board = mk("path", { class: "sil hi" }, g), face = mk("path", { class: "nf lo" }, g);
  // the bottom panel, a thin plate with a second line for its thickness
  const [hr, hi] = rings(-56, -12, 56, 12, 10, 1.6);
  put(solid(g), prism(P, front, hr, hi, -4, 0));
  // the trunk along the middle, with the pin on its near side
  const [tr, ti] = rings(XP - 9, -3, XP + 72, 3, 2.5, 0.9);
  put(solid(g), prism(P, front, tr, ti, 0, 20));
  const pin = mk("circle", { class: "dot m", r: 2 }, g);
  const pp = P(XP, 3, ZP);
  pin.setAttribute("cx", pp[0]); pin.setAttribute("cy", pp[1]);

  const ang = spring(A0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw(deg) {
    const d = Math.round(deg * 20) / 20;
    if (d === last) return;
    last = d;
    const a = (d * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const side = (y) => outline.map((q) => P(XP + q.u * ca + q.v * sa, y, ZP - q.u * sa + q.v * ca));
    const near = side(T), far = side(-T);
    board.setAttribute("d", poly(hull(near.concat(far))));
    face.setAttribute("d", seg(P(XP + 8 * ca, T, ZP - 8 * sa), P(XP + (L - 8) * ca, T, ZP - (L - 8) * sa)));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  // the bearing of a board angle, on screen, from the pin
  const bearing = (deg) => {
    const a = (deg * Math.PI) / 180, q = P(XP + 40 * Math.cos(a), 0, ZP - 40 * Math.sin(a));
    return Math.atan2(q[1] - pp[1], q[0] - pp[0]);
  };
  function aim(deg) {
    ang.t = deg;
    read.textContent = over ? Math.round(deg) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const b = Math.atan2(sy - pp[1], sx - pp[0]);
      over = Math.hypot(sx - pp[0], sy - pp[1]) > 12;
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
  name: "centreboard",
  means: "A dinghy's centreboard in its trunk: the board pivots down out of the slot below the hull toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[220, 147], [164, 204], [149, 215], null],
  mount,
});
