/**
 * Living room cutaway: two walls of a room with a corner sofa, a low round
 * table on a rug, and a big window behind a pair of curtains. The pointer
 * draws the curtains: from closed at the window's left end to fully open at
 * its right, both at once, their folds packing together as they go. At rest
 * they stand just apart. The slider is how quickly they follow.
 *
 * The pattern: a continuous opening (one spring), read along the window on
 * the wall's plane, which never moves.
 */
const {
  Cam, clamp, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, run, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room's camera and its few builders: a box, an L-shaped solid, marks on a wall or a top. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const soft = (pts, r) => fillet(pts, pts.map(() => r), 3);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  // an L in plan, its outer corner at (x0, y0), both arms t thick
  const ell = (p, x0, y0, x1, y1, t, z0, z1, b = 0.9) => {
    const s = solid(p), i = t - b;
    const c = [P(x1 - b, y0 + b, z1), P(x1 - b, y0 + i, z1), P(x0 + i, y0 + i, z1), P(x0 + i, y1 - b, z1), P(x0 + b, y1 - b, z1)];
    put(s, {
      sil: poly(soft([P(x0, y0, z1), P(x1, y0, z1), P(x1, y0, z0), P(x1, y0 + t, z0), P(x0 + t, y0 + t, z0), P(x0 + t, y1, z0), P(x0, y1, z0), P(x0, y1, z1)], 2.4)),
      crease: open(fillet(c, [0, 2, 2, 2, 0], 3)),
    });
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // an opening in the wall y = y, its far edge d behind the face
  const hole = (p, y, x0, z0, x1, z1, d) => {
    line(p, fy(y, x0, z0, x1, z1), "");
    line(p, open([P(x0 + d, y, z1), P(x0 + d, y, z0 + 0.816 * d), P(x1, y, z0 + 0.816 * d)]));
  };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const walls = ell(g, -T, -T, W, D, T, 0, H);
  // the world x under a screen point, on the wall plane y = y
  const wallX = (p, y) => (p[0] - C.ox) / C.S / Math.SQRT1_2 + y;
  return { C, P, front, g, soft, line, box, ell, fy, fx, top, hole, walls, wallX };
}

const N = 104, H = 70, X0 = 7, X1 = 97, MID = 52, ZR = 64, FOLD = 6, MIN = 11, REST = 0.14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, front, g, line, box, ell, fy, fx, top, hole, wallX } = kit(svg, 1.94, N, N, H);

  // the window: four lights and a hill outside
  hole(g, 0, 13, 27, 91, 60, 3);
  line(g, open([[17, 36], [28, 42], [40, 45], [52, 41], [64, 37], [76, 41], [90, 44]].map(([x, z]) => P(x, 0, z))));
  line(g, poly(circ(3.6, 28).map((q) => P(70 + q.u, 0, 55 + q.v))));
  for (const x of [32.5, 52, 71.5]) line(g, fy(0, x - 0.8, 27, x + 0.8, 60, 0.3), "");
  line(g, fy(0, 13, 49, 91, 50.4, 0.3), "");
  // two pictures on the other wall
  line(g, fx(0, 34, 36, 54, 60), "");
  line(g, fx(0, 37, 39, 51, 57));
  line(g, fx(0, 61, 42, 77, 60), "");

  // the curtains on their rail, behind the sofa
  const cur = [0, 1].map(() => { const s = solid(g); s.sil.classList.add("hi"); return s; });
  line(g, seg(P(4, 3, ZR + 1), P(100, 3, ZR + 1)), "nf sil");

  // the corner sofa: back, seat, arms, cushions
  ell(g, 7, 8, 88, 88, 7, 0, 25, 1.2);
  ell(g, 14, 15, 84, 84, 20, 0, 14, 1.2);
  line(g, open([P(59, 15, 14), P(59, 35, 14), P(59, 35, 4)]) + open([P(15, 59, 14), P(34, 59, 14), P(34, 59, 4)]) + open([P(34, 15, 14), P(34, 35, 14), P(15, 35, 14)]));
  box(g, 82, 8, 89, 36, 0, 19, 2.6, 1.2);
  box(g, 8, 82, 35, 89, 0, 19, 2.6, 1.2);
  const cushion = (x, y, dx, dy) => box(g, x, y, x + dx, y + dy, 14, 24, 1.8, 0.9);
  cushion(17, 16, 4, 14);
  cushion(64, 16, 14, 4);

  // the rug and the table on it
  line(g, top(0, 42, 43, 98, 98, 3), "nf");
  line(g, top(0, 44.5, 45.5, 95.5, 95.5, 2.2));
  put(solid(g), prism(P, front, disc(70, 71, 8), null, 0, 1.4));
  put(solid(g), prism(P, front, disc(70, 71, 2.4), null, 1.4, 11));
  put(solid(g), prism(P, front, disc(70, 71, 16, 56), disc(70, 71, 14.6, 56), 11, 13.4));
  put(solid(g), prism(P, front, disc(66, 70, 3), disc(66, 70, 2), 13.4, 18));

  const wave = (a, b, z) => {
    const pts = [];
    for (let i = 0; i <= FOLD * 8; i++) pts.push(P(a + ((b - a) * i) / (FOLD * 8), 3.4 + (0.9 + (b - a) / 45) * Math.sin((i / 8) * Math.PI * 2), z));
    return pts;
  };
  function draw(o) {
    const w = MID - X0 - o * (MID - X0 - MIN);
    [[X0, X0 + w], [X1 - w, X1]].forEach(([a, b], k) => {
      const up = wave(a, b, ZR), lo = wave(a, b, 2);
      let d = "";
      for (let i = 2; i < FOLD * 8; i += 8) d += seg(up[i], lo[i]);
      put(cur[k], { sil: poly(up.concat(lo.reverse())), crease: d });
    });
  }
  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const A = spring(REST, { ...opt(value), eps: 0.0008 });
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(A, dt);
    if (A.x !== last) draw(clamp(last = A.x, 0, 1));
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    A.t = p ? clamp((wallX(p, 3) - 14) / 70, 0, 1) : REST;
    read.textContent = p ? Math.round(A.t * 100) + "%" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { Object.assign(A, opt(v)); }, destroy: bag.dispose };
}

hairline({
  name: "livingroomplan",
  means: "A living room cut open, with a corner sofa and a big window: the pointer draws the curtains open along the window.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[317, 140], [215, 90], [270, 115], null],
  mount,
});
