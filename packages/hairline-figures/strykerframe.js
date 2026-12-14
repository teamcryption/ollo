/**
 * Stryker frame: a turning bed, two end pedestals on wide feet joined by a
 * base rail, each carrying a turning wheel, and between the wheels the bed:
 * two stretcher frames sandwiched together that turn as one about the long
 * axis. The pointer is the side the bed should face: it rolls toward it on a
 * spring. At rest the bed lies tilted a little, its upper frame bright.
 * The slider is how far the bed may roll.
 *
 * The pattern: a continuous roll (a spring on an angle); the hit is on the
 * ground plane, which never moves; the two frames swap paint order by depth.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rad, rings, rrect, r2, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZP = 44, PX = 54, HALF = 47, W = 13, GAP = 7, TH = 1.6, REST = 20;
const FOOT = rrect(-HALF, -W, HALF, W, 4, 6), FIN = rrect(-HALF + 2, -W + 2, HALF - 2, W - 2, 2.5, 6);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amax = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-PX - 9, -20, 0], [PX + 9, 20, 0], [PX + 9, -20, 0], [-PX - 9, 20, 0], [-PX, 0, ZP + 22], [PX, 0, ZP + 22], [0, 0, ZP - 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x0, x1) => { const R = (x) => circ(16, 32).map((q) => P(x, q.u, ZP + q.v)); return poly(hull(R(x0).concat(R(x1)))); };
  const stand = (x, side) => {
    const [fr, fi] = rings(x - 9, -20, x + 9, 20, 4, 1.2);
    put(solid(g), prism(P, front, fr, fi, 0, 4));
    if (side > 0) mk("path", { class: "sil", d: disc(x - 7, x - 4) }, g);
    const [pr, pi] = rings(x - 5, -6, x + 5, 6, 3, 1);
    put(solid(g), prism(P, front, pr, pi, 4, ZP + 2));
    if (side < 0) mk("path", { class: "sil", d: disc(x + 4, x + 7) }, g);
  };

  // far stand, base rail, far wheel; then the bed; then the near wheel and stand
  stand(-PX, -1);
  const [rr, ri] = rings(-PX + 5, -3, PX - 5, 3, 2, 0.8);
  put(solid(g), prism(P, front, rr, ri, 4, 9));
  const bed = mk("g", {}, g);
  const frames = [GAP, -GAP].map((c) => ({ c, s: solid(bed) }));
  frames[0].s.sil.classList.add("hi");
  stand(PX, 1);

  const sp = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const a = rad(deg), co = Math.cos(a), si = Math.sin(a);
    const pt = (x, y, z) => P(x, y * co - z * si, ZP + y * si + z * co);
    const up = -0.612 * si + 0.5 * co > 0;
    const depth = (c) => -c * si * 0.612 + c * co * 0.5;
    for (const f of frames) {
      const pts = [];
      for (const q of FOOT) { pts.push(pt(q.u, q.v, f.c - TH)); pts.push(pt(q.u, q.v, f.c + TH)); }
      f.s.sil.setAttribute("d", poly(hull(pts)));
      f.s.cr.setAttribute("d", poly(FIN.map((q) => pt(q.u, q.v, f.c + (up ? TH : -TH)))));
    }
    frames.slice().sort((p, q) => depth(p.c) - depth(q.c)).forEach((f) => bed.appendChild(f.s.g));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(r2(sp.x)); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) return null;
    const [x, y] = unproj(C, p[0], p[1], 0);
    if (Math.abs(x) > 80 || Math.abs(y) > 90) return null;
    return clamp(-y * 1.3, -amax, amax);
  }
  function target(a) {
    sp.t = a ?? REST;
    read.textContent = a == null ? "rest" : Math.round(Math.abs(a)) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => target(aim(p)), leave: () => target(null) }));
  bag.add(() => svg.replaceChildren());
  target(null);
  return { set: (v) => { amax = v; }, destroy: bag.dispose };
}

hairline({
  name: "strykerframe",
  means: "A Stryker turning frame: the sandwiched bed rolls about its long axis to face the side the pointer is on.",
  rules: [1, 3, 5, 6],
  range: [30, 60, 75],
  tour: [[285, 170], [200, 200], [143, 241], null],
  mount,
});
