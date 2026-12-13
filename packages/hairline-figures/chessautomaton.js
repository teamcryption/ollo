/**
 * Chess automaton: the cabinet of a chess-playing machine, a board inlaid on
 * its lid and two doors on its front that hide the clockwork. The pointer
 * swings the doors open: the nearer it comes to the viewer in front of the
 * cabinet, the wider both doors swing on their hinges and the gears inside
 * show. At rest the doors stand a little ajar, unevenly, the right one
 * bright. The slider is how quickly the doors follow (a stiffer spring).
 *
 * The pattern: a continuous swing on a spring per door; the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, unproj,
  spring, stepS, disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 72, D = 40, H = 44, DW = 30, MAX = 115, REST = [8, 24];
const DZ0 = 9, DZ1 = 39;
const gear = (P, x, z, r, n) => poly(Array.from({ length: n * 2 }, (_, i) => {
  const a = (i / (n * 2)) * Math.PI * 2, rr = i % 2 ? r : r + 1.6;
  return P(x + rr * Math.cos(a), D, z + rr * Math.sin(a));
}));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  const sw = (s, f) => { const a = (f * Math.PI) / 180; return [(s > 0 ? 6 : W - 6) + s * DW * Math.cos(a), D + DW * Math.sin(a)]; };
  fit(C, [[-3, -3, 0], [W + 3, D + 3, 0], [W + 3, -3, 0], [-3, D + 3, 0], [0, 0, H + 2], [W, 0, H + 2], [-8, D + 28, 0], [W + 8, D + 28, 0], sw(1, 90).concat(DZ1), sw(-1, 90).concat(DZ1)], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-3, -3, W + 3, D + 3, 3, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, 4));
  const [cr, ci] = rings(0, 0, W, D, 3, 1.6);
  put(solid(g), prism(P, front, cr, ci, 4, H));
  // the board on the lid: a raised square, its grid, and dots on the dark squares
  const [br, bi] = rings(20, 4, 52, 36, 1.5, 0.8);
  put(solid(g), prism(P, front, br, bi, H, H + 1.4));
  const grid = [];
  for (let i = 1; i < 4; i++) {
    grid.push("M" + P(20 + i * 8, 4.5, H + 1.4).join(",") + "L" + P(20 + i * 8, 35.5, H + 1.4).join(","));
    grid.push("M" + P(20.5, 4 + i * 8, H + 1.4).join(",") + "L" + P(51.5, 4 + i * 8, H + 1.4).join(","));
  }
  mk("path", { class: "nf lo", d: grid.join("") }, g);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) place(flatDot(g, C, 0.9, "dot off"), P(24 + i * 8, 8 + j * 8, H + 1.4));
  // the clockwork behind the doors, on the cabinet's front
  mk("path", { class: "nf lo", d: poly(rrect(6, DZ0, W - 6, DZ1, 2, 4).map((q) => P(q.u, D, q.v))) }, g);
  mk("path", { class: "nf lo", d: gear(P, 24, 25, 8, 14) + gear(P, 41, 17, 5.5, 10) + gear(P, 52, 28, 6.5, 12) }, g);
  for (const [x, z] of [[24, 25], [41, 17], [52, 28]]) mk("path", { class: "nf lo", d: poly(circ(1.4, 12).map((q) => P(x + q.u, D, z + q.v))) }, g);

  const ring = rrect(0, DZ0, DW, DZ1, 2, 4);
  const doors = [1, -1].map((s, k) => ({
    s, hx: s > 0 ? 6 : W - 6, path: mk("path", { class: "sil" }, g), face: mk("path", { class: "nf lo" }, g),
    knob: flatDot(g, C, 1, "dot off"), sp: spring(REST[k], { k: 100 * value, c: 18 * Math.sqrt(value) }), drawn: NaN,
  }));
  function draw(d) {
    const f = d.sp.x;
    if (Math.abs(f - d.drawn) < 0.01) return;
    d.drawn = f;
    const a = (f * Math.PI) / 180, ex = d.s * Math.cos(a), ey = Math.sin(a), nx = -d.s * Math.sin(a), ny = Math.cos(a);
    const F = (u, v, w) => P(d.hx + u * ex + w * nx, D + u * ey + w * ny, v);
    const near = ring.map((q) => F(q.u, q.v, 1.6));
    d.path.setAttribute("d", poly(hull(near.concat(ring.map((q) => F(q.u, q.v, 0))))));
    d.face.setAttribute("d", poly(near));
    place(d.knob, F(DW - 4, 24, 2.2));
  }

  const B = register(stage, (dt) => { let m = false; for (const d of doors) { if (stepS(d.sp, dt)) m = true; draw(d); } return m; });
  bag.add(B.unregister);

  function set(p) {
    let f = -1;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x > -24 && x < W + 24 && y > -30 && y < D + 70) f = Math.round(clamp((y - 18) / 56, 0, 1) * MAX);
    }
    doors.forEach((d, k) => {
      d.sp.t = f < 0 ? REST[k] : f;
      d.path.classList.toggle("hi", f >= 0 || k === 1);
    });
    read.textContent = f < 0 ? "rest" : f + "°";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(p), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { for (const d of doors) { d.sp.k = 100 * v; d.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "chessautomaton",
  means: "A chess automaton's cabinet: the pointer swings its two front doors open, wider the nearer it comes, to show the clockwork.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[198, 147], [170, 210], [138, 246], null],
  mount,
});
