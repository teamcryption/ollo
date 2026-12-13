/**
 * Pageant wagon: a travelling stage on a cart, a bed on four spoked wheels, a
 * back wall with a painted arch, a closed end, two front posts and a gabled roof, and a
 * pleated curtain on a rod across the front. The pointer over the stage draws
 * the curtain: the nearer its middle, the wider the two halves gather back to
 * the posts. At rest the curtain hangs just parted and is bright. The slider
 * is how far it can open.
 *
 * The pattern: a continuous draw (a spring on one fraction); the hit is the
 * pointer's screen x along the stage front, a fixed line.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 74, D = 40, BED = 8, DECK = 18, TOPZ = 60, RIDGE = 76, WR = 9, YC = D - 2.5, NF = 7, REST = 0.1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-5, -5, 0], [L + 5, D + 5, 0], [L + 5, -5, 0], [-5, D + 5, 0], [-5, -5, TOPZ + 3], [0, D / 2, RIDGE], [L, D / 2, RIDGE]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const wheel = (x, y) => {
    const s = solid(g), ring = (r, yy) => { const o = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; o.push(P(x + r * Math.cos(a), yy, WR + r * Math.sin(a))); } return o; };
    let d = poly(ring(WR - 2, y + 1.5)) + poly(ring(2, y + 1.5));
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.3; d += seg(P(x + 2 * Math.cos(a), y + 1.5, WR + 2 * Math.sin(a)), P(x + (WR - 2) * Math.cos(a), y + 1.5, WR + (WR - 2) * Math.sin(a))); }
    put(s, { sil: poly(hull(ring(WR, y - 1.5).concat(ring(WR, y + 1.5)))), crease: d });
  };

  wheel(15, -3); wheel(L - 15, -3);
  block(0, 0, L, D, 3, 1.2, BED, DECK);
  const wall = block(0, 0, L, 2.6, 1, 0.6, DECK, TOPZ);
  const arch = [[22, DECK]];
  for (let i = 0; i <= 12; i++) { const a = Math.PI - (i / 12) * Math.PI; arch.push([L / 2 + 15 * Math.cos(a), DECK + 24 + 15 * Math.sin(a)]); }
  arch.push([L - 22, DECK]);
  mk("path", { class: "nf lo", d: open(arch.map(([x, z]) => P(x, 2.6, z))) }, wall.g);

  block(L - 2.6, 0, L, D - 1, 1, 0.6, DECK, TOPZ);
  const halves = [0, 1].map(() => { const grp = mk("g", {}, g); return { sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp) }; });
  block(0.8, YC - 1.7, 4.2, YC + 1.7, 1.6, 0.6, DECK, TOPZ);
  block(L - 4.2, YC - 1.7, L - 0.8, YC + 1.7, 1.6, 0.6, DECK, TOPZ);
  mk("path", { class: "nf sil", d: seg(P(2.5, YC, TOPZ - 3), P(L - 2.5, YC, TOPZ - 3)) }, g);
  // the roof: an eave slab, then a gable rising to its ridge
  block(-5, -5, L + 5, D + 5, 3, 1.2, TOPZ, TOPZ + 3);
  const eave = rrect(-5, -5, L + 5, D + 5, 3, 8), ridge = rrect(-2, D / 2 - 1.5, L + 2, D / 2 + 1.5, 1.2, 4), ri = rrect(-1.4, D / 2 - 0.9, L + 1.4, D / 2 + 0.9, 0.6, 4);
  put(solid(g), { sil: poly(hull(ringAt(P, eave, TOPZ + 3).concat(ringAt(P, ridge, RIDGE)))), crease: open(ringAt(P, run(ri, front), RIDGE)) });
  wheel(15, D + 3); wheel(L - 15, D + 3);

  function drawHalf(h, side, o) {
    const HW = (L - 9) / 2, span = HW * (1 - 0.84 * o), amp = 0.35 + 1.3 * o;
    const x0 = side ? L - 4.5 : 4.5, dir = side ? -1 : 1;
    const top = [], bot = [];
    let d = "";
    for (let i = 0; i <= NF; i++) {
      const x = x0 + dir * (span * i) / NF, y = YC + (i % 2 ? amp : -amp);
      top.push(P(x, y, TOPZ - 3)); bot.push(P(x, y, DECK + 1.5));
      if (i > 0 && i < NF) d += seg(top[i], bot[i]);
    }
    h.sil.setAttribute("d", poly(top.concat(bot.reverse())));
    h.cr.setAttribute("d", d);
  }
  const sp = spring(REST);
  let drawn = NaN;
  function draw(o) {
    if (Math.abs(o - drawn) < 1e-4) return;
    drawn = o;
    drawHalf(halves[0], 0, o); drawHalf(halves[1], 1, o);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 1)); return m; });
  bag.add(B.unregister);

  const xa = P(0, D, 40)[0], xb = P(L, D, 40)[0], yT = P(L / 2, D / 2, RIDGE)[1] - 6, yB = P(L, D + 4, 0)[1] + 6;
  function setOver(p) {
    let on = false, o = REST;
    if (p && p[1] > yT && p[1] < yB) {
      const t = (p[0] - xa) / (xb - xa);
      if (t > -0.1 && t < 1.1) { on = true; o = clamp(1 - Math.abs(t - 0.5) * 1.5, 0.2, 1) * most; }
    }
    sp.t = o;
    halves.forEach((h) => h.sil.classList.add("hi"));
    read.textContent = on ? Math.round(o * 100) + "%" : "rest";
    B.wake();
  }
  setOver(null);
  bag.add(pointer(stage, { move: (p) => setOver(p), leave: () => setOver(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "pageantwagon",
  means: "A pageant wagon: point at its stage and the pleated curtain draws open, widest when the pointer is at the middle.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[130, 150], [172, 164], [215, 185], null],
  mount,
});
