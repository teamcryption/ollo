/**
 * Arrow board: a small roadworks trailer with a drawbar, two wheels and a
 * mast at its tail, and on the mast a lamp panel hinged at its foot. The
 * pointer's height raises the panel on a spring, from folded over the deck
 * to standing up; its grid of lamps lights once it stands. At rest the panel
 * is part raised, its rim bright. The slider is the highest the panel goes.
 *
 * The pattern: one plate turning on a hinge (open), read from the pointer's
 * screen height, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, rrect, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const XH = 66, ZH = 64, PH = 54, PW = 32, T = 3, MINA = 6, REST = 34;
const FACE = rrect(0, -PW, PH, PW, 4, 4), INSET = rrect(3, -PW + 3, PH - 3, PW - 3, 2, 3);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 1.85);
  const W = (u, y, t, a) => P0(XH - u * Math.cos(rad(a)) + t * Math.sin(rad(a)), y, ZH + u * Math.sin(rad(a)) + t * Math.cos(rad(a)));
  let P0 = (x, y, z) => [x, y, z];
  const ext = [];
  for (const a of [0, 90]) for (const y of [-PW, PW]) ext.push(W(PH, y, T, a), W(0, y, T, a));
  fit(C, ext.concat([[-40, 0, 10], [74, 26, 0], [0, -26, 0]]), 200, 162);
  const P = proj(C), front = facing(C);
  P0 = P;
  const g = mk("g", {}, svg);
  const wheel = (y0, y1) => {
    const disc = (y) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(34 + 13 * Math.cos(t), y, 13 + 13 * Math.sin(t)); });
    put(solid(g), { sil: poly(hull(disc(y0).concat(disc(y1)))), crease: poly(disc(y1).map((q, i, a) => [lerp(q[0], P(34, y1, 13)[0], 0.45), lerp(q[1], P(34, y1, 13)[1], 0.45)])) });
  };
  wheel(-27, -22);
  const [dr, di] = rings(-40, -2.5, 4, 2.5, 1.2, 0.8);
  put(solid(g), prism(P, front, dr, di, 12, 16));
  const [jr, ji] = rings(-34, -2, -30, 2, 1.2, 0.8);
  put(solid(g), prism(P, front, jr, ji, 0, 12));
  const [cr, ci] = rings(0, -21, 74, 21, 4, 1.6);
  put(solid(g), prism(P, front, cr, ci, 16, 26));
  wheel(22, 27);
  const [mr, mi] = rings(XH - 6, -3.5, XH + 1, 3.5, 1.5, 1);
  put(solid(g), prism(P, front, mr, mi, 26, ZH));
  const panel = solid(g);
  panel.sil.classList.add("hi");
  const lamps = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) lamps.push({ u: 10 + r * 11.5, y: -24 + c * 8, el: mk("circle", { r: 1.7, class: "dot off" }, g) });
  const ang = spring(REST);
  let last = NaN, lit = false;

  function draw(a) {
    if (a === last) return;
    last = a;
    const ring = (rg, t) => rg.map((q) => W(q.u, q.v, t, a));
    put(panel, { sil: poly(hull(ring(FACE, 0).concat(ring(FACE, T)))), crease: poly(ring(INSET, T)) });
    for (const l of lamps) place(l.el, W(l.u, l.y, T + 0.2, a));
    const on = a > 70;
    if (on !== lit) { lit = on; for (const l of lamps) l.el.setAttribute("class", on ? "dot" : "dot off"); }
  }

  const B = register(stage, (dt) => { const mv = stepS(ang, dt); draw(ang.x); return mv; });
  bag.add(B.unregister);

  const yLow = W(PH, 0, 0, 0)[1], yHigh = W(PH, 0, 0, 90)[1], hx = P(XH, 0, ZH)[0];
  let tgt = null, lastP = null;
  function raise(p) {
    lastP = p;
    let a = REST, on = false;
    if (p && p[0] > hx - 190 && p[0] < hx + 90 && p[1] < 300) {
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
  raise(null);
  bag.add(pointer(stage, { move: raise, leave: () => raise(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; tgt = null; raise(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "arrowboard",
  means: "A roadworks arrow board trailer: its lamp panel rises on the mast as the pointer climbs, and the lamps light once it stands.",
  rules: [1, 3, 5, 8],
  range: [60, 80, 90],
  tour: [[199, 79], [160, 150], [246, 59], null],
  mount,
});
