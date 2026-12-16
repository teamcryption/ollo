/**
 * Tar kettle: a road crew's tar boiler on a two-wheeled trailer, a round
 * shouldered tank with a firebox door, a chimney at its tail and a lid hinged
 * at the front edge of its top. The pointer's height lifts the lid on a
 * spring over the dark opening. At rest the lid sits ajar, bright. The
 * slider is the widest opening.
 *
 * The pattern: one lid turning on a hinge (open), read from the pointer's
 * screen height, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZT = 74, HX = 8, LL = 50, LW = 18, LT = 4, REST = 12, MINA = 4;
const LID = rrect(0, -LW, LL, LW, 4, 4), LIN = rrect(2, -LW + 2, LL - 2, LW - 2, 2.5, 3);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 1.85);
  let P0 = (x, y, z) => [x, y, z];
  const W = (u, y, t, a) => P0(HX + u * Math.cos(rad(a)) - t * Math.sin(rad(a)), y, ZT + u * Math.sin(rad(a)) + t * Math.cos(rad(a)));
  fit(C, [[-36, 0, 10], [92, 28, 0], [92, -28, 0], [0, -28, 0], W(LL, 0, LT, 90), W(LL, LW, LT, 0), [76, -12, 98]], 200, 164);
  const P = proj(C), front = facing(C);
  P0 = P;
  const g = mk("g", {}, svg);
  const wheel = (y0, y1) => {
    const disc = (y, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(46 + r * Math.cos(t), y, 14 + r * Math.sin(t)); });
    put(solid(g), { sil: poly(hull(disc(y0, 14).concat(disc(y1, 14)))), crease: poly(disc(y1, 7)) });
  };
  wheel(-30, -25);
  const [dr, di] = rings(-36, -2.5, 6, 2.5, 1.2, 0.8);
  put(solid(g), prism(P, front, dr, di, 14, 18));
  const [cr, ci] = rings(0, -24, 92, 24, 4, 1.6);
  put(solid(g), prism(P, front, cr, ci, 18, 26));
  wheel(25, 30);
  const [kr, ki] = rings(2, -22, 90, 22, 14, 2.2);
  put(solid(g), prism(P, front, kr, ki, 26, ZT));
  // the firebox door on the near side, and the opening under the lid
  mk("path", { d: poly(rrect(20, 34, 44, 52, 3, 3).map((q) => P(q.u, 22, q.v))), class: "nf lo" }, g);
  mk("path", { d: poly(LIN.map((q) => P(HX + q.u, q.v, ZT))), class: "nf lo" }, g);
  const lid = solid(g);
  lid.sil.classList.add("hi");
  const handle = mk("path", { class: "nf" }, g);
  const [sr, si] = rings(70, -17, 80, -7, 5, 1.2);
  put(solid(g), prism(P, front, sr, si, ZT, 100));
  const ang = spring(REST);
  let last = NaN;

  function draw(a) {
    if (a === last) return;
    last = a;
    const ring = (rg, t) => rg.map((q) => W(q.u, q.v, t, a));
    put(lid, { sil: poly(hull(ring(LID, 0).concat(ring(LID, LT)))), crease: poly(ring(LIN, LT)) });
    handle.setAttribute("d", seg(W(LL - 6, -8, LT, a), W(LL - 6, 8, LT, a)) + seg(W(LL - 6, -8, LT, a), W(LL - 6, -8, LT + 4, a)) + seg(W(LL - 6, 8, LT, a), W(LL - 6, 8, LT + 4, a)) + seg(W(LL - 6, -8, LT + 4, a), W(LL - 6, 8, LT + 4, a)));
  }

  const B = register(stage, (dt) => { const mv = stepS(ang, dt); draw(ang.x); return mv; });
  bag.add(B.unregister);

  const yLow = W(LL, 0, 0, 0)[1], yHigh = W(LL, 0, 0, 90)[1], hx = P(HX, 0, ZT)[0];
  let tgt = null, lastP = null;
  function lift(p) {
    lastP = p;
    let a = REST, on = false;
    if (p && p[0] > hx - 110 && p[0] < hx + 170 && p[1] < 300) {
      on = true;
      a = clamp(lerp(0, 90, (yLow - p[1]) / (yLow - yHigh)), MINA, maxA);
    }
    a = Math.round(a);
    read.textContent = on ? a + "°" : "rest";
    if (a === tgt) return;
    tgt = a;
    ang.t = a;
    B.wake();
  }
  lift(null);
  bag.add(pointer(stage, { move: lift, leave: () => lift(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; tgt = null; lift(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "tarkettle",
  means: "A tar kettle on its trailer: the lid on top lifts open as the pointer rises, over the dark opening of the tank.",
  rules: [1, 3, 5, 6],
  range: [45, 70, 90],
  tour: [[190, 101], [150, 150], [156, 40], null],
  mount,
});
