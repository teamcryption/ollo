/**
 * Spa room: a massage bed with warm stones laid along it, a round wooden tub,
 * a shelf of rolled towels and a four-leaf folding screen before the wall.
 * The pointer draws the screen out: from packed at its hinge end to nearly
 * flat along the wall. At rest it stands half folded, bright. The slider is
 * how quickly it follows.
 *
 * The pattern: a continuous fold (one spring, an angle), read along the wall
 * on a plane that never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room's camera and its few builders: boxes, rounds, loaves, marks on a wall or a top. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a round ended solid between two world points: a loaf, a towel, a stone
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (p, a, b, r, cls = "sil") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // openings through the two walls, their far edges d behind the face
  const holeY = (p, y, x0, z0, x1, z1, d) => {
    line(p, fy(y, x0, z0, x1, z1), "");
    line(p, open([P(x0 + d, y, z1), P(x0 + d, y, z0 + 0.816 * d), P(x1, y, z0 + 0.816 * d)]));
  };
  const holeX = (p, x, y0, z0, y1, z1, d) => {
    line(p, fx(x, y0, z0, y1, z1), "");
    line(p, open([P(x, y0 + d, z1), P(x, y0 + d, z0 + 0.816 * d), P(x, y1, z0 + 0.816 * d)]));
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  // the world x under a screen point, on the plane y = y
  const wallX = (p, y) => (p[0] - C.ox) / C.S / Math.SQRT1_2 + y;
  return { C, P, front, g, line, box, cyl, pill, fy, fx, top, holeY, holeX, wallX };
}
const N = 4, LEAF = 24, HX = 6, HY = 9, TALL = 58, SHUT = 80, FLAT = 14, REST = 64;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, front, line, box, cyl, pill, fy, fx, top, holeX, wallX } = kit(svg, 1.9, 106, 104, 74);
  const oval = (p, x, y, r, z) => line(p, poly(ringAt(P, disc(x, y, r, 40), z)));

  // a round window with a branch on the far wall, over a shelf of towels
  line(g, poly(circ(15, 48).map((q) => P(0, 66 + q.u, 52 + q.v))), "");
  line(g, poly(circ(13, 48).map((q) => P(0, 66 + q.u, 52 + q.v))));
  line(g, open([[77, 45], [70, 49], [64, 55], [59, 62]].map(([y, z]) => P(0, y, z))));
  for (const [y, z, s] of [[73, 47.5, 1], [69, 50, -1], [66, 53, 1], [62, 58, -1]]) line(g, poly(circ(1, 16).map((q) => P(0, y - 1 + q.u * 3.2 + q.v * s, z + s * 3 + q.u * s * 1.6 + q.v * 1.1))));
  box(g, 0, 46, 10, 88, 24, 25.8, 0.9, 0.5);
  for (const [y, z] of [[52, 29], [59, 29], [66, 29], [55.5, 34.6], [62.5, 34.6]]) {
    pill(g, [3, y, z], [8, y, z], 3.2);
    const c = P(10, y, z);
    line(g, poly(circ(1.6 * 1.9, 16).map((q) => [c[0] - 1 + q.u, c[1] + q.v])));
  }
  for (const [y, h] of [[76, 7], [82, 4.5]]) cyl(g, 5, y, 2.2, 25.8, 25.8 + h, 0.6);

  // two towels on a rail, which the open screen hides
  line(g, seg(P(60, 2, 56), P(98, 2, 56)), "nf sil");
  for (const [x, w, z] of [[64, 13, 26], [81, 13, 34]]) {
    box(g, x, 1, x + w, 3.2, z, 57, 0.9, 0.4);
    line(g, seg(P(x, 3.2, z + 4), P(x + w, 3.2, z + 4)) + seg(P(x, 3.2, z + 6), P(x + w, 3.2, z + 6)));
  }

  // the folding screen, painted leaf by leaf from its hinge end
  const leaves = Array.from({ length: N }, () => { const s = solid(g); s.sil.classList.add("hi"); return s; });

  // the massage bed: legs, frame, pad, a pillow, stones and a folded towel
  for (const [x, y] of [[42, 46], [94, 46], [42, 68], [94, 68]]) box(g, x, y, x + 3, y + 3, 0, 12, 0.8, 0.4);
  box(g, 38, 43, 100, 74, 12, 15, 3, 1);
  box(g, 37, 42, 101, 75, 15, 20, 4.5, 1.4);
  box(g, 40, 49, 51, 68, 20, 23.4, 3.4, 1.2);
  for (const x of [58, 66, 74]) cyl(g, x, 58.5, 3.1, 20, 22, 0.8);
  box(g, 82, 42, 94, 75, 20, 21.6, 1.2, 0.7);

  // the tub: staves, two hoops, the water and a ladle's bucket beside it
  const X = 25, Y = 80, R = 19;
  cyl(g, X, Y, R, 0, 20, 2.2);
  oval(g, X, Y, R - 2.6, 18.5);
  const near = disc(X, Y, R, 60).filter((q) => q.nu + q.nv > 0.02).sort((a, b) => (a.nu - a.nv) - (b.nu - b.nv));
  line(g, open(near.map((q) => P(q.u, q.v, 5))) + open(near.map((q) => P(q.u, q.v, 15))) + near.filter((_, i) => i % 3 === 1).map((q) => seg(P(q.u, q.v, 0.6), P(q.u, q.v, 18.4))).join(""));
  for (const [x, y, r] of [[20, 76, 2.6], [29, 84, 2.2], [27, 73, 1.8]]) oval(g, x, y, r, 18.5);

  // three balanced stones and a candle before the bed
  pill(g, [66, 90, 3], [72, 90, 3], 3.4);
  pill(g, [67, 90, 8], [71, 90, 8], 2.5);
  pill(g, [68.4, 90, 11.8], [69.8, 90, 11.8], 1.8);
  cyl(g, 84, 90, 2.8, 0, 6, 0.7);

  function draw(deg) {
    const a = (deg * Math.PI) / 180, dx = LEAF * Math.cos(a), dy = Math.min(LEAF * Math.sin(a), LEAF);
    leaves.forEach((s, k) => {
      const at = (t, z) => P(HX + (k + t) * dx, HY + (k % 2 ? 1 - t : t) * dy, z);
      const pts = fillet([at(0, TALL), at(1, TALL), at(1, 0), at(0, 0)], [1, 1, 1, 1], 3);
      const cell = (t0, z0, t1, z1) => poly([at(t0, z0), at(t1, z0), at(t1, z1), at(t0, z1)]);
      let d = cell(0.1, 14, 0.9, TALL - 3);
      d += seg(at(0.5, 14), at(0.5, TALL - 3)) + [24.3, 34.6, 44.9].map((z) => seg(at(0.1, z), at(0.9, z))).join("") + cell(0.1, 3, 0.9, 11);
      put(s, { sil: poly(pts), crease: d });
    });
  }
  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const A = spring(REST, { ...opt(value), eps: 0.02 });
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(A, dt);
    if (A.x !== last) draw(clamp(last = A.x, FLAT - 4, 84));
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    A.t = p ? lerp(SHUT, FLAT, clamp((wallX(p, HY) - 4) / 76, 0, 1)) : REST;
    read.textContent = p ? Math.round(180 - 2 * A.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { Object.assign(A, opt(v)); }, destroy: bag.dispose };
}

hairline({
  name: "sparoom",
  means: "A spa room with a massage bed, a wooden tub and warm stones: the pointer draws the folding screen open along the wall.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 110], [250, 120], [300, 150], null],
  mount,
});
