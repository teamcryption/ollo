/**
 * Brewery: a brewhouse cut open, three copper kettles on a low platform and a
 * row of cone-bottomed fermenters behind them, joined by pipework overhead.
 * The pointer throws back the dome of the kettle it is over and the domes
 * beside it follow a little, staggered from it. At rest the domes stand
 * barely ajar, uneven, the middle one bright. The slider is how far a dome
 * swings.
 *
 * The pattern: one of many in a single row (riffle), picked by resting screen x.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, ringAt, rrect, run, seg,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const W = 130, D = 98, H = 80, T = 4, KX = [24, 65, 106], KY = 70, R = 17.5, KZ = 25, REST = [6, 13, 3], FAV = 1, STEP = 60, Q = Math.SQRT1_2;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 1.68);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const arc = (x, y, r, z) => open(ringAt(P, run(disc(x, y, r), front), z));
  const stack = (p, x, y, rs, cls = "sil") => line(p, poly(hull(rs.flatMap(([r, z]) => ringAt(P, disc(x, y, r), z)))), cls);

  // the slab and the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - 1, -1, H), P(-1, -1, H), P(-1, D - 1, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  // two round-headed factory windows
  for (const y of [42, 72]) {
    const head = (r, o = 0) => [P(0, y - r, 24 + o), ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI - (i / 12) * Math.PI; return P(0, y + r * Math.cos(a), 54 + r * Math.sin(a)); }), P(0, y + r, 24 + o)];
    line(g, poly(head(11)), "");
    line(g, seg(P(0, y, 24), P(0, y, 65)) + seg(P(0, y - 11, 39), P(0, y + 11, 39)) + seg(P(0, y - 11, 54), P(0, y + 11, 54)));
  }

  // the fermenters: a cone on legs, a tall shell, a domed head, a pipe up to the main
  const FX = [20, 50, 80, 110];
  box(g, 10, 12, 124, 14.4, 73, 75.4, 1, 0.6);
  for (const x of FX) {
    const y = 18;
    box(g, x - 1.1, y - 1.1, x + 1.1, y + 1.1, 60, 73, 0.8, 0.5);
    for (const [u, v] of [[-8, 4], [4, -8], [7, 7]]) box(g, x + u - 0.8, y + v - 0.8, x + u + 0.8, y + v + 0.8, 0, 24, 0.6, 0.4);
    stack(g, x, y, [[2.6, 7], [12, 21], [12, 56], [9, 60.5], [4, 62.5]]);
    line(g, arc(x, y, 12, 22) + arc(x, y, 12, 55) + arc(x, y, 12, 38));
  }
  // the transfer pipe along the floor, the platform and its steps
  box(g, 14, 39, 122, 41.4, 3, 5.4, 1, 0.6);
  box(g, 2, 49, 128, 92, 0, 5, 3, 1.2);
  box(g, 52, 92, 78, 96.5, 0, 2.6, 1, 0.8);

  // the kettles: a bellied pan, a mouth with the wort in it, a dome hinged at the back
  const hinge = [-Q * R, -Q * R];
  const kettles = KX.map((x, k) => {
    const grp = mk("g", {}, g);
    stack(grp, x, KY, [[12, 5], [R - 0.8, 10], [R, 14], [R, KZ]]);
    line(grp, arc(x, KY, R, KZ - 3) + arc(x, KY, R - 1, 10.5));
    line(grp, poly(ringAt(P, disc(x, KY, R), KZ)), "");
    line(grp, poly(ringAt(P, disc(x, KY, R - 2.4), KZ)));
    const neck = line(grp, "", "sil"), dome = line(grp, "", "sil"), rim = line(grp, "", ""), band = line(grp, "");
    return { x, sx: P(x, KY, KZ)[0], neck, dome, rim, band, a: tween(REST[k]), last: NaN };
  });
  // a ring of the dome, r about its axis and h over the rim, swung back by a
  const tilt = (x, r, h, a, ring = disc(0, 0, r)) => ring.map(({ u, v }) => {
    const w = (u - hinge[0] + v - hinge[1]) * Q, s = (u - v) * Q, c = Math.cos(a), n = Math.sin(a), ww = w * c - h * n;
    return P(x + hinge[0] + ww * Q + s * Q, KY + hinge[1] + ww * Q - s * Q, KZ + w * n + h * c);
  });
  function draw(k, deg) {
    if (deg === k.last) return;
    k.last = deg;
    const a = rad(deg), up = deg > 30;
    const ds = []; for (let i = 0; i <= 6; i++) { const t = (i / 6) * 1.2; ds.push(...tilt(k.x, R * Math.cos(t), 15 * Math.sin(t), a)); }
    k.dome.setAttribute("d", poly(hull(ds)));
    k.neck.setAttribute("d", poly(hull([[5.4, 13], [3, 18], [3, 28]].flatMap(([r, h]) => tilt(k.x, r, h, a)))));
    k.rim.setAttribute("d", up ? poly(tilt(k.x, R, 0, a)) : "");
    k.band.setAttribute("d", up ? poly(tilt(k.x, R - 2.4, 0, a)) : open(tilt(k.x, 0, 2.6, a, run(disc(0, 0, R - 0.3), front))));
    if (up !== k.up) { k.up = up; if (up) k.dome.before(k.neck); else k.dome.after(k.neck); }
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const k of kettles) { draw(k, tval(k.a, now)); if (!tdone(k.a, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -1;
  function choose(a) {
    const now = performance.now(), from = a < 0 ? act : a;
    act = a;
    kettles.forEach((k, i) => {
      const d = Math.abs(i - a);
      tset(k.a, a < 0 ? REST[i] : d === 0 ? most : most * (d === 1 ? 0.55 : 0.3), now, from < 0 ? 0 : Math.abs(i - from) * STEP);
      const hi = i === (a < 0 ? FAV : a);
      k.dome.classList.toggle("hi", hi); k.rim.classList.toggle("hi", hi);
    });
    read.textContent = a < 0 ? "rest" : Math.round(most) + "°";
    B.wake();
  }
  const pick = ([x]) => kettles.reduce((b, k, i) => (Math.abs(x - k.sx) < Math.abs(x - kettles[b].sx) ? i : b), 0);
  choose(-1);
  bag.add(pointer(stage, { move: (p) => choose(pick(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; if (act >= 0) choose(act); }, destroy: bag.dispose };
}

hairline({
  name: "breweryhall",
  means: "A brewery cut open: the copper dome under the pointer swings back off its kettle and the others follow a little.",
  rules: [1, 2, 4, 6],
  range: [40, 78, 88],
  tour: [[150, 190], [200, 210], [250, 230], null],
  mount,
});
