/**
 * House renovation: a cottage behind scaffolding, with a ladder to its deck, a
 * skip of rubble by the gable and half a new roof. The bare side still shows
 * its battens. The pointer moves along the roof: tiles drop into place up to
 * it, the lower courses ahead of the upper, and lift off again behind it. At
 * rest a third of the roof is done, the tile just landed bright. The slider is how
 * high the tiles drop from.
 *
 * The pattern: one spring for how far the work has got; the hit is the
 * pointer's place along the eave, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 20, X1 = 94, Y0 = 8, Y1 = 58, ZW = 32, OV = 4, YR = 33, ZR = 64, EY = 62, EZ = 29;
const COLS = 11, ROWS = 6, LAG = 0.75, FULL = COLS + (ROWS - 1) * LAG + 0.5, REST = 4.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let drop = value;
  const C = Cam(45, 0.5, 1.86);
  fit(C, [[0, 96, -4], [134, 0, -4], [134, 96, -4], [X0, YR, ZR + 12], [X0, EY, ZR]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8, p = g) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  box(0, 0, 134, 96, -4, 0, 5, 1.6);
  // the cottage: its body with the gable end as one face, a chimney behind the ridge
  box(70, 16, 82, 27, 40, ZR + 11, 1.2, 0.9);
  box(68.6, 14.6, 83.4, 28.4, ZR + 11, ZR + 13.5, 1.2, 0.9);
  box(X0, Y0, X1, Y1, 0, ZW, 1, 0.8);
  line(poly([P(X1, Y0, 0), P(X1, Y1, 0), P(X1, Y1, ZW), P(X1, YR, ZR - 3), P(X1, Y0, ZW)]), "sil");
  const win = (f, a, b, c, d) => line(f(a, b, c, d) + seg(...f.mid(a, b, c, d)));
  const wx = (a, b, c, d) => fx(X1, a, b, c, d), wy = (a, b, c, d) => fy(Y1, a, b, c, d);
  wx.mid = (a, b, c, d) => [P(X1, (a + c) / 2, b), P(X1, (a + c) / 2, d)];
  wy.mid = (a, b, c, d) => [P((a + c) / 2, Y1, b), P((a + c) / 2, Y1, d)];
  win(wx, 14, 9, 28, 24); win(wx, 37, 9, 51, 24); win(wx, 27, 35, 39, 48);
  win(wy, 26, 9, 40, 23); win(wy, 74, 9, 88, 23);
  line(fy(Y1, 50, 0, 64, 24) + seg(P(61, Y1, 11), P(61, Y1, 13)));

  // the roof's near slope: u along the eave, v from eave (0) to ridge (1), h off the slope
  const S = (u, v, h = 0) => P(lerp(X0 - OV, X1 + OV, u), lerp(EY, YR, v) + h * 0.74, lerp(EZ, ZR, v) + h * 0.67);
  line(poly(fillet([S(0, 0), S(1, 0), P(X1 + OV, Y0 - OV, EZ), P(X1 + OV, YR, ZR), S(0, 1)], [1, 1, 1, 1, 1], 3)), "fo");
  // the gable's far verge, then the bare slope with its battens and rafters
  const verge = (y, z) => [P(X1 + OV, y, z), P(X1 + OV, y, z - 3)];
  const [va, vb] = verge(Y0 - OV, EZ), [vc, vd] = verge(YR, ZR), [ve, vf] = verge(EY, EZ);
  line(poly([va, vc, ve, vf, vd, vb]), "sil");
  line(poly(fillet([S(0, 0), S(1, 0), S(1, 1), S(0, 1)], [1.5, 1.5, 1.5, 1.5], 3)), "sil");
  line(poly([S(0, 0), S(1, 0), vf, P(X0 - OV, EY, EZ - 3)]), "sil");
  let bat = "";
  for (let r = 1; r < ROWS; r++) bat += seg(S(0.01, r / ROWS), S(0.99, r / ROWS));
  for (let c = 1; c < 7; c++) bat += seg(S(c / 7, 0.02), S(c / 7, 0.98));
  line(bat);

  // the tiles, lowest course first, each with a rounded tail
  const tiles = [];
  for (let r = ROWS - 1; r >= 0; r--) for (let c = 0; c < COLS; c++) tiles.push({ r, c, at: c + r * LAG, el: mk("path", {}, g), last: NaN });
  const sp = spring(REST);
  function draw(n) {
    for (const t of tiles) {
      const q = clamp((n - t.at) / 1.6, 0, 1), k = q + drop * 100;
      if (k === t.last) continue;
      t.last = k;
      const u0 = t.c / COLS, u1 = (t.c + 1) / COLS, v0 = t.r / ROWS, v1 = (t.r + 1) / ROWS, h = 0.7 + (1 - q) * (1 - q) * drop;
      const um = (u0 + u1) / 2, vm = lerp(v0, v1, 0.62);
      t.el.setAttribute("d", q <= 0 ? "" : poly(fillet([S(u0, v1, h), S(u1, v1, h), S(u1, v0, h), S(u0, v0, h)], [0.5, 0.5, 5, 5], 4)) + seg(S(um, vm, h), S(um, v0 + 0.02, h)));
    }
  }

  // the scaffold along the front: standards, ledgers, a brace, the boarded deck and its rail
  const XS = [14, 42, 70, 98], A = 68, Bk = 79, Z = 19;
  const tube = (a, b, cls = "nf sil") => line(seg(P(...a), P(...b)), cls);
  for (const x of XS) tube([x, A, 0], [x, A, 34], "nf");
  box(11, A - 1, 101, Bk + 1, Z, Z + 2.4, 0.8, 0.7);
  for (const x of XS) tube([x, Bk, 0], [x, Bk, 36]);
  tube([11, Bk, 33], [101, Bk, 33]);
  tube([11, Bk, 27], [101, Bk, 27], "nf");
  tube([70, Bk, 1], [98, Bk, Z], "nf");
  tube([14, Bk, 1], [42, Bk, Z], "nf");
  // the ladder up to the deck
  const lad = (x, t) => P(x, lerp(92, Bk + 1, t), lerp(0, 31, t));
  let rungs = "";
  for (let k = 1; k < 9; k++) rungs += seg(lad(52, k / 9), lad(60, k / 9));
  line(rungs, "nf");
  line(seg(lad(52, 0), lad(52, 1)) + seg(lad(60, 0), lad(60, 1)), "nf sil");

  // the skip: flared sides, a rim, rubble and two old boards
  const foot = rrect(110, 36, 124, 62, 1.5, 4), rim = rrect(105, 28, 129, 70, 1.5, 4), inn = rrect(107, 30, 127, 68, 1, 4);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 0).concat(ringAt(P, rim, 17)))), crease: poly(ringAt(P, inn, 17)) });
  const heap = [[107.6, 32, 17], [112, 36, 22], [114, 44, 20], [118, 50, 25], [117, 58, 21], [118, 66, 17], [126, 66, 17], [126, 32, 17]].map((q) => P(...q));
  line(poly(fillet(hull(heap), hull(heap).map(() => 3), 4)), "");
  line(poly([P(111, 40, 18), P(114, 40, 18), P(114, 56, 33), P(111, 56, 33)]), "");
  line(seg(P(116, 40, 18), P(121, 46, 22)) + seg(P(121, 46, 22), P(124, 54, 18)));

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function aim(p) {
    // along the slope's middle line, from the left end to the right
    const a = S(0, 0.5), b = S(1, 0.5);
    sp.t = p ? clamp((p[0] - a[0]) / (b[0] - a[0]), 0, 1) * (FULL + 1.2) : REST;
    let lead = null, n = 0;
    for (const t of tiles) if (sp.t - t.at >= 0.8) { n++; if (!lead || t.at > lead.at) lead = t; }
    for (const t of tiles) t.el.classList.toggle("hi", t === lead);
    if (lead) g.insertBefore(lead.el, after);
    read.textContent = p ? n + " tiles" : "rest";
    B.wake();
  }
  const after = tiles[tiles.length - 1].el.nextSibling;
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { drop = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "scaffoldhouse",
  means: "A cottage in scaffolding with a skip and a ladder: new roof tiles drop into place as far as the pointer.",
  rules: [1, 3, 5, 6],
  range: [8, 16, 26],
  tour: [[150, 140], [195, 150], [236, 153], null],
  mount,
});
