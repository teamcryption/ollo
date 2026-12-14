/**
 * Self-rescuer: a miner's belt-worn breathing canister, a rounded case with
 * a carry strap round its middle and a latch plate on its face, and a hinged
 * lid over the mouthpiece. The pointer is where the lid should swing to: the
 * higher it rises above the hinge, the further the lid flips open on a
 * spring, uncovering the mouthpiece. At rest the lid stands ajar, bright.
 * The slider is how far the lid may open.
 *
 * The pattern: a continuous swing (a spring on an angle); the hit is a fixed
 * band on screen around the hinge, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, ringAt, rrect, run, r2, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -14, X1 = 14, Y0 = -10, Y1 = 10, TOP = 40, LT = 6, REST = 24, AMIN = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amax = value;
  const C = Cam(45, 0.5, 3.9);
  const lidRing = rrect(X0, Y0, X1, Y1, 6, 6), lidIn = rrect(X0 + 1.8, Y0 + 1.8, X1 - 1.8, Y1 - 1.8, 4.2, 6);
  const lidPt = (u, v, h, a) => { const ry = v - Y0, c = Math.cos(a), s = Math.sin(a); return [u, Y0 + ry * c - h * s, TOP + ry * s + h * c]; };
  const ext = [[X0, Y0, 0], [X1, Y1, 0], [X1, Y0, 0], [X0, Y1, 0]];
  for (const a of [0, 90, 130]) for (const q of lidRing) for (const h of [0, LT]) ext.push(lidPt(q.u, q.v, h, rad(a)));
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the case: one rounded solid, the strap round its middle, the latch plate, the open top
  const [br, bi] = rings(X0, Y0, X1, Y1, 6, 1.8);
  const body = solid(g);
  put(body, prism(P, front, br, bi, 0, TOP));
  const fr = run(br, front);
  const latch = fillet([P(-4, Y1, TOP - 13), P(4, Y1, TOP - 13), P(4, Y1, TOP - 4), P(-4, Y1, TOP - 4)], [1.5, 1.5, 1.5, 1.5]);
  mk("path", { class: "nf lo", d: open(ringAt(P, fr, 13)) + open(ringAt(P, fr, 19)) + poly(latch) + poly(ringAt(P, bi, TOP)) }, body.g);

  // the mouthpiece inside: a wide bite flange and the bit standing from it
  const [fr1, fi1] = rings(-7, -6, 7, 6, 6, 1.2);
  put(solid(g), prism(P, front, fr1, fi1, TOP - 2, TOP + 1));
  const [mr, mi] = rings(-3.5, -3, 3.5, 3, 3, 1);
  put(solid(g), prism(P, front, mr, mi, TOP + 1, TOP + 6));

  // the lid, hinged along the back edge
  const lid = solid(g);
  lid.sil.classList.add("hi");
  const sp = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const a = rad(deg), pts = [];
    for (const q of lidRing) { pts.push(P(...lidPt(q.u, q.v, 0, a))); pts.push(P(...lidPt(q.u, q.v, LT, a))); }
    lid.sil.setAttribute("d", poly(hull(pts)));
    const h = deg < 39 ? LT : 0;
    lid.cr.setAttribute("d", poly(lidIn.map((q) => P(...lidPt(q.u, q.v, h, a)))));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(r2(sp.x)); return m; });
  bag.add(B.unregister);

  const H = P(0, Y0, TOP);
  function aim(p) {
    if (!p || Math.abs(p[0] - H[0]) > 110 || p[1] < H[1] - 140 || p[1] > H[1] + 150) return null;
    return clamp(AMIN + ((H[1] + 50 - p[1]) / 140) * (amax - AMIN), AMIN, amax);
  }
  function target(a) {
    sp.t = a ?? REST;
    read.textContent = a == null ? "rest" : Math.round(a) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => target(aim(p)), leave: () => target(null) }));
  bag.add(() => svg.replaceChildren());
  target(null);
  return { set: (v) => { amax = v; }, destroy: bag.dispose };
}

hairline({
  name: "selfrescuer",
  means: "A miner's self-rescuer: its hinged lid flips open toward the pointer, uncovering the mouthpiece inside.",
  rules: [1, 3, 5, 8],
  range: [60, 110, 130],
  tour: [[200, 200], [230, 110], [235, 38], null],
  mount,
});
