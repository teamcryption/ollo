/**
 * Automatic toilet: a round public toilet booth on a plinth, a roof ring and
 * a low dome above, and a curved door that runs on the booth's own wall. The
 * pointer near the booth slides the door round the wall, further the nearer
 * it comes, and the doorway opens behind it. At rest the door stands a hand
 * open, bright. The slider is the furthest slide.
 *
 * The pattern: one part following the pointer on a track (open).
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rad, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 34, RD = R + 1.6, ZT = 64, DZ0 = 5, DZ1 = 56, A0 = 22, AW = 46, REST = 9, CM = 110;
const disc = (r, n = 64) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxS = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-R - 5, -R - 5, 0], [R + 5, R + 5, 0], [R + 5, -R - 5, 0], [-R - 5, R + 5, 0], [0, 0, ZT + 14], [-R - 5, -R - 5, ZT + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // a band of the wall, from angle a0 over aw degrees, as a rounded panel of radius r
  const band = (r, a0, aw, z0, z1, rr) => {
    const L = rad(aw) * r, ring = rrect(0, z0, L, z1, rr, 4), out = [];
    ring.forEach((q, i) => {
      const n = ring[(i + 1) % ring.length], steps = Math.max(1, Math.ceil(Math.abs(n.u - q.u) / 2.5));
      for (let k = 0; k < steps; k++) { const u = q.u + (n.u - q.u) * k / steps, v = q.v + (n.v - q.v) * k / steps, a = rad(a0) + u / r; out.push(P(r * Math.cos(a), r * Math.sin(a), v)); }
    });
    return poly(out);
  };
  put(solid(g), prism(P, front, disc(R + 3), disc(R + 1.8), 0, 3));
  put(solid(g), prism(P, front, disc(R), disc(R - 1.5), 3, ZT));
  // the doorway in the wall, and its sill
  mk("path", { class: "nf lo", d: band(R, A0, AW, DZ0, DZ1, 4) + band(R, A0 + 3, AW - 6, DZ0 + 2, DZ0 + 3.5, 0.6) }, g);
  const door = mk("g", {}, g);
  const sil = mk("path", { class: "sil hi" }, door), cr = mk("path", { class: "nf lo" }, door);
  // the roof: an overhanging ring and a low dome
  put(solid(g), prism(P, front, disc(R + 5), disc(R + 3.6), ZT, ZT + 5));
  put(solid(g), prism(P, front, disc(R - 8, 48), disc(R - 9.5, 48), ZT + 5, ZT + 9));
  put(solid(g), prism(P, front, disc(R - 18, 40), disc(R - 19.5, 40), ZT + 9, ZT + 13));

  const sl = spring(REST);
  let last = NaN;
  function draw(s) {
    if (s === last) return;
    last = s;
    const a0 = A0 - s;
    sil.setAttribute("d", band(RD, a0, AW, DZ0, DZ1, 4));
    const ah = rad(a0 + AW - 6), ax = rad(a0 + 8);
    cr.setAttribute("d", seg(P(RD * Math.cos(ah), RD * Math.sin(ah), 26), P(RD * Math.cos(ah), RD * Math.sin(ah), 34)) +
      band(RD, a0 + 3, AW - 6, DZ1 - 14, DZ1 - 3, 2) + seg(P(RD * Math.cos(ax), RD * Math.sin(ax), DZ0 + 3), P(RD * Math.cos(ax), RD * Math.sin(ax), DZ1 - 18)));
  }

  const B = register(stage, (dt) => { const m = stepS(sl, dt); draw(sl.x); return m; });
  bag.add(B.unregister);

  const mid = P(0, 0, ZT / 2);
  let tgt = null, lastP = null;
  function slide(p) {
    lastP = p;
    let s = REST;
    if (p) {
      const d = Math.hypot(p[0] - mid[0], p[1] - mid[1]);
      if (d < 160) s = maxS * clamp(1 - (d - 30) / 130, 0.3, 1);
    }
    s = Math.round(s);
    if (s === tgt) return;
    tgt = s;
    sl.t = s;
    read.textContent = !p || s === REST ? "rest" : Math.round(rad(s) * CM) + "cm";
    B.wake();
  }
  slide(null);
  bag.add(pointer(stage, { move: slide, leave: () => slide(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxS = v; tgt = null; slide(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "autotoilet",
  means: "A round automatic public toilet: its curved door slides round the booth's wall, further the nearer the pointer comes.",
  rules: [1, 3, 5, 8],
  range: [30, 50, 60],
  tour: [[200, 207], [244, 196], [170, 178], null],
  mount,
});
