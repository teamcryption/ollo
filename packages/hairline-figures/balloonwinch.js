/**
 * Balloon winch: a cable drum between two side frames on a skid, a crank on
 * its near end, and a captive balloon flying on the cable, a round envelope
 * with its rigging and a basket under it. The pointer's height is how high to
 * fly: the drum turns and pays out (or hauls in) cable on a spring, the crank
 * and the spokes go round with it, and the balloon rises toward the pointer.
 * At rest it rides low on a short cable, the envelope bright.
 *
 * The pattern: a continuous value (spring) read off the pointer's height,
 * which the figure's motion never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 46, BY = -40, AX = 26, RD = 8, RF = 12, RB = 19, LO = 40, HI = 88, REST = 52;

function mount({ stage, svg, read }) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[-24, -22, 0], [24, 22, 0], [24, -22, 0], [-24, 22, 0], [BX - RB, BY - RB, HI + 36 + RB], [BX + RB, BY + RB, HI + 36 + RB]], 200, 160);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  // a circle in the x–z plane at y, round the axle
  const disc = (y, r, m = 28, ph = 0) => Array.from({ length: m }, (_, i) => { const t = ph + (i / m) * Math.PI * 2; return P(r * Math.cos(t), y, AX + r * Math.sin(t)); });
  const plate = (y0, y1) => {
    const prof = fillet([[-17, 5], [17, 5], [8, AX + 4], [-8, AX + 4]], [2, 2, 6, 6], 4);
    return poly(hull(prof.map(([x, z]) => P(x, y0, z)).concat(prof.map(([x, z]) => P(x, y1, z)))));
  };
  const [sr, si] = rings(-24, -22, 24, 22, 6, 1.2);
  put(solid(g), prism(P, front, sr, si, 0, 5));
  mk("path", { class: "sil", d: plate(-16, -14) }, g);
  mk("path", { class: "sil", d: poly(hull(disc(-13, RF).concat(disc(-11, RF)))) }, g);
  mk("path", { class: "sil", d: poly(hull(disc(-11, RD).concat(disc(11, RD)))) }, g);
  const flange = mk("path", { class: "sil" }, g), spokes = mk("path", { class: "nf lo" }, g);
  flange.setAttribute("d", poly(hull(disc(11, RF).concat(disc(13, RF)))));
  mk("path", { class: "sil", d: plate(14, 16) }, g);
  mk("path", { class: "nf lo", d: poly(disc(16, 3, 16)) }, g);
  const crank = mk("path", { class: "sil" }, g);
  const cable = mk("path", { class: "nf" }, g);
  const basket = solid(g), ropes = mk("path", { class: "nf lo" }, g);
  const env = mk("path", { class: "sil hi" }, g), eq = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST);
  let last = NaN;

  function draw() {
    const a = sp.x;
    if (a === last) return;
    last = a;
    const ph = a / RD;
    let d = "";
    for (let k = 0; k < 4; k++) { const t = ph + (k * Math.PI) / 2; d += seg(P(3 * Math.cos(t), 13, AX + 3 * Math.sin(t)), P((RF - 1.5) * Math.cos(t), 13, AX + (RF - 1.5) * Math.sin(t))); }
    spokes.setAttribute("d", d);
    const ex = 11 * Math.cos(ph), ez = AX + 11 * Math.sin(ph), arm = [];
    for (const [x, z] of [[0, AX], [ex, ez]]) for (const dx of [-1.6, 1.6]) for (const dz of [-1.6, 1.6]) arm.push(P(x + dx, 17, z + dz), P(x + dx, 19, z + dz));
    for (const dx of [-1.8, 1.8]) for (const dz of [-1.8, 1.8]) arm.push(P(ex + dx, 26, ez + dz));
    crank.setAttribute("d", poly(hull(arm)));
    cable.setAttribute("d", seg(P(0, 0, AX + RD), P(BX, BY, a)));
    const [br, bi] = rings(BX - 5, BY - 5, BX + 5, BY + 5, 1.6, 0.6);
    put(basket, prism(P, front, br, bi, a, a + 7));
    const zc = a + 7 + 12 + RB, c = P(BX, BY, zc);
    let rd = "";
    for (const [ux, uy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) rd += seg(P(BX + 4.5 * ux, BY + 4.5 * uy, a + 7), P(BX + RB * 0.85 * ux, BY + RB * 0.85 * uy, zc - RB * 0.5));
    ropes.setAttribute("d", rd);
    const circle = Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * Math.PI * 2; return [c[0] + RB * C.S * Math.cos(t), c[1] + RB * C.S * Math.sin(t)]; });
    env.setAttribute("d", poly(circle));
    const ring = Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * Math.PI * 2; return [BX + (RB - 1) * Math.cos(t), BY + (RB - 1) * Math.sin(t)]; }).filter(([x, y]) => x - BX + (y - BY) > -2);
    eq.setAttribute("d", open(ring.map(([x, y]) => P(x, y, zc - 3))) + seg(P(BX, BY, zc + RB - 1.2), P(BX, BY, zc + RB - 4)));
  }
  const L = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(L.unregister);

  function fly(a) {
    sp.t = a ?? REST;
    read.textContent = a === null ? "rest" : a * 5 + " m";
    L.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => fly(Math.round(lerp(HI, LO, clamp((p[1] - 40) / 220, 0, 1)) / 2) * 2),
    leave: () => fly(null),
  }));
  bag.add(() => svg.replaceChildren());
  fly(null);
  return { set: () => {}, destroy: bag.dispose };
}

hairline({
  name: "balloonwinch",
  means: "A balloon winch: the drum pays out cable and the captive balloon rises toward the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0, 0.5, 1],
  tour: [[260, 60], [200, 160], [240, 250], null],
  mount,
});
