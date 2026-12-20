/**
 * Animation studio: a storyboard pinned over the long wall, two animators'
 * desks with their round light discs under the other, and a clay maquette of
 * the hero, all ears and belly, on a turntable in front. The storyboard cards
 * lift off the board round the pointer, the nearest the farthest. At rest one
 * card hangs loose, bright. The slider is how far a card lifts.
 *
 * The pattern: a field with a falloff, staggered tweens; the hit is on the
 * wall's own plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, r2, rings, rrect, seg, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The scene's slab, its two back walls when H is given, and the few builders. X(x), Y(y), Z(z) are the flat planes. */
function kit(svg, S, W, D, H, top = H, T = 4) {
  const C = Cam(45, 0.5, S), t = H ? T : 0;
  fit(C, [[-t, D, -4], [W, -t, -4], [W, D, -4], [-t, -t, top], [-t, D, H], [W, -t, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
  const path = (M, ...pts) => open(pts.map((q) => M(q[0], q[1])));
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
  // a round bar between two world points
  const rod = (p, a, b, r = 0.8, cls = "sil") => line(p, poly(hull([a, b].flatMap((q) => { const c = P(...q); return circ(r * S, 12).map((k) => [c[0] + k.u, c[1] + k.v]); }))), cls);
  // a convex solid from its corners, rounded
  const block = (p, pts, r = 1.6, cls = "sil") => { const h = hull(pts.map((q) => P(...q))); return line(p, poly(fillet(h, h.map(() => r), 4)), cls); };
  box(g, -t, -t, W, D, -4, 0, 3, 1.4);
  if (H) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  // the pointer on an upright plane: [y, z] on x = x, or [x, z] on y = y
  const o = P(0, 0, 0), kx = P(1, 0, 0)[0] - o[0], ky = P(1, 0, 0)[1] - o[1], kz = o[1] - P(0, 0, 1)[1];
  const onY = (p, y) => { const x = y + (p[0] - o[0]) / kx; return [x, (o[1] + (x + y) * ky - p[1]) / kz]; };
  // slides a group by a world offset
  const move = (el, x, y, z) => { const q = P(x, y, z); el.setAttribute("transform", `translate(${r2(q[0] - o[0])} ${r2(q[1] - o[1])})`); };
  return { P, g, X, Y, line, rect, oval, path, box, cyl, rod, block, onY, move };
}

const NX = 5, NZ = 3, X0 = 25, Z0 = 27, DX = 17, DZ = 18, CW = 13.4, CH = 13, FAV = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, X, Y, line, rect, oval, path, box, cyl, rod, block, onY, move } = kit(svg, 1.74, 116, 110, 86);
  let lift = value, over = null;

  // the board, then its cards, each with a little scene on it
  box(g, X0 - 4, 0, X0 + NX * DX + 1, 1.6, Z0 - 5, Z0 + NZ * DZ, 1, 1);
  const deck = mk("g", {}, g), M = Y(3), cards = [];
  const scene = (k, x, z) => {
    const q = (...p) => path(M, ...p.map(([u, v]) => [x + u, z + v]));
    return [
      () => q([2, 5], [5, 9], [7.4, 6], [9, 8], [11.4, 5]) + oval(M, x + 10, z + 10, 1.1),
      () => oval(M, x + 6.7, z + 8.4, 2.4) + q([3.4, 3], [4.4, 5.6], [9, 5.6], [10, 3]),
      () => q([2, 4], [11.4, 4]) + q([4, 4], [4, 8], [6.7, 10.4], [9.4, 8], [9.4, 4]),
      () => oval(M, x + 4.6, z + 7, 1.7) + oval(M, x + 9, z + 7, 1.7) + q([2, 4], [11.4, 4]),
    ][k % 4]();
  };
  for (let j = NZ - 1; j >= 0; j--) for (let i = NX - 1; i >= 0; i--) {
    const x = X0 + i * DX, z = Z0 + j * DZ, e = mk("g", {}, deck), k = j * NX + i;
    const s = solid(e);
    s.sil.setAttribute("d", poly(hull(rrect(x, z, x + CW, z + CH, 1, 3).flatMap((q) => [P(q.u, 1.8, q.v), P(q.u, 3, q.v)]))));
    line(e, rect(M, x + 1.2, z + 2, x + CW - 1.2, z + CH - 1.2, 0.5) + scene(i + j * 2, x, z));
    cards.push({ i, j, k, e, s, y: tween(0), t: 0, last: NaN });
  }

  // a desk: a pedestal of drawers, a raked top with its light disc, a lamp
  const desk = (y) => {
    box(g, 4, y, 28, y + 6, 0, 22, 1.2, 0.8); box(g, 4, y + 25, 28, y + 31, 0, 22, 1.2, 0.8);
    const R = (u, v) => P(30 - u * 27, v, 24 + u * 14);
    block(g, [[2, y - 1, 22], [31, y - 1, 22], [2, y + 32, 22], [31, y + 32, 22], [31, y - 1, 24], [31, y + 32, 24], [2, y - 1, 38], [2, y + 32, 38]], 1.6);
    line(g, poly(rrect(0.03, y + 0.4, 0.97, y + 30.6, 0.02, 2).map((q) => R(q.u, q.v))));
    line(g, poly(circ(1, 40).map((q) => R(0.5 + q.u * 0.4, y + 15.5 + q.v * 12))), "sil");
    line(g, poly(rrect(0.32, y + 9, 0.7, y + 22, 0.02, 2).map((q) => R(q.u, q.v))), "");
    line(g, open([[0.4, 12], [0.5, 13], [0.62, 15.5], [0.5, 18], [0.4, 19]].map((q) => R(q[0], y + q[1]))));
    rod(g, [6, y + 1, 37], [5, y + 1, 56], 0.6); rod(g, [5, y + 1, 56], [15, y + 6, 61], 0.6);
    const c = (r, z) => circ(r, 24).map((q) => P(16 + q.u, y + 7 + q.v, z));
    line(g, poly(hull([...c(4.4, 55), ...c(1.8, 61)])), "sil");
  };
  desk(20);
  const stool = (x, y) => { cyl(g, x, y, 5.4, 0, 1.4, 0); cyl(g, x, y, 1, 1.4, 13, 0); cyl(g, x, y, 6.4, 13, 16, 1.2); };
  stool(43, 36); desk(70); stool(43, 86);

  // the maquette on its turntable: feet, belly, head, two long ears
  const mx = 88, my = 74;
  cyl(g, mx, my, 15, 0, 14, 1.4); cyl(g, mx, my, 12, 14, 16.4, 1.2);
  const S = 1.74, at = (x, y, z) => { const q = P(mx, my, z); return (u, v) => [q[0] + (u * x) * S, q[1] - (v * y) * S]; };
  const blob = (z, rx, ry, cls = "sil") => line(g, poly(circ(1, 40).map((q) => at(rx, ry, z)(q.u, q.v))), cls);
  const part = (dx, z, rx, ry, tilt, cls = "sil") => line(g, poly(circ(1, 36).map((q) => { const c = Math.cos(tilt), s = Math.sin(tilt), [a, b] = [q.u * rx, q.v * ry]; return at(1, 1, z)(dx + a * c - b * s, a * s + b * c); })), cls);
  part(-12, 31, 2.8, 7, -0.6); part(12, 31, 2.8, 7, 0.6);
  blob(30, 11, 12); part(-6, 17.5, 5.4, 3, 0.1); part(6, 17.5, 5.4, 3, -0.1); blob(28.5, 6.8, 7, "nf lo");
  part(-6, 64, 3, 10, 0.22); part(6, 64, 3, 10, -0.22); part(-6, 63.4, 1.3, 7, 0.22, "nf lo"); part(6, 63.4, 1.3, 7, -0.22, "nf lo");
  blob(49, 10.6, 9);
  part(-3.8, 50, 1.2, 1.7, 0, ""); part(3.8, 50, 1.2, 1.7, 0, ""); part(0, 45.6, 2, 1.2, 0, "");

  const B = register(stage, (dt, now) => {
    let m = false;
    for (const c of cards) {
      const v = tval(c.y, now);
      if (v !== c.last) { c.last = v; move(c.e, 0, v, v * 0.5); }
      if (!tdone(c.y, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    over = p;
    let act = cards.find((c) => c.k === FAV), now = performance.now();
    if (p) {
      const [x, z] = onY(p, 3), i = clamp(Math.floor((x - X0 + 1.8) / DX), 0, NX - 1), j = clamp(Math.floor((z - Z0 + 2.5) / DZ), 0, NZ - 1);
      act = cards.find((c) => c.i === i && c.j === j);
    }
    for (const c of cards) {
      const d = Math.hypot(c.i - act.i, c.j - act.j);
      c.t = p ? lift * clamp(1 - d * 0.3, 0.1, 1) : c === act ? 7 : c.k % 4 === 1 ? 2 : 0;
      tset(c.y, c.t, now, d * 45);
      c.s.sil.classList.toggle("hi", c === act);
    }
    // a card that stands farther out covers its neighbours
    for (const c of cards.slice().sort((a, b) => a.t - b.t)) deck.append(c.e);
    read.textContent = p ? "frame " + ((NZ - 1 - act.j) * NX + act.i + 1) : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "animationstudio",
  means: "An animation studio with light desks and a clay hero: the storyboard cards lift off the wall round the pointer.",
  rules: [1, 2, 3, 5, 8],
  range: [8, 20, 24],
  tour: [[274, 123], [230, 131], [316, 117], null],
  mount,
});
