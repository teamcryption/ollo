/**
 * Hotel room arrival: an open-top room cutaway, two back walls on one floor
 * slab, a framed window in the far wall, a made bed with headboard, two
 * pillows and a turned-down duvet, a towel swan on the bed, a nightstand
 * with its lamp, and a suitcase on a luggage stand by the window. The
 * pointer walks into the room: the nearer it comes to the suitcase, the
 * wider the lid swings open on its hinge (a spring). At rest the lid is
 * just ajar, bright. The slider is how far the lid can open.
 *
 * The pattern: a continuous distance (one spring on an angle); the hit is on
 * the floor's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 100, Y1 = 80, F = 4, WH = 52, REST = 16;
const SX0 = 63, SX1 = 95, SY0 = 47, SY1 = 69, SZ = 15, SH = 11, LT = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-4, -4, 0], [X1, Y1, 0], [X1, -4, 0], [-4, Y1, 0], [-4, -4, WH], [X1, -4, WH], [-4, Y1, WH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blk = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const lines = (d) => mk("path", { class: "nf lo", d }, g);

  blk(-4, -4, X1, Y1, 0, F, 4, 1.6);
  blk(-4, -4, X1, 2, F, WH, 1.5, 0.8);
  const wf = (x0, z0, x1, z1, y = 2) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);
  lines(wf(50, 18, 86, 42) + wf(52.5, 20.5, 83.5, 39.5) + seg(P(68, 2, 20.5), P(68, 2, 39.5)));
  blk(48, 2, 88, 6, 16, 18, 1, 0.5);
  blk(-4, 2, 2, Y1, F, WH, 1.5, 0.8);
  const fx = (y0, z0, y1, z1) => poly([P(2, y0, z0), P(2, y1, z0), P(2, y1, z1), P(2, y0, z1)]);
  lines(fx(14, 32, 46, 44));
  // the bed: headboard, base, pillows, duvet folded down, a towel swan
  blk(2, 10, 7, 52, F, 28, 2, 0.8);
  blk(7, 11, 58, 51, F, 17, 3, 1);
  blk(9, 14, 20, 29, 17, 22, 3.5, 1.2);
  blk(9, 33, 20, 48, 17, 22, 3.5, 1.2);
  blk(26, 10, 59, 52, 16, 19, 3, 1);
  lines(seg(P(32, 10, 19), P(32, 52, 19)));
  const swan = [], body = rrect(36, 26, 48, 34, 4, 4), top = rrect(38, 27.5, 46, 32.5, 2.5, 4);
  swan.push(...ringAt(P, body, 19), ...ringAt(P, top, 23));
  mk("path", { class: "sil", d: poly(hull(swan)) }, g);
  mk("path", { class: "nf", d: open([P(39, 30, 22), P(36, 30, 26), P(35, 30, 31), P(37, 30, 33.5), P(39.5, 30, 32)]) }, g);
  // nightstand and lamp
  blk(4, 55, 18, 68, F, 18, 2, 0.8);
  put(solid(g), prism(P, front, rrect(9.5, 60, 12.5, 63, 1.5, 3), null, 18, 30));
  const shade = solid(g), sf = rrect(5, 55.5, 17, 67.5, 6, 6), st = rrect(7, 57.5, 15, 65.5, 4, 6);
  put(shade, { sil: poly(hull(ringAt(P, sf, 30).concat(ringAt(P, st, 38)))), crease: poly(ringAt(P, rrect(7.8, 58.3, 14.2, 64.7, 3.2, 6), 38)) });
  // the luggage stand and the suitcase shell
  [[SX0 - 1, SY0], [SX1 - 1, SY0], [SX0 - 1, SY1 - 2], [SX1 - 1, SY1 - 2]].forEach(([x, y]) => blk(x, y, x + 2.4, y + 2.4, F, 12, 0.8, 0.4));
  blk(SX0 - 2, SY0 - 1, SX1 + 2, SY1 + 1, 12, SZ, 1.2, 0.6);
  blk(SX0, SY0, SX1, SY1, SZ, SZ + SH, 3, 1.2);
  blk(SX0 + 3, SY0 + 3, SX1 - 3, SY1 - 3, SZ + SH - 4, SZ + SH - 0.6, 2, 0.8);
  blk(SX0 + 5, SY0 + 5, (SX0 + SX1) / 2 - 1, SY1 - 5, SZ + SH - 0.6, SZ + SH + 1.4, 2, 0.8);
  const lid = mk("path", { class: "sil hi" }, g), lin = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST);
  let last = NaN;
  const O = rrect(SX0, 0, SX1, SY1 - SY0, 3, 4), I = rrect(SX0 + 1.5, 1.5, SX1 - 1.5, SY1 - SY0 - 1.5, 2, 4);
  const at = (ring, w, a) => ring.map((q) => P(q.u, SY0 + q.v * Math.cos(a) - w * Math.sin(a), SZ + SH + q.v * Math.sin(a) + w * Math.cos(a)));
  function draw() {
    const deg = sp.x;
    if (Math.abs(deg - last) < 0.01) return;
    last = deg;
    const a = deg * (Math.PI / 180);
    lid.setAttribute("d", poly(hull(at(O, 0, a).concat(at(O, LT, a)))));
    lin.setAttribute("d", poly(at(I, deg > 70 ? 0 : LT, a)) + seg(P((SX0 + SX1) / 2 - 3, SY1, SZ + SH - 5), P((SX0 + SX1) / 2 + 3, SY1, SZ + SH - 5)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function move(p) {
    const [x0, y0] = unproj(C, p[0], p[1], F), [x, y] = unproj(C, p[0], p[1], SZ + SH);
    if (x0 < -4 || x0 > X1 || y0 < -4 || y0 > Y1) return leave();
    const d = Math.hypot(x - (SX0 + SX1) / 2, y - (SY0 + SY1) / 2);
    sp.t = REST + (maxA - REST) * clamp(1.15 - d / 60, 0, 1);
    read.textContent = Math.round(sp.t) + "°";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelminibar",
  means: "A hotel room with a made bed and towel swan: the suitcase on its stand opens wider as the pointer comes near.",
  rules: [1, 3, 5, 8],
  range: [70, 100, 120],
  tour: [[150, 200], [214, 198], [260, 215], null],
  mount,
});
