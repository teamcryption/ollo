/**
 * Hotel rooftop: a roof deck behind a low parapet, with the stair hut and its
 * door in the far corner, two lounge sofas round a low table, a rail along
 * the open edges, and four tall mushroom patio heaters. The pointer walks the
 * deck: the heater nearest it fires up, its glass tube growing and lifting
 * the hood, and heaters within reach fire halfway, staggered by distance.
 * At rest one heater burns, bright. The slider is the reach.
 *
 * The pattern: a falloff on the floor's plane, one tween per heater; the
 * hit is on a fixed plane through the deck, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 96, D = 70, T = 3, HP = 7, PZ = 25;
const HEAT = [[24, 22], [82, 18], [84, 56], [24, 62]], REST = [0.25, 0, 1, 0], FAV = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, 30], [84, 56, PZ + 21], [24, 62, PZ + 21]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const W3 = (pts) => pts.map((q) => P(...q));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const at = (x, y, r) => circ(r, 32).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (s, x, y, r, z0, z1, b) => put(s, prism(P, front, at(x, y, r), b ? at(x, y, r - b) : null, z0, z1));

  // the roof slab and its parapet on the two far sides
  box(g, -T, -T, W, D, -5, 0, 3, 1.4);
  const par = solid(g), b = 0.8, i = T - b;
  put(par, {
    sil: poly(fillet(W3([[-T, -T, HP], [W, -T, HP], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, HP]]), [1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 1.6], 3)),
    crease: open(fillet(W3([[W - b, b - T, HP], [W - b, i - T, HP], [i - T, i - T, HP], [i - T, D - b, HP], [b - T, D - b, HP]]), [0, 1.4, 1.4, 1.4, 0], 3)),
  });
  // deck boards, as dim lines on the floor
  mk("path", { class: "nf lo", d: [14, 28, 42, 56].map((y) => seg(P(2, y, 0), P(W - 4, y, 0))).join("") }, g);

  // the stair hut: walls, a door, a roof with an overhang
  const hut = mk("g", {}, g);
  box(hut, 0, 0, 22, 18, 0, 24, 1.6, 0.9);
  mk("path", { class: "nf lo", d: poly([[7, 0], [15, 0], [15, 17], [7, 17]].map(([x, z]) => P(x, 18, z))) + seg(P(13.4, 18, 8), P(13.4, 18, 10)) }, hut);
  box(hut, -1.5, -1.5, 23.5, 19.5, 24, 26.4, 1.2, 0.6);

  // the heaters: base, pole, a glass tube that grows, and the hood on it
  const hs = HEAT.map(([x, y], k) => ({ k, x, y, v: tween(REST[k]), last: NaN }));
  function heater(h) {
    const grp = mk("g", {}, g);
    cyl(solid(grp), h.x, h.y, 4.2, 0, 1.6, 0.7);
    cyl(solid(grp), h.x, h.y, 0.9, 1.6, PZ, 0);
    h.tube = solid(grp);
    h.hood = solid(grp);
  }
  function sofa(x0, y0, x1, y1, backX) {
    const grp = mk("g", {}, g);
    box(grp, x0, y0, x1, y1, 0, 6, 2, 1);
    if (backX) { box(grp, x0, y0, x0 + 3.5, y1, 6, 14, 1.6, 0.7); box(grp, x0 + 3.5, y0, x1, y0 + 3, 6, 10, 1.2, 0.5); box(grp, x0 + 3.5, y1 - 3, x1, y1, 6, 10, 1.2, 0.5); }
    else { box(grp, x0, y0, x1, y0 + 3.5, 6, 14, 1.6, 0.7); box(grp, x0, y0 + 3.5, x0 + 3, y1, 6, 10, 1.2, 0.5); box(grp, x1 - 3, y0 + 3.5, x1, y1, 6, 10, 1.2, 0.5); }
  }
  heater(hs[0]);
  sofa(46, 22, 72, 33, false);
  sofa(32, 34, 43, 60, true);
  cyl(solid(g), 56, 47, 6.5, 0, 5, 0.9);
  heater(hs[3]); heater(hs[1]); heater(hs[2]);
  // the rail along the two open edges
  const rail = mk("g", {}, g);
  for (let y = 4; y < D; y += 13) box(rail, W - 2, y, W - 0.6, y + 1.4, 0, 11, 0.5, 0.2);
  for (let x = 4; x < W - 6; x += 13) box(rail, x, D - 2, x + 1.4, D - 0.6, 0, 11, 0.5, 0.2);
  box(rail, W - 2.2, 0, W - 0.4, D, 11, 12.4, 0.8, 0.4);
  box(rail, 0, D - 2.2, W - 2.2, D - 0.4, 11, 12.4, 0.8, 0.4);

  function draw(h, v) {
    if (v === h.last) return;
    h.last = v;
    const z = PZ + 1.5 + 14 * v;
    cyl(h.tube, h.x, h.y, 2, PZ, z, 0.6);
    h.hood.sil.setAttribute("d", poly(hull(ringAt(P, at(h.x, h.y, 8.5), z).concat(ringAt(P, at(h.x, h.y, 1.8), z + 5)))));
    h.hood.cr.setAttribute("d", open(ringAt(P, run(at(h.x, h.y, 7.6), front), z + 0.6)));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    hs.forEach((h) => { draw(h, tval(h.v, now)); if (!tdone(h.v, now)) m = true; });
    return m;
  });
  bag.add(B.unregister);

  let key = "";
  function aim(pt) {
    const now = performance.now();
    let near = -1, bd = Infinity;
    if (pt) hs.forEach((h) => { const d = Math.hypot(pt[0] - h.x, pt[1] - h.y); if (d < bd) { bd = d; near = h.k; } });
    const R = 30 + reach * 0.5;
    const lv = hs.map((h) => (!pt ? REST[h.k] : h.k === near ? 1 : Math.hypot(pt[0] - h.x, pt[1] - h.y) < R ? 0.5 : 0));
    if (lv.join() + near === key) return;
    key = lv.join() + near;
    hs.forEach((h) => {
      tset(h.v, lv[h.k], now, pt ? clamp(Math.hypot(pt[0] - h.x, pt[1] - h.y) * 2, 0, 160) : 0);
      const on = h.k === (pt ? near : FAV);
      h.hood.sil.classList.toggle("hi", on);
      h.tube.sil.classList.toggle("hi", on);
    });
    read.textContent = pt ? lv.filter((v) => v >= 0.5).length + " lit" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 12); aim(x < -10 || x > W + 8 || y < -10 || y > D + 8 ? null : [x, y]); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelrooftop",
  means: "A hotel roof terrace: the patio heater nearest the pointer fires up and lifts its hood, the ones within reach fire halfway.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[184, 143], [274, 182], [222, 211], [126, 172], null],
  mount,
});
