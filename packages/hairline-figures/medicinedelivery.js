/**
 * Medicine delivery: a step-through scooter, two wheels, a floorboard, leg
 * shield, handlebar and seat, with a top box on its rear rack. The pointer
 * nearing the box swings its lid up on the rear hinge, and a paper pharmacy
 * bag rises out of the box as it opens. At rest the lid sits ajar, bright.
 * The slider is how far the lid can open.
 *
 * The pattern: a continuous answer (spring) from the pointer on the ground.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rad, rings, ringAt, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX0 = -9, BX1 = 8, BY = 9, BZ0 = 28, BZ1 = 40, LT = 2.6, REST = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 3.4);
  fit(C, [[-14, -14, 0], [66, 14, 0], [-14, 14, 0], [66, -14, 0], [-13, 0, BZ1 + 20], [48, 0, 62]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  function wheel(cx) {
    const w = solid(g), pts = [];
    for (const y of [-2.5, 2.5]) for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; pts.push(P(cx + 9 * Math.cos(a), y, 9 + 9 * Math.sin(a))); }
    w.sil.setAttribute("d", poly(hull(pts)));
    const hub = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; hub.push(P(cx + 3.5 * Math.cos(a), 2.5, 9 + 3.5 * Math.sin(a))); }
    w.cr.setAttribute("d", poly(hub));
  }

  wheel(0);
  box(-4, -7, 30, 7, 12, BZ0, 6, 1.6);
  // the top box, the bag inside it and the lid on its rear hinge
  box(BX0, -BY, BX1, BY, BZ0, BZ1, 4, 1.4);
  const lidG = mk("g", {}, g), bagG = mk("g", {}, g);
  const lid = solid(lidG), pbag = solid(bagG), fold = mk("path", { class: "nf lo" }, bagG);
  lid.sil.classList.add("hi");
  box(11, -7, 31, 7, BZ0, BZ0 + 4, 3.5, 1.2);
  box(26, -6, 48, 6, 8, 12, 3, 1);
  const slant = (f, t, z0, z1) => { const s = solid(g); s.sil.setAttribute("d", poly(hull(ringAt(P, f, z0).concat(ringAt(P, t, z1))))); s.cr.setAttribute("d", poly(ringAt(P, t.map((q) => ({ ...q, u: q.u - 0.6 * Math.sign(q.nu), v: q.v - 0.6 * Math.sign(q.nv) })), z1))); };
  slant(rrect(40, -9, 47, 9, 3, 6), rrect(45, -8, 50, 8, 2.5, 6), 10, 46);
  wheel(55);
  box(48, -6, 62, 6, 17, 20, 3, 1);
  slant(rrect(46.5, -2, 49.5, 2, 1.4, 4), rrect(48.5, -2, 51.5, 2, 1.4, 4), 44, 58);
  box(47.5, -15, 51.5, 15, 58, 61, 1.5, 0.6);
  box(50, -3.5, 54, 3.5, 50, 55, 1.6, 0.6);

  const lidRing = rrect(0, -BY, BX1 - BX0, BY, 4, 6), lidIn = rrect(1.4, -BY + 1.4, BX1 - BX0 - 1.4, BY - 1.4, 2.6, 6);
  const at = (q, w, t) => P(BX0 + q.u * Math.cos(t) - w * Math.sin(t), q.v, BZ1 + q.u * Math.sin(t) + w * Math.cos(t));
  const ang = spring(REST);
  let last = NaN;
  function draw(a) {
    const r = Math.round(a * 10) / 10;
    if (r === last) return;
    last = r;
    const t = rad(r);
    lid.sil.setAttribute("d", poly(hull(lidRing.map((q) => at(q, 0, t)).concat(lidRing.map((q) => at(q, LT, t))))));
    lid.cr.setAttribute("d", poly(lidIn.map((q) => at(q, LT, t))));
    const h = clamp((r - 22) / 45, 0, 1) * 18;
    if (h < 0.6) { pbag.sil.setAttribute("d", ""); pbag.cr.setAttribute("d", ""); fold.setAttribute("d", ""); }
    else {
      const [o, i] = rings(-6, -6, 5, 6, 1.2, 0.6);
      put(pbag, prism(P, front, o, i, BZ1, BZ1 + h));
      fold.setAttribute("d", h > 5 ? seg(P(5, -6, BZ1 + h - 3), P(5, 6, BZ1 + h - 3)) + seg(P(-6, 6, BZ1 + h - 3), P(5, 6, BZ1 + h - 3)) : "");
    }
    // an open lid stands behind the bag; a shut one lies over it
    if (r > 45) g.insertBefore(lidG, bagG); else g.insertBefore(lidG, bagG.nextSibling);
    read.textContent = act ? Math.round(r) + "°" : "rest";
  }

  let act = false;
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, BZ1);
    const d = Math.hypot(x - (BX0 + BX1) / 2, y);
    act = true;
    ang.t = REST + (maxA - REST) * clamp(1 - (d - 8) / 55, 0, 1);
    last = NaN;
    B.wake();
  }
  function leave() { act = false; ang.t = REST; last = NaN; B.wake(); }
  draw(REST);
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; ang.t = act ? ang.t : REST; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "medicinedelivery",
  means: "A delivery scooter with a top box: as the pointer nears, the lid swings up and a pharmacy bag rises out of the box.",
  rules: [1, 3, 5, 8],
  range: [50, 75, 88],
  tour: [[185, 140], [135, 97], [250, 215], null],
  mount,
});
