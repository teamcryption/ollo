/**
 * Ice box: a wooden cabinet on four short legs, two panelled doors on its
 * front, and a top hatch hinged along the back edge over the ice chamber.
 * The pointer lifts the hatch toward it, wider the nearer the front, and
 * shows the block of ice inside. At rest the hatch sits a crack ajar, bright.
 * The slider is the widest opening.
 *
 * The pattern: one lid turning on a hinge (open).
 */
const { Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, rings, rrect, seg, spring, stepS, unproj, disposer, mk, pointer, put, register, solid } = HL;

const D = 56, Wd = 84, Z0 = 8, H = 84, HH = 5, REST = 7, HX = 4;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, 0, 0], [D, Wd, 0], [D, 0, 0], [0, Wd, 0], [HX, 0, H + D + 4], [HX, Wd, H + D + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // legs, then the cabinet over them
  for (const [x, y] of [[5, 5], [D - 5, 5], [5, Wd - 5], [D - 5, Wd - 5]]) put(solid(g), prism(P, front, disc(x, y, 3), disc(x, y, 2.2), 0, Z0));
  const [cr, ci] = rings(0, 0, D, Wd, 3, 1.4);
  const cab = solid(g);
  put(cab, prism(P, front, cr, ci, Z0, H));
  // the front: two panelled doors, latches, a plinth line
  const fx = (y, z) => P(D, y, z);
  const panel = (y0, y1, z0, z1) => poly(rrect(y0, z0, y1, z1, 2, 3).map((q) => fx(q.u, q.v)));
  let d = panel(6, Wd / 2 - 3, Z0 + 8, H - 8) + panel(Wd / 2 + 3, Wd - 6, Z0 + 8, H - 8) + seg(fx(2, Z0 + 4), fx(Wd - 2, Z0 + 4));
  d += seg(fx(Wd / 2 - 8, H - 22), fx(Wd / 2 - 8, H - 30)) + seg(fx(Wd / 2 + 8, H - 22), fx(Wd / 2 + 8, H - 30));
  mk("path", { class: "nf lo", d }, cab.g);
  // the chamber mouth and the ice block in it
  mk("path", { class: "nf lo", d: poly(rrect(HX + 2, 6, D - 6, Wd - 6, 2, 3).map((q) => P(q.u, q.v, H))) }, g);
  const ice = rrect(14, 16, D - 14, Wd - 18, 2, 3);
  mk("path", { class: "nf", d: poly(ice.map((q) => P(q.u, q.v, H))) + seg(P(20, 30, H), P(30, 40, H)) + seg(P(30, 40, H), P(28, 52, H)) }, g);

  const sil = mk("path", { class: "sil hi" }, g), cr2 = mk("path", { class: "nf lo" }, g);
  const ang = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const s = Math.sin(rad(a)), c = Math.cos(rad(a));
    const at = (x, y, dz) => { const xr = x - HX; return P(HX + xr * c - dz * s, y, H + xr * s + dz * c); };
    const pts = [];
    for (const dz of [0, HH]) for (const q of rrect(HX, 2, D - 2, Wd - 2, 3, 3)) pts.push(at(q.u, q.v, dz));
    sil.setAttribute("d", poly(hull(pts)));
    cr2.setAttribute("d", poly(rrect(HX + 1.4, 3.4, D - 3.4, Wd - 3.4, 2, 3).map((q) => at(q.u, q.v, HH))) + seg(at(D - 9, Wd / 2 - 9, HH), at(D - 9, Wd / 2 + 9, HH)));
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  let lastP = null, tgt = null;
  function lift(p) {
    lastP = p;
    let a = REST;
    if (p) {
      const [wx, wy] = unproj(C, p[0], p[1], H);
      if (wy > -30 && wy < Wd + 30 && wx > -40 && wx < D + 50) a = maxA * clamp((wx + 30) / (D + 40), 0.3, 1);
    }
    a = Math.round(a);
    if (a === tgt) return;
    tgt = a;
    ang.t = a;
    read.textContent = a === REST ? "rest" : Math.round(3 + a / 9) + "°C";
    B.wake();
  }
  lift(null);
  bag.add(pointer(stage, { move: lift, leave: () => lift(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; tgt = null; lift(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "icebox",
  means: "A wooden ice box: the pointer lifts the top hatch on its back hinge and shows the ice block; nearer the front, wider.",
  rules: [1, 3, 5, 6],
  range: [40, 75, 95],
  tour: [[215, 146], [180, 130], [250, 170], null],
  mount,
});
