/**
 * Tube filler: a benchtop filler, a column on a base plate carrying an arm
 * with a tapered hopper and a nozzle under it, a holder cup standing a clear
 * tube beneath the nozzle, and two crimp jaws at the tube's open top. The
 * pointer's height along the tube is the fill: the paste rises to it on a
 * spring, and when the tube is full the jaws close on it. At rest the tube
 * is a third full and the nozzle is bright.
 *
 * The pattern: one level along a track (abwheel), read from the pointer's
 * screen height against the tube's rest pose.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, ringAt, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZB = 8, ZT = 46, FULL = 35, REST = 13, CLOSE = 2.4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let full = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-18, -30, -4], [18, 16, -4], [18, -30, -4], [-18, 16, -4], [-15, -15, 86], [15, 15, 86]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2.5, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };

  put(solid(g), box(-18, -30, 18, 16, -4, 0, 4, 1.6));
  put(solid(g), box(-5, -28, 5, -20, 0, 64));
  put(solid(g), prism(P, front, circ(7, 24), circ(6, 24), 0, ZB));
  const jawL = solid(g);
  const paste = solid(g);
  const tube = mk("path", { class: "sil nf" }, g), lip = mk("path", { class: "nf lo" }, g);
  const T = prism(P, front, circ(5, 24), circ(4.4, 24), ZB, ZT);
  tube.setAttribute("d", T.sil); lip.setAttribute("d", T.crease);
  const jawR = solid(g);
  const nozzle = solid(g);
  put(nozzle, prism(P, front, circ(2.2, 16), circ(1.6, 16), 50, 58));
  put(solid(g), box(-5, -24, 5, 4, 58, 64));
  // the hopper: a taper, wider at the top
  const foot = circ(6, 24), top = circ(15, 32);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 64).concat(ringAt(P, top, 86)))), crease: poly(ringAt(P, circ(13.8, 32), 86)) });

  let lastL = NaN, lastJ = NaN;
  function draw(lv, c) {
    if (lv !== lastL) { lastL = lv; put(paste, prism(P, front, circ(4.3, 24), circ(3.6, 24), ZB, ZB + Math.max(lv, 0.4))); }
    if (c !== lastJ) { lastJ = c; put(jawL, box(-15 + c, -6, -7.5 + c, 6, 40, 46, 1.6, 0.7)); put(jawR, box(7.5 - c, -6, 15 - c, 6, 40, 46, 1.6, 0.7)); }
  }

  const sp = spring(REST), jaw = tween(0);
  const B = register(stage, (dt, now) => { const m = stepS(sp, dt); draw(sp.x, tval(jaw, now)); return m || !tdone(jaw, now); });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t;
    tset(jaw, t >= full ? CLOSE : 0, performance.now(), t >= full ? 260 : 0);
    nozzle.sil.classList.toggle("hi", t === REST);
    paste.sil.classList.toggle("hi", t !== REST);
    read.textContent = t === REST ? "rest" : Math.round((t / FULL) * 50) + " ml";
    B.wake();
  }
  // the tube's rest pose on screen: its axis, and how far one unit of height moves
  const [ax, ay] = P(0, 0, ZB), dz = ay - P(0, 0, ZB + 1)[1];
  function move([sx, sy]) {
    const z = (ay - sy) / dz;
    if (Math.abs(sx - ax) > 34 || z < -8 || z > ZT - ZB + 10) return aim(REST);
    aim(Math.round(clamp(z, 2, FULL)));
  }
  aim(REST);
  draw(REST, 0);
  bag.add(pointer(stage, { move, leave: () => aim(REST) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { full = v; }, destroy: bag.dispose };
}

hairline({
  name: "tubefiller",
  means: "A benchtop tube filler: paste fills the clear tube up to the pointer, and the crimp jaws close when it is full.",
  rules: [1, 3, 5, 8],
  range: [28, 35, 35],
  tour: [[188, 220], [188, 184], [188, 150], null],
  mount,
});
