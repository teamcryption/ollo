/**
 * Cancelling machine: a post-office desk machine, a long bed with a feed
 * channel, a cancelling drum across it with a crank on its near end, and a
 * letter lying in the channel with its stamp in one corner. The pointer's
 * place along the machine is where the letter goes: it feeds through under
 * the drum on a spring, and the drum and crank roll with it. At rest the
 * letter sits part-way in, bright. The slider is the spring.
 *
 * The pattern: a continuous aim (terrain's spring), one value from the
 * pointer's screen x over a fixed band; the letter is split at the drum's
 * contact line so each half is painted on its own side of the drum.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 96, BY = 34, ZT = 22, TH = 0.9, XD = 50, RD = 10, YD0 = 3, YD1 = 30, LW = 34, LY0 = 9, LY1 = 25;
const X0 = 2, TRAV = 58, REST = 0.3, ZC = ZT + TH + RD, XS = XD + 3.6; // XS: where the line of sight clears the drum

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[0, 0, 0], [BX, BY, 0], [BX, 0, 0], [0, BY, 0], [XD, YD0, ZC + RD], [XD, YD1 + 5, ZC + RD]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const body = solid(g), [br, bi] = rings(0, 0, BX, BY, 8, 2);
  put(body, prism(P, front, br, bi, 0, ZT));
  mk("path", { class: "nf lo", d: seg(P(3, LY0 - 2, ZT), P(BX - 3, LY0 - 2, ZT)) + seg(P(3, LY1 + 2, ZT), P(BX - 3, LY1 + 2, ZT)) }, body.g);

  const pieceA = solid(g), drum = solid(g), pieceB = solid(g), crank = mk("path", { class: "nf" }, g), knob = solid(g);
  pieceA.sil.classList.add("hi"); pieceB.sil.classList.add("hi");
  const circleAt = (y, cx, cz, r, n = 32) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(cx + r * Math.cos(a), y, cz + r * Math.sin(a)); });
  drum.sil.setAttribute("d", poly(hull(circleAt(YD0, XD, ZC, RD).concat(circleAt(YD1, XD, ZC, RD)))));
  drum.cr.setAttribute("d", poly(circleAt(YD1, XD, ZC, RD - 1.2)));
  const empty = (s) => { s.sil.setAttribute("d", ""); s.cr.setAttribute("d", ""); };

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function piece(s, x0, x1, stamp) {
    if (x1 - x0 < 0.6) return empty(s);
    const [r, i] = rings(x0, LY0, x1, LY1, 1.5, 0.5);
    const pr = prism(P, front, r, i, ZT, ZT + TH);
    put(s, { sil: pr.sil, crease: stamp ? poly(ringAt(P, rrect(stamp - 8, LY0 + 2, stamp - 2, LY0 + 8, 0.8, 3), ZT + TH)) : "" });
  }
  function draw(t) {
    if (t === last) return;
    last = t;
    const lx0 = X0 + t * TRAV, lx1 = lx0 + LW, st = lx1 - 1;
    piece(pieceA, lx0, Math.min(lx1, XS), st - 8 < XS ? st : 0);
    piece(pieceB, Math.max(lx0, XS), lx1, st - 8 >= XS ? st : 0);
    const a = -(t * TRAV) / RD, ex = XD + 7 * Math.cos(a), ez = ZC + 7 * Math.sin(a);
    crank.setAttribute("d", seg(P(XD, YD1 + 0.5, ZC), P(ex, YD1 + 0.5, ez)));
    put(knob, { sil: poly(hull(circleAt(YD1 + 0.5, ex, ez, 1.7, 12).concat(circleAt(YD1 + 5, ex, ez, 1.7, 12)))), crease: "" });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const xl = P(0, BY / 2, ZT)[0], xr = P(BX, BY / 2, ZT)[0], yTop = P(XD, YD0, ZC + RD)[1] - 20, yBot = P(BX, BY, 0)[1] + 10;
  function move([sx, sy]) {
    if (sx < xl - 20 || sx > xr + 20 || sy < yTop || sy > yBot) return leave();
    const t = clamp((sx - xl) / (xr - xl), 0, 1);
    sp.t = t;
    read.textContent = String(Math.round(t * 12)).padStart(2, "0");
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cancellingmachine",
  means: "A stamp cancelling machine: the letter feeds through under the drum toward the pointer, and the drum and its crank roll with it.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[150, 165], [258, 170], [200, 168], null],
  mount,
});
