/**
 * Property show home: a small gabled house on a lawn, a stepping-stone path to
 * its door, a sales cabin with an awning, three flags on poles and a round
 * tree. The house's front wall is hinged at one corner like a doll's house:
 * the pointer swings it open, the farther left the wider, showing the sofa and
 * stair below and the bed in the attic. At rest it stands just ajar, bright.
 * The slider is how quickly it swings.
 *
 * The pattern: one spring for where; the hit is the pointer's screen x, read
 * against the house's fixed corners.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 16, X1 = 60, Y0 = 18, Y1 = 46, ZW = 38, ZR = 62, ZF = 19, XM = (X0 + X1) / 2, REST = 14, MAX = 104;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-4, 98, -4], [134, 0, -4], [134, 98, -4], [-4, 0, -4], [XM, Y0, ZR + 4], [120, 6, 58]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8, p = g) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const ball = (x, y, z, r) => { const c = P(x, y, z); return circ(r * C.S, 28).map((q) => [c[0] + q.u, c[1] + q.v]); };
  box(-4, 0, 134, 98, -4, 0, 6, 1.8);
  // the path: stepping stones to the door, and a branch to the cabin
  let stones = "";
  for (let k = 0; k < 6; k++) stones += poly(rrect(XM - 5, 50 + k * 8, XM + 5, 55 + k * 8, 2.4, 3).map((q) => P(q.u, q.v, 0)));
  for (let k = 0; k < 5; k++) stones += poly(rrect(XM + 12 + k * 10, 70, XM + 18 + k * 10, 76, 2.4, 3).map((q) => P(q.u, q.v, 0)));
  line(stones);
  // three flags on poles behind the cabin, each a pennant with a wave in it
  const flags = [76, 96, 116].map((x, k) => {
    box(x - 0.9, 5.1, x + 0.9, 6.9, 0, 50, 0.8, 0.4);
    line(poly(ball(x, 6, 51, 1.2)), "");
    return { x, k, el: line("", "") };
  });
  // the house, inside first: the back wall, the far side wall's inner face, floors and rooms
  const gable = (y) => [P(X0, y, 0), P(X1, y, 0), P(X1, y, ZW), P(XM, y, ZR), P(X0, y, ZW)];
  line(poly(gable(Y0)), "sil");
  line(poly([P(X0, Y0, 0), P(X0, Y1, 0), P(X0, Y1, ZW), P(X0, Y0, ZW)]), "");
  line(fy(Y0, 22, 24, 30, 32) + fy(Y0, 41, 4, 53, 12));
  // the stair up the back wall, the sofa, the upper floor, the bed under the roof
  let st = "";
  for (let k = 0; k < 6; k++) st += poly([P(42 + k * 2.6, Y0 + 0.5, k * 3.2), P(42 + k * 2.6, Y0 + 0.5, (k + 1) * 3.2), P(44.6 + k * 2.6, Y0 + 0.5, (k + 1) * 3.2)]);
  line(st, "");
  box(19, 26, 26, 42, 0, 9, 1.6, 0.8);
  box(26, 26, 38, 42, 0, 5, 1.6, 0.8);
  box(X0, Y0, X1, Y1, ZF - 2, ZF, 0.6, 0.6);
  box(19, 28, 25, 42, ZF, ZF + 10, 1.4, 0.8);
  box(25, 28, 42, 42, ZF, ZF + 5, 1.6, 0.8);
  box(34, 30, 41, 40, ZF + 5, ZF + 7.5, 2, 0.8);
  // the near side wall, with its windows, and the roof's two slopes
  box(X1 - 2, Y0, X1, Y1, 0, ZW, 0.6, 0.6);
  line(fx(X1, 24, 6, 40, 15) + fx(X1, 24, 24, 40, 33) + seg(P(X1, 32, 6), P(X1, 32, 15)) + seg(P(X1, 32, 24), P(X1, 32, 33)));
  const roof = (x0, x1, z0, z1) => { const a = [[x0, Y0 - 3, z0], [x1, Y0 - 3, z1], [x1, Y1 + 1, z1], [x0, Y1 + 1, z0]]; return a.concat(a.map(([x, y, z]) => [x, y, z - 3])).map((q) => P(...q)); };
  const eave = (side) => { const h = hull(roof(...side)); return poly(fillet(h, h.map(() => 1.2), 3)); };
  line(eave([X0 - 4, XM, ZW - 4, ZR + 1.5]), "sil");
  line(eave([XM, X1 + 4, ZR + 1.5, ZW - 4]), "sil");
  line(seg(P(XM, Y0 - 3, ZR + 1.5), P(XM, Y1 + 1, ZR + 1.5)) + seg(P(X1 + 3, Y0 - 2, ZW - 3.4), P(X1 + 3, Y1, ZW - 3.4)));

  // the sales cabin: a long box with a window band, a door, a flat roof and an awning
  box(84, 30, 120, 52, 0, 22, 1.4, 1);
  box(82.5, 28.5, 121.5, 53.5, 22, 24.4, 1.4, 1);
  line(fy(52, 88, 9, 104, 18) + fy(52, 108, 0, 116, 18) + seg(P(96, 52, 9), P(96, 52, 18)) + seg(P(114.5, 52, 7), P(114.5, 52, 9.5)));
  line(poly([P(86, 52, 20), P(106, 52, 20), P(106, 58, 16), P(86, 58, 16)]), "");
  // the tree: a trunk and a round crown
  box(123, 80, 126, 83, 0, 10, 0.8, 0.4);
  line(poly(ball(124.5, 81.5, 19, 9)), "sil");
  line(open(ball(124.5, 81.5, 19, 6.4).slice(14, 24)));

  // the front wall: a gable plate hinged at (X0, Y1), door and windows on its face
  const wall = mk("g", {}, g), wsil = mk("path", { class: "sil" }, wall), wface = mk("path", { class: "nf lo" }, wall);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const a = deg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), nx = -sa * 1.6, ny = ca * 1.6;
    const W = (u, z, o = 0) => P(X0 + u * ca + nx * o, Y1 + u * sa + ny * o, z);
    const L = X1 - X0 - 1, shape = (o) => [W(0, 0, o), W(L, 0, o), W(L, ZW, o), W(L / 2, ZR - 1.5, o), W(0, ZW, o)];
    const h = hull(shape(0).concat(shape(1)));
    wsil.setAttribute("d", poly(fillet(h, h.map(() => 1), 3)));
    const out = ca - sa > 0, o = out ? 1 : 0, rect = (u0, z0, u1, z1) => poly([W(u0, z0, o), W(u1, z0, o), W(u1, z1, o), W(u0, z1, o)]);
    wface.setAttribute("d", out
      ? rect(L / 2 - 5, 0, L / 2 + 5, 17) + rect(5, 6, 14, 15) + rect(L - 14, 6, L - 5, 15) + rect(L / 2 - 4, 24, L / 2 + 4, 33) + poly(circ(2.2 * C.S, 16).map((q) => { const c = W(L / 2, 46, 1); return [c[0] + q.u, c[1] + q.v]; }))
      : rect(1.5, ZF - 2, L - 1.5, ZF) + rect(L / 2 - 5, 0, L / 2 + 5, 17) + rect(5, 24, 15, 32));
    for (const f of flags) {
      const w = (t) => Math.sin(t * 3 + deg / 18 + f.k) * 1.6;
      const pts = [];
      for (let k = 0; k <= 6; k++) pts.push(P(f.x + k * 2.6, 6 + w(k / 6), 48 - k * 0.55));
      for (let k = 6; k >= 0; k--) pts.push(P(f.x + k * 2.6, 6 + w(k / 6), 38 + k * 0.55));
      f.el.setAttribute("d", poly(pts));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, MAX)); return m; });
  bag.add(B.unregister);
  wsil.classList.add("hi");

  const xl = P(X0, Y1 + 40, 0)[0], xr = P(X1 + 26, Y0, 0)[0];
  function aim(p) {
    const on = p && p[0] < xr + 40;
    sp.t = on ? lerp(MAX, 6, clamp((p[0] - xl) / (xr - xl), 0, 1)) : REST;
    read.textContent = on ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "siteoffice",
  means: "A show home with a sales cabin and flags: its front wall swings open like a doll's house, wider as the pointer goes left.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[290, 200], [200, 190], [125, 176], null],
  mount,
});
