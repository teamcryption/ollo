/**
 * Pop-up house plan: a flat drawing sheet with a floor plan in its middle and
 * a paper house cut from the same sheet. Four walls are hinged on the plan's
 * outline and each long wall carries half the roof on a second crease. The
 * nearer the pointer is to the plan, the further the house folds up; at the
 * sheet's edge it lies flat again as its own net. At rest it stands half
 * folded, the near roof panel bright. The slider is how far it folds.
 *
 * The pattern: one fold, a spring on the angle; the hit is the sheet's plane.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 124, X0 = 39, X1 = 85, Y0 = 45, Y1 = 79, H = 20, PITCH = 42, REST = 74, Z = 1.6;
const HALF = (Y1 - Y0) / 2, GAB = HALF * Math.tan(rad(PITCH)), ROOF = HALF / Math.cos(rad(PITCH)), MID = (Y0 + Y1) / 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let full = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[0, 0, 0], [W, W, 0], [W, 0, 0], [0, W, 0], [X0, Y0, 46]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const pt = (q) => P(q[0], q[1], q[2]);
  const round = (pts, r) => poly(fillet(pts, pts.map(() => r), 3));
  const face = (par, cls, pts, r = 1.5) => mk("path", { class: cls, d: round(pts.map(pt), r) }, par);
  const lines = (pairs) => pairs.map(([a, b]) => seg(pt(a), pt(b))).join("");
  const marks = (par, pairs) => mk("path", { class: "nf lo", d: lines(pairs) }, par);
  const box = (par, [x0, y0, x1, y1, z0, z1], r = 1.2, b = 0.7) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  box(g, [0, 0, W, W, 0, Z], 5, 3);

  // the plan on the sheet: outline, partitions with door gaps, and the creases of the net
  const on = (pairs) => pairs.map(([a, b, c, d]) => [[a, b, Z], [c, d, Z]]);
  const reach = H + ROOF, tip = H + GAB;
  mk("path", { class: "nf dash", d: lines(on([
    [X0, Y1, X0, Y1 + reach], [X1, Y1, X1, Y1 + reach], [X0, Y1 + reach, X1, Y1 + reach], [X0, Y0, X0, Y0 - reach], [X1, Y0, X1, Y0 - reach], [X0, Y0 - reach, X1, Y0 - reach],
    [X1, Y0, X1 + H, Y0], [X1 + H, Y0, X1 + tip, MID], [X1 + tip, MID, X1 + H, Y1], [X1 + H, Y1, X1, Y1], [X0, Y0, X0 - H, Y0], [X0 - H, Y0, X0 - tip, MID], [X0 - tip, MID, X0 - H, Y1], [X0 - H, Y1, X0, Y1],
  ])) }, g);
  face(g, "nf", [[X0, Y0, Z], [X1, Y0, Z], [X1, Y1, Z], [X0, Y1, Z]]);
  marks(g, on([[X0 + 20, Y0, X0 + 20, Y0 + 11], [X0 + 20, Y0 + 18, X0 + 20, Y1], [X0 + 20, MID, X0 + 30, MID], [X0 + 37, MID, X1, MID],
    [X1 - 14, Y0 + 3, X1 - 14, Y0 + 12], [X1 - 14, Y0 + 12, X1 - 3, Y0 + 12], [X0 + 4, Y0 + 4, X0 + 4, Y0 + 14], [X0 + 4, Y0 + 14, X0 + 14, Y0 + 14], [X0 + 14, Y0 + 14, X0 + 14, Y0 + 4], [X0 + 14, Y0 + 4, X0 + 4, Y0 + 4]]));

  // a panel: an outline and its openings, in (along the crease, up from the crease)
  const panel = (map, outline, holes) => ({ map, outline, holes, sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) });
  const win = (a, b, s, t) => [[a, s], [b, s], [b, t], [a, t]];
  const long = (y, dir) => (a, [u, s]) => [u, y + dir * s * Math.cos(a), Z + s * Math.sin(a)];
  const slope = (y, dir) => (a, [u, s]) => {
    const b = a * (180 - PITCH) / 90;
    return [u, y + dir * (H * Math.cos(a) + s * Math.cos(b)), Z + H * Math.sin(a) + s * Math.sin(b)];
  };
  const end = (x, dir) => (a, [u, s]) => [x + dir * s * Math.cos(a), u, Z + s * Math.sin(a)];
  const wall = win(X0, X1, 0, H), roof = win(X0, X1, 0, ROOF), gable = [[Y0, 0], [Y1, 0], [Y1, H], [MID, H + GAB], [Y0, H]];
  const panels = [
    panel(long(Y0, -1), wall, [win(X0 + 8, X0 + 18, 7, 15), win(X1 - 18, X1 - 8, 7, 15)]),
    panel(slope(Y0, -1), roof, []),
    panel(end(X0, -1), gable, [win(MID - 6, MID + 6, 7, 15)]),
    panel(end(X1, 1), gable, [win(Y0 + 6, Y0 + 14, 7, 15), win(Y1 - 14, Y1 - 6, 7, 15), win(MID - 3, MID + 3, 21, 27)]),
    panel(long(Y1, 1), wall, [win(X0 + 5, X0 + 14, 7, 15), win(X0 + 19, X0 + 27, 0, 15), win(X1 - 14, X1 - 5, 7, 15)]),
    panel(slope(Y1, 1), roof, [win(X0 + 9, X0 + 18, 7, 15)]),
  ];
  panels[5].sil.classList.add("hi");

  const fold = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const a = rad(deg);
    for (const p of panels) {
      const at = (q) => pt(p.map(a, q));
      p.sil.setAttribute("d", round(p.outline.map(at), 1.2));
      p.cr.setAttribute("d", p.holes.map((h) => round(h.map(at), 0.8)).join(""));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(fold, dt); draw(clamp(fold.x, 0, 90)); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const [x, y] = p ? unproj(C, p[0], p[1], Z) : [0, 0];
    const on = p && x > -8 && y > -8 && x < W + 8 && y < W + 8;
    fold.t = on ? full * clamp(1.25 - Math.hypot(x - 62, y - 62) / 56, 0, 1) : REST;
    read.textContent = on ? Math.round(fold.t) + "°" : "rest";
    B.wake();
  }
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { full = v; }, destroy: bag.dispose };
}

hairline({
  name: "popupplan",
  means: "A paper house cut from its own floor plan: near the plan the walls and roof fold up, at the sheet's edge they lie flat.",
  rules: [1, 3, 5, 6],
  range: [70, 90, 90],
  tour: [[200, 168], [200, 250], [120, 190], null],
  mount,
});
