/**
 * Compactor bin: a solar street compactor, a rounded cabinet whose roof
 * slopes up to the back under a solar panel, with a hopper door on the front
 * hinged at its foot. The pointer over the bin pulls the hopper open toward
 * it, wider the nearer the front it comes. At rest the hopper sits a little
 * ajar, bright. The slider is the widest opening.
 *
 * The pattern: one lid turning on a hinge (open).
 */
const {
  Cam, clamp, fit, facing, fillet, hull, open, poly, prism, proj, rad, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const D = 44, W = 46, H = 60, ZH = 28, HY0 = 8, HY1 = 38, HL_ = 24, TH = 2.5, REST = 8, FULL = 70;
const pz = (x) => H + 3 + (D - x) * 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-4, -4, 0], [D + 22, W + 4, 0], [D + 4, -4, 0], [-4, W + 4, 0], [-4, -4, pz(-4) + 3], [-4, W + 4, pz(-4) + 3], [D + 20, HY1, ZH + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-3, -3, D + 3, W + 3, 4, 1.2);
  put(solid(g), prism(P, front, pr, pi, 0, 4));
  // the cabinet: a rounded foot, its roof sloping up to the back
  const foot = rrect(0, 0, D, W, 6, 6);
  const body = solid(g);
  body.sil.setAttribute("d", poly(hull(foot.map((q) => P(q.u, q.v, 4)).concat(foot.map((q) => P(q.u, q.v, pz(q.u)))))));
  // service door below the hopper, and the hopper's frame on the face
  const sd = fillet([[8, 7], [38, 7], [38, 22], [8, 22]], [2, 2, 2, 2]).map(([y, z]) => P(D, y, z));
  body.cr.setAttribute("d", poly(sd) + seg(P(D, 33, 15), P(D, 33, 18)) + seg(P(D, HY0 - 2, ZH - 2), P(D, HY1 + 2, ZH - 2)));
  // the solar panel: a thin plate on the sloped roof, with its cells
  const pan = solid(g), PX0 = -3, PX1 = D + 3, PY0 = -3, PY1 = W + 3;
  const pp = [];
  for (const x of [PX0, PX1]) for (const y of [PY0, PY1]) for (const t of [0.5, 2.5]) pp.push(P(x, y, pz(x) + t));
  pan.sil.setAttribute("d", poly(hull(pp)));
  let cd = open([P(PX0 + 1.5, PY1 - 1.5, pz(PX0) + 2.5), P(PX1 - 1.5, PY1 - 1.5, pz(PX1) + 2.5), P(PX1 - 1.5, PY0 + 1.5, pz(PX1) + 2.5)]);
  for (let k = 1; k < 4; k++) { const y = PY0 + (PY1 - PY0) * k / 4; cd += seg(P(PX0 + 3, y, pz(PX0 + 3) + 2.5), P(PX1 - 3, y, pz(PX1 - 3) + 2.5)); }
  for (let k = 1; k < 3; k++) { const x = PX0 + (PX1 - PX0) * k / 3; cd += seg(P(x, PY0 + 3, pz(x) + 2.5), P(x, PY1 - 3, pz(x) + 2.5)); }
  pan.cr.setAttribute("d", cd);

  // the hopper: a door hinged at its foot, with cheeks back to the face
  const hop = mk("g", {}, g);
  const sil = mk("path", { class: "sil hi" }, hop), cr = mk("path", { class: "nf lo" }, hop);
  const ang = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const s = Math.sin(rad(a)), c = Math.cos(rad(a));
    const at = (h, y, t) => P(D + h * s + t * c, y, ZH + h * c - t * s);
    const pts = [P(D, HY0, ZH + HL_), P(D, HY1, ZH + HL_)];
    for (const h of [0, HL_]) for (const y of [HY0, HY1]) for (const t of [0, TH]) pts.push(at(h, y, t));
    sil.setAttribute("d", poly(hull(pts)));
    cr.setAttribute("d",
      poly(fillet([[2, HY0 + 2], [2, HY1 - 2], [HL_ - 2, HY1 - 2], [HL_ - 2, HY0 + 2]], [1.5, 1.5, 1.5, 1.5]).map(([h, y]) => at(h, y, TH))) +
      open([at(HL_, HY0, 0), P(D, HY0, ZH + HL_), P(D, HY1, ZH + HL_), at(HL_, HY1, 0)]) +
      seg(at(HL_ - 6, HY0 + 9, TH), at(HL_ - 6, HY1 - 9, TH)));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  let tgt = null, lastP = null;
  function lift(p) {
    lastP = p;
    let a = REST;
    if (p) {
      const [wx, wy] = unproj(C, p[0], p[1], ZH);
      if (wy > -25 && wy < W + 25 && wx > -30 && wx < D + 40) a = maxA * clamp((wx + 20) / (D + 40), 0.3, 1);
    }
    a = Math.round(a);
    if (a === tgt) return;
    tgt = a;
    ang.t = a;
    read.textContent = !p || a === REST ? "rest" : Math.round((a / FULL) * 100) + "%";
    B.wake();
  }
  lift(null);
  bag.add(pointer(stage, { move: lift, leave: () => lift(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; tgt = null; lift(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "compactorbin",
  means: "A solar compactor bin: its hopper door pulls open toward the pointer, wider the nearer the front it comes.",
  rules: [1, 3, 5, 8],
  range: [30, 55, 70],
  tour: [[240, 160], [272, 190], [214, 150], null],
  mount,
});
