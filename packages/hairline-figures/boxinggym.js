/**
 * Boxing gym: a raised ring with three ropes, corner pads, a stool and steps,
 * a mirror and high windows on the walls, and two heavy bags hanging from a
 * beam beside it. The pointer pushes the bags: each swings away on its chains,
 * the nearer one further. At rest both hang a little off plumb, one bright.
 * The slider is how hard the push is.
 *
 * The pattern: a pendulum on two springs per part; the push is measured from
 * the bag's plumb line, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, register, put, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room: a slab, two back walls as one L, and builders for boxes, drums, soft bars and marks on a face. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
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
  // the hull of small balls at world points: a rod, a soft panel, a cushion
  const soft = (pts, r) => poly(hull(pts.flatMap((a) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); })));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  const holeX = (p, x, y0, z0, y1, z1, d) => {
    line(p, fx(x, y0, z0, y1, z1), "");
    line(p, open([P(x, y0 + d, z1), P(x, y0 + d, z0 + 0.816 * d), P(x, y1, z0 + 0.816 * d)]));
  };
  const holeY = (p, y, x0, z0, x1, z1, d) => {
    line(p, fy(y, x0, z0, x1, z1), "");
    line(p, open([P(x0 + d, y, z1), P(x0 + d, y, z0 + 0.816 * d), P(x1, y, z0 + 0.816 * d)]));
  };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, line, box, cyl, soft, fy, fx, top, holeX, holeY };
}
const HOOK = 78, CH = 17, LEN = 40, R = 10, BY = 102;
const BAGS = [{ x: 16, rest: [0.12, -0.14] }, { x: 44, rest: [0.26, -0.14] }], FAV = 1;
const [RX0, RY0, RX1, RY1] = [44, 6, 120, 77];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, box, cyl, soft, fx, fy, holeY } = kit(svg, 1.6, 126, 122, 86);
  let push = value;

  // a long mirror on one wall, high windows on the other
  for (const y of [10, 38, 66]) {
    line(g, fx(0, y, 10, y + 27, 60, 0.8), "");
    line(g, seg(P(0, y + 7, 40), P(0, y + 17, 53)) + seg(P(0, y + 6, 29), P(0, y + 20, 47)));
  }
  for (const x of [18, 54, 90]) { holeY(g, 0, x, 52, x + 28, 76, 3); line(g, seg(P(x + 15.5, 0, 54.5), P(x + 15.5, 0, 76))); }

  // the ring: skirt, mat, four posts with pads, three ropes a side
  box(g, RX0 + 2, RY0 + 2, RX1 - 2, RY1 - 2, 0, 13, 2, 0.6);
  box(g, RX0, RY0, RX1, RY1, 13, 16, 3, 1.6);
  const a = 6, posts = [[RX0 + a, RY0 + a], [RX1 - a, RY0 + a], [RX0 + a, RY1 - a], [RX1 - a, RY1 - a]];
  const ropes = (i, j) => { for (const z of [25, 33, 41]) line(g, soft([[...posts[i], z], [...posts[j], z]], 0.55), ""); };
  const post = (i) => {
    const [x, y] = posts[i], dx = x < 80 ? 1 : -1, dy = y < 44 ? 1 : -1;
    const pad = () => line(g, soft([[x + dx * 3, y + dy * 3, 23], [x + dx * 3, y + dy * 3, 43]], 2.3), "sil");
    if (dx + dy < 0) pad();
    cyl(g, x, y, 2, 16, 47, 0.7);
    if (dx + dy >= 0) pad();
  };
  ropes(0, 1); ropes(0, 2);
  post(0); post(1); post(2);
  // the corner stool, out on the mat
  for (const [x, y] of [[61, 30], [66, 30], [66, 25]]) line(g, soft([[x, y, 16], [x, y, 23]], 0.7), "sil");
  cyl(g, 63, 27, 5.4, 23, 25.5, 1);
  ropes(1, 3); ropes(2, 3);
  post(3);
  // steps up to the mat
  box(g, 90, RY1, 110, RY1 + 7, 0, 11, 1, 0.8);
  box(g, 90, RY1 + 7, 110, RY1 + 14, 0, 5.5, 1, 0.8);

  // the beam the bags hang from, out of the wall and onto a post
  box(g, 80, BY - 3, 86, BY + 3, 0, HOOK, 1.2, 0.8);
  box(g, 0, BY - 2.6, 88, BY + 2.6, HOOK, HOOK + 5, 1, 0.8);
  const bags = BAGS.map((b) => {
    const grp = mk("g", {}, g);
    box(grp, b.x - 2.4, BY - 3.6, b.x + 2.4, BY + 3.6, HOOK - 1.6, HOOK + 6, 0.8, 0.5);
    return { ...b, chain: line(grp, "", "nf"), s: solid(grp), seam: line(grp, ""), tx: spring(b.rest[0]), ty: spring(b.rest[1]), last: "" };
  });
  function hang(b) {
    const x = b.tx.x, y = b.ty.x, th = Math.hypot(x, y) || 1e-6, s = Math.sin(th) / th, ax = [x * s, y * s, -Math.cos(th)];
    // two directions across the bag's axis
    const n = Math.hypot(ax[2], ax[0]), e1 = [-ax[2] / n, 0, ax[0] / n];
    const e2 = [ax[1] * e1[2] - ax[2] * e1[1], ax[2] * e1[0] - ax[0] * e1[2], ax[0] * e1[1] - ax[1] * e1[0]];
    const ring = (d, r) => Array.from({ length: 40 }, (_, i) => {
      const t = i * Math.PI / 20, c = Math.cos(t), q = Math.sin(t), v = [0, 1, 2].map((k) => e1[k] * c + e2[k] * q);
      return { p: P(b.x + ax[0] * d + v[0] * r, BY + ax[1] * d + v[1] * r, HOOK - 2 + ax[2] * d + v[2] * r), on: v[0] * 0.612 + v[1] * 0.612 + v[2] * 0.5 > 0 };
    });
    const half = (d) => { const q = ring(d, R), i = q.findIndex((o, k) => o.on && !q[(k + 39) % 40].on); return open(Array.from({ length: 40 }, (_, k) => q[(i + k) % 40]).filter((o) => o.on).map((o) => o.p)); };
    const pts = (d, r) => ring(d, r).map((o) => o.p), lid = pts(CH, R - 2.4);
    b.chain.setAttribute("d", [4, 14, 24, 34].map((i) => seg(P(b.x, BY, HOOK - 2), lid[i])).join(""));
    put(b.s, { sil: poly(hull([...pts(CH, R - 1.2), ...pts(CH + 1.4, R), ...pts(CH + LEN - 2, R), ...pts(CH + LEN, R - 1.6)])), crease: poly(lid) });
    b.seam.setAttribute("d", half(CH + 8) + half(CH + LEN - 9));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const b of bags) {
      const i = stepS(b.tx, dt), j = stepS(b.ty, dt), key = b.tx.x.toFixed(4) + b.ty.x.toFixed(4);
      m = m || i || j;
      if (key !== b.last) { b.last = key; hang(b); }
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let act = FAV;
    const q = p && unproj(C, p[0], p[1], 42);
    const far = (b) => Math.hypot(q[0] - b.x, q[1] - BY);
    if (p) act = far(bags[0]) < far(bags[1]) ? 0 : 1;
    // each bag's swing stops short of the wall, the post and the ring
    bags.forEach((b, k) => {
      const d = p && far(b), w = p && 0.66 * push * Math.max(0.45, 1 - Math.max(0, d - 30) / 160) / Math.max(d, 8);
      b.tx.t = p ? clamp((b.x - q[0]) * w, k ? -0.2 : -0.08, 0.38) : b.rest[0];
      b.ty.t = p ? clamp((BY - q[1]) * w, -0.27, 0.5) : b.rest[1];
      b.s.sil.classList.toggle("hi", k === act);
    });
    read.textContent = p ? Math.round(Math.hypot(bags[act].tx.t, bags[act].ty.t) * 57.3) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { push = v; }, destroy: bag.dispose };
}

hairline({
  name: "boxinggym",
  means: "A boxing gym: two heavy bags hang beside the raised ring and swing away on their chains when the pointer pushes them.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.2],
  tour: [[165, 165], [85, 170], [130, 215], null],
  mount,
});
