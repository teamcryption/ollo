/**
 * Shopping mall: an atrium cut open at the front. Three levels of shops line
 * the two back walls, the upper two on L-shaped galleries with railings; an
 * escalator climbs to the first, a fountain and a tree stand on the floor.
 * Over it all a barrel-vaulted glass roof runs on a beam, in five bays that
 * telescope. The pointer takes the roof's leading edge along the beam: the
 * bays slide back behind it and the galleries come to light. At rest the
 * roof stands part open, its leading bay bright. The slider is how far the
 * bays may stack.
 *
 * The pattern: one value along an axis, on a spring; the hit is the screen x
 * of the vault's fixed axis.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 108, D = 84, FH = 27, H = 3 * FH, G = 11, N = 5, L = W / N, RISE = 22, REST = 0.55;
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let MAX = value, over = null;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[-5, -5, -5], [W + 5, D + 5, -5], [W + 5, -5, -5], [-5, D + 5, -5], [0, 0, H + 6], [0, D / 2, H + RISE], [W, D / 2, H + RISE]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const path = (d, cls) => mk("path", { d, class: cls }, g);
  const onY = (y, pts) => pts.map(([x, z]) => P(x, y, z)), onX = (x, pts) => pts.map(([y, z]) => P(x, y, z));
  const rr = (u0, v0, u1, v1, r) => rrect(u0, v0, u1, v1, r, 3).map((q) => [q.u, q.v]);

  block(-5, -5, W + 5, D + 5, -5, 0, 4, 1.6);
  block(-4, -4, 0, D, 0, H);
  block(-4, -4, W, 0, 0, H);

  // three levels of shopfronts, each level above its gallery
  for (let k = 0; k < 3; k++) {
    const z = k * FH;
    if (k) {
      const t = (zz) => [P(0, 0, zz), P(W, 0, zz), P(W, G, zz), P(G, G, zz), P(G, D, zz), P(0, D, zz)];
      path(poly([P(G, G, z), P(W, G, z), P(W, G, z - 3), P(G, G, z - 3)]) + poly([P(G, G, z), P(G, D, z), P(G, D, z - 3), P(G, G, z - 3)]), "");
      path(poly([P(W, 0, z), P(W, G, z), P(W, G, z - 3), P(W, 0, z - 3)]) + poly([P(0, D, z), P(G, D, z), P(G, D, z - 3), P(0, D, z - 3)]), "");
      path(poly(t(z)), "sil");
    }
    const nx = [3, 2, 3][k], ny = [2, 3, 2][k], wx = (W - G - 4) / nx, wy = (D - G - 2) / ny;
    for (let i = 0; i < nx; i++) {
      const a = G + 3 + i * wx, b = a + wx - 5, m = lerp(a, b, 0.62);
      path(poly(onY(0, rr(a, z + 0.5, b, z + 15, 1))), "nf");
      path(seg(P(m, 0, z + 0.5), P(m, 0, z + 12)) + seg(P(a, 0, z + 12), P(b, 0, z + 12)), "nf lo");
    }
    for (let i = 0; i < ny; i++) {
      const a = G + 1 + i * wy, b = a + wy - 5, m = lerp(a, b, 0.4);
      path(poly(onX(0, rr(a, z + 0.5, b, z + 15, 1))), "nf");
      path(seg(P(0, m, z + 0.5), P(0, m, z + 12)) + seg(P(0, a, z + 12), P(0, b, z + 12)), "nf lo");
    }
    if (k) {
      let d = "";
      for (let x = G; x <= W; x += (W - G) / 8) d += seg(P(x, G, z), P(x, G, z + 6));
      for (let y = G; y <= D; y += (D - G) / 6) d += seg(P(G, y, z), P(G, y, z + 6));
      path(d, "nf lo");
      path(open([P(W, G, z + 6), P(G, G, z + 6), P(G, D, z + 6)]), "nf");
    }
  }

  // the escalator up to the first gallery
  const ex0 = 46, ex1 = 57, ey = G + 46, sl = (y) => FH * (1 - clamp((y - G) / 42, 0, 1));
  path(poly(onX(ex0, [[G, FH + 6], [G + 42, 6], [ey, 6], [ey, 0], [G + 42, 0], [G, FH]])), "");
  path(poly([P(ex0, G, FH), P(ex1, G, FH), P(ex1, G + 42, 0), P(ex0, G + 42, 0)]), "");
  let st = "";
  for (let i = 1; i < 9; i++) { const y = G + i * 4.66; st += seg(P(ex0, y, sl(y)), P(ex1, y, sl(y))); }
  path(st, "nf lo");
  path(poly(onX(ex1, [[G, FH + 6], [G + 42, 6], [ey, 6], [ey, 0], [G + 34, 0], [G, FH - 5]])), "sil");

  // the tree and the fountain
  const round = (x, y, r, z0, z1) => put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - 1.6), z0, z1));
  round(28, 62, 8, 0, 5);
  const [tx, ty] = P(28, 62, 24);
  path(seg(P(28, 62, 5), P(28, 62, 16)), "nf");
  mk("ellipse", { cx: tx, cy: ty, rx: 17, ry: 17, class: "sil" }, g);
  round(88, 40, 14, 0, 4);
  round(88, 40, 5, 4, 11);
  { const [jx, jy] = P(88, 40, 11); path(`M${jx} ${jy}V${jy - 9}Q${jx + 11} ${jy - 14} ${jx + 13} ${jy + 5}M${jx} ${jy - 9}Q${jx - 11} ${jy - 14} ${jx - 13} ${jy + 5}`, "nf"); }

  // the front beam on its columns
  for (const x of [1, W - 3]) block(x, D - 3, x + 3, D, 0, H - 3, 1, 0.6);
  block(W - 3, 0, W, D, H - 3, H, 1, 0.6);
  block(-4, D - 3, W, D, H - 3, H, 1, 0.6);

  // the vault's five bays, far to near
  const arch = (x, s, n = 22) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return P(x, D / 2 - 1 + Math.cos(a) * (D / 2 + 1) * s, H + Math.sin(a) * RISE * s); });
  const bays = Array.from({ length: N }, (_, i) => ({ i, s: 1 - i * 0.035, sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) }));
  const op = spring(REST, { eps: 0.0005 });
  let last = NaN;
  function draw(o) {
    if (o === last) return;
    last = o;
    for (const b of bays) {
      const x0 = lerp(b.i * L, b.i * 3, o), x1 = x0 + L, a0 = arch(x0, b.s), a1 = arch(x1, b.s);
      b.sil.setAttribute("d", poly(hull(a0.concat(a1))));
      let d = open(a1);
      for (const j of [4, 8, 12]) d += seg(a0[j], a1[j]);
      if (b.i === N - 1) for (const j of [5, 8, 11, 14, 17]) d += seg(a1[j], P(x1, D / 2 - 1 + Math.cos((j / 22) * Math.PI) * (D / 2 + 1) * b.s, H));
      b.cr.setAttribute("d", d);
    }
  }
  const B = register(stage, (dt) => { const m = stepS(op, dt); draw(clamp(op.x, 0, 1)); return m; });
  bag.add(B.unregister);
  bays[N - 1].sil.classList.add("hi");

  const sa = P(L, D / 2, H)[0], sb = P(W, D / 2, H)[0];
  function retarget() {
    op.t = over === null ? REST : clamp(1 - (over - sa) / (sb - sa), 0, MAX);
    read.textContent = over === null ? "rest" : Math.round(op.t * 100) + "%";
    B.wake();
  }
  bag.add(pointer(stage, { move: ([x]) => { over = x; retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { MAX = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "shoppingmall",
  means: "A three-level mall cut open at its atrium: the glass vault slides back to the pointer and the galleries come to light.",
  rules: [1, 3, 5, 6],
  range: [0.6, 0.85, 1],
  tour: [[140, 90], [265, 130], [200, 100], null],
  mount,
});
