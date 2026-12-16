/**
 * Meat safe: a tall cupboard on short legs under an overhanging top, mesh
 * panels in its side and a framed mesh door hinged at its far edge. The
 * pointer swings the door open toward it, wider the nearer it comes to the
 * door's side, and shows the shelf and hook inside. At rest the door stands
 * a little ajar, bright. The slider is the widest swing.
 *
 * The pattern: one door turning on a vertical hinge (open).
 */
const { Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, rings, rrect, seg, spring, stepS, unproj, disposer, mk, pointer, put, register, solid } = HL;

const D = 50, Wd = 60, Z0 = 10, H = 96, REST = 14, TH = 2.4;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-3, -3, 0], [D + 3, Wd + 3, 0], [D + 3, -3, 0], [-3, Wd + D, 0], [-3, -3, H + 5], [-3, Wd + D, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (const [x, y] of [[4, 4], [D - 4, 4], [4, Wd - 4], [D - 4, Wd - 4]]) put(solid(g), prism(P, front, disc(x, y, 2.6), disc(x, y, 1.8), 0, Z0));
  const [cr, ci] = rings(0, 0, D, Wd, 2, 1.2);
  const cab = solid(g);
  put(cab, prism(P, front, cr, ci, Z0, H));
  // the side we see: a mesh panel in a frame
  const sx = (y, z) => P(D, y, z);
  let d = poly(rrect(8, Z0 + 10, Wd - 8, H - 10, 2, 3).map((q) => sx(q.u, q.v)));
  for (let y = 14; y < Wd - 8; y += 6) d += seg(sx(y, Z0 + 10), sx(y, H - 10));
  for (let z = Z0 + 16; z < H - 10; z += 6) d += seg(sx(8, z), sx(Wd - 8, z));
  mk("path", { class: "nf lo", d }, cab.g);
  // the doorway: its opening, a shelf, a hook hanging from the top
  const fy = (x, z) => P(x, Wd, z);
  d = poly(rrect(3, Z0 + 3, D - 3, H - 3, 2, 3).map((q) => fy(q.u, q.v))) + seg(fy(3, Z0 + 34), fy(D - 3, Z0 + 34));
  d += seg(fy(D / 2, H - 3), fy(D / 2, H - 14)) + seg(fy(D / 2, H - 14), fy(D / 2 + 3, H - 17));
  mk("path", { class: "nf lo", d }, cab.g);
  // the top, overhanging
  const [tr, ti] = rings(-3, -3, D + 3, Wd + 3, 3, 1.4);
  put(solid(g), prism(P, front, tr, ti, H, H + 5));

  const door = mk("path", { class: "sil hi" }, g), mesh = mk("path", { class: "nf lo" }, g);
  const ang = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const s = Math.sin(rad(a)), c = Math.cos(rad(a));
    const at = (u, z, w) => P(u * c - w * s, Wd + u * s + w * c, z);
    const pts = [];
    for (const w of [0, TH]) for (const q of rrect(1, Z0 + 1, D - 1, H - 1, 2, 3)) pts.push(at(q.u, q.v, w));
    door.setAttribute("d", poly(hull(pts)));
    let m = poly(rrect(7, Z0 + 7, D - 7, H - 7, 1.5, 3).map((q) => at(q.u, q.v, TH)));
    for (let u = 13; u < D - 7; u += 6) m += seg(at(u, Z0 + 7, TH), at(u, H - 7, TH));
    for (let z = Z0 + 13; z < H - 7; z += 6) m += seg(at(7, z, TH), at(D - 7, z, TH));
    m += seg(at(D - 3.5, H / 2 - 4, TH), at(D - 3.5, H / 2 + 4, TH));
    mesh.setAttribute("d", m);
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  let lastP = null, tgt = null;
  function swing(p) {
    lastP = p;
    let a = REST;
    if (p) {
      const [wx, wy] = unproj(C, p[0], p[1], H / 2);
      if (wx > -40 && wx < D + 40 && wy > -30 && wy < Wd + D + 20) a = maxA * clamp((wy + 10) / (Wd + 30), 0.3, 1);
    }
    a = Math.round(a);
    if (a === tgt) return;
    tgt = a;
    ang.t = a;
    read.textContent = a === REST ? "rest" : a + "°";
    B.wake();
  }
  swing(null);
  bag.add(pointer(stage, { move: swing, leave: () => swing(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; tgt = null; swing(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "meatsafe",
  means: "A meat safe: the pointer swings its mesh door open on the hinge toward it, showing the shelf and hook; leaving shuts it.",
  rules: [1, 3, 5, 6],
  range: [50, 95, 115],
  tour: [[191, 187], [93, 202], [240, 150], null],
  mount,
});
