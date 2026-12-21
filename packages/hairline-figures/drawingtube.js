/**
 * Rolled drawings: a drawing tube lying on the desk with a site plan coming
 * out of it, the plot, a path and trees drawn on the sheet, and the house of
 * the plan standing up out of the paper. The pointer sets how far the sheet
 * unrolls, on a spring: the roll travels and shrinks, the drawing shows
 * behind it, and the house stands as the sheet opens past it. At rest the
 * sheet is mostly open, the roll bright. The slider is the longest unroll.
 *
 * The pattern: one part following the pointer (a spring on a length); the
 * hit is the desk's plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SW = 70, LMIN = 46, REST = 104, X0 = 14, X1 = 40, Y0 = 20, Y1 = 46, HW = 17, HR = 29;
const TREES = [[52, 14, 4.5], [62, 54, 5], [80, 30, 4], [96, 52, 5.5], [106, 18, 4.5]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lmax = value;
  const C = Cam(45, 0.5, 1.86);
  fit(C, [[-17, -6, 0], [132, SW, 0], [132, 0, 0], [-17, SW + 10, 0], [-10, -6, 16], [X0, Y0, HR]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const disc = (cx, cz, r, y, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return P(cx + r * Math.cos(t), y, cz + r * Math.sin(t)); });
  const sheet = solid(g), plan = mk("path", { class: "nf lo" }, g), trees = mk("path", { class: "nf" }, g);
  // the tube the sheet comes out of, with its cap at the near end
  mk("path", { class: "sil", d: poly(hull(disc(-8, 8, 8, -6).concat(disc(-8, 8, 8, SW + 10)))) }, g);
  mk("path", { class: "nf lo", d: poly(disc(-8, 8, 8, SW + 4)) + poly(disc(-8, 8, 6, SW + 10)) }, g);
  const house = mk("path", { class: "sil" }, g), hl = mk("path", { class: "nf lo" }, g), hm = mk("path", { class: "nf" }, g);
  const roll = mk("path", { class: "sil hi" }, g), coil = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw(L) {
    if (L === last) return;
    last = L;
    const r = 2.4 + (128 - L) * 0.055, cut = (a, b, y) => (a < L - 1 ? seg(P(a, y, 0.6), P(Math.min(b, L - 1), y, 0.6)) : "");
    const [o, i] = rings(-6, 0, L, SW, 1, 0.6);
    put(sheet, prism(P, front, o, i, 0, 0.6));
    // the plan: border, plot, a path from the gate to the door
    let d = cut(0, L, 4) + cut(0, L, SW - 4) + cut(6, 120, 9) + cut(6, 120, SW - 9) + cut(30, 60, Y1 + 4) + cut(60, 120, 38) + cut(27, 120, 41 + 13);
    for (const x of [6, 120]) if (x < L - 1) d += seg(P(x, 9, 0.6), P(x, SW - 9, 0.6));
    plan.setAttribute("d", d);
    trees.setAttribute("d", TREES.filter(([x, , s]) => x + s < L - r).map(([x, y, s]) => poly(Array.from({ length: 20 }, (_, k) => P(x + s * Math.cos(k * 0.314), y + s * Math.sin(k * 0.314), 0.6)))).join(""));
    const f = clamp((L - 50) / 46, 0, 1), w = 0.8 + HW * f, h = 0.8 + HR * f, ym = (Y0 + Y1) / 2, q = (x, y, z) => P(x, y, z + 0.6);
    const pts = [[X0, Y0, 0], [X1, Y0, 0], [X1, Y1, 0], [X0, Y1, 0], [X0, Y0, w], [X1, Y0, w], [X1, Y1, w], [X0, Y1, w], [X0 - 1, ym, h], [X1 + 1, ym, h], [X0 + 5, Y0 + 5, h + 2]];
    house.setAttribute("d", poly(fillet(hull(pts.map((p) => q(...p))), Array(12).fill(1), 2).filter(Boolean)));
    hl.setAttribute("d", open([q(X0, Y1, w), q(X1, Y1, w), q(X1, Y0, w)]) + open([q(X1, Y1, w), q(X1 + 1, ym, h), q(X0 - 1, ym, h)]));
    const fw = (a, b, s, t) => poly([q(a, Y1, s * f), q(b, Y1, s * f), q(b, Y1, t * f), q(a, Y1, t * f)]);
    hm.setAttribute("d", f > 0.15 ? fw(X0 + 4, X0 + 10, 0, 12) + fw(X0 + 15, X0 + 22, 6, 12) + poly([q(X1, Y0 + 7, 6 * f), q(X1, Y0 + 13, 6 * f), q(X1, Y0 + 13, 12 * f), q(X1, Y0 + 7, 12 * f)]) : "");
    roll.setAttribute("d", poly(hull(disc(L, r, r, 0).concat(disc(L, r, r, SW)))));
    const sp2 = []; for (let k = 0; k <= 60; k++) { const t = k * 0.27, rr = r * (1 - k / 72); sp2.push(P(L + rr * Math.cos(t), SW, r + rr * Math.sin(t))); }
    coil.setAttribute("d", open(sp2));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, LMIN, 128)); return m; });
  bag.add(B.unregister);
  function aim(p) {
    const [x, y] = p ? unproj(C, p[0], p[1], 0) : [0, 0], on = !!p && x > -18 && x < 136 && y > -10 && y < SW + 12;
    sp.t = on ? clamp(x + 8, LMIN, lmax) : REST;
    read.textContent = on ? Math.round(sp.t * 0.5) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lmax = v; }, destroy: bag.dispose };
}

hairline({
  name: "drawingtube",
  means: "A site plan unrolling from its drawing tube: the roll follows the pointer and the house stands up out of the sheet as it opens.",
  rules: [1, 3, 5, 6],
  range: [80, 118, 128],
  tour: [[289, 222], [200, 180], [159, 111], null],
  mount,
});
