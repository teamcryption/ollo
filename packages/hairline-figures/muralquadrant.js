/**
 * Mural quadrant: a quarter circle of brass fixed to an observatory wall, its
 * pivot at the top, and a sighting arm that swings along the graduated arc.
 * The pointer is the star: the arm swings to point at it on a spring, and the
 * read-out gives the angle below the horizontal. At rest the arm stands at a
 * third of the arc, bright. The slider is how quickly the arm follows.
 *
 * The pattern: a continuous aim in a vertical plane; the hit inverts the
 * wall's own plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const XC = -46, ZC = 118, RO = 100, RI = 90, REST = 34, FY = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-66, -16, 0], [70, 10, 0], [70, -16, 0], [-66, 10, 0], [-62, -8, 128], [66, -8, 128]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-66, -16, 70, 10, 3, 1.2);
  put(solid(g), prism(P, front, pr, pi, 0, 6));
  const [wr, wi] = rings(-60, -10, 64, 0, 2, 1);
  put(solid(g), prism(P, front, wr, wi, 6, 128));
  const W = (x, z, y = FY) => P(x, y, z);
  const at = (r, a, y) => W(XC + r * Math.cos(a), ZC - r * Math.sin(a), y);
  // the frame: arc band and its two radii, one plate standing off the wall
  const frame = (y) => {
    const pts = [W(XC - 4, ZC + 4, y)];
    for (let i = 0; i <= 24; i++) pts.push(at(RO, (i / 24) * (Math.PI / 2), y));
    return pts;
  };
  mk("path", { class: "sil", d: poly(frame(0)) }, g);
  const face = frame(FY);
  mk("path", { d: poly(face) }, g);
  const hole = [W(XC + 6, ZC - 6)];
  for (let i = 0; i <= 24; i++) hole.push(at(RI, 0.07 + (i / 24) * (Math.PI / 2 - 0.14), FY));
  let lines = poly(hole);
  for (let i = 1; i < 9; i++) { const a = (i / 18) * Math.PI; lines += seg(at(RI, a, FY), at(RO - 3, a, FY)); }
  mk("path", { class: "nf lo", d: lines }, g);
  const arm = mk("path", { class: "sil hi" }, g);
  const pin = flatDot(g, C, 2.2, "dot m");
  place(pin, W(XC, ZC, FY + 4));
  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";

  function draw() {
    const key = ang.x.toFixed(2);
    if (key === last) return;
    last = key;
    const a = (ang.x * Math.PI) / 180, d = [Math.cos(a), -Math.sin(a)], n = [Math.sin(a), Math.cos(a)];
    const pts = [];
    for (const y of [FY + 1, FY + 3]) for (const [s, w] of [[-8, -3], [-8, 3], [RO + 6, 3], [RO + 6, -3]]) {
      pts.push(W(XC + d[0] * s + n[0] * w, ZC + d[1] * s + n[1] * w, y));
    }
    arm.setAttribute("d", poly(hull(pts)));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  // the wall's front plane is flat: invert its projection once
  const O = W(0, 0), A = W(1, 0).map((v, i) => v - O[i]), Z = W(0, 1).map((v, i) => v - O[i]);
  const det = A[0] * Z[1] - A[1] * Z[0];
  function aim(deg) {
    ang.t = deg ?? REST;
    read.textContent = deg == null ? "rest" : `${Math.round(deg)}°`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - O[0], dy = p[1] - O[1];
      const x = (dx * Z[1] - dy * Z[0]) / det - XC, z = ZC - (A[0] * dy - A[1] * dx) / det;
      const r = Math.hypot(x, z);
      if (r < 16 || r > 150 || x < -14 || z < -14) return aim(null);
      aim(clamp((Math.atan2(z, x) * 180) / Math.PI, 2, 88));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "muralquadrant",
  means: "A mural quadrant on its wall: the sighting arm swings along the graduated arc to point at the pointer, reading the angle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[212, 179], [260, 150], [150, 240], null],
  mount,
});
