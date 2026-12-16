/**
 * Bale spear: a tractor's rear bale spear, a square frame of two posts and
 * two crossbars with a backing plate and a top-link lug, one long main
 * spear and two short stabiliser tines. The pointer's nearness tilts it: the
 * frame rocks back on its heel and the spears rise. At rest it leans a few
 * degrees and the main spear is bright. The slider is the top tilt.
 *
 * The pattern: a continuous angle on a spring, read from the pointer's
 * distance to the frame's fixed rest centre on screen. Every part is a
 * rounded solid in the frame's own axes, turned about the heel.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, proj, rad, ringAt, rrect, run, spring, stepS,
  disposer, mk, pointer, register, solid,
} = HL;

const REST = 3, MAX = 30, REACH = 170;
const BOXES = [[-9, -3, 3, 3, 44, 52, 2], [0, -26, 6, 26, 0, 6, 2], [0, -26, 6, -20, 6, 40, 1.6], [0, 20, 6, 26, 6, 40, 1.6], [1, -9, 5, 9, 6, 40, 1.6], [0, -26, 6, 26, 40, 46, 2]];
const SPEARS = [[-18, 10, 24, 2.2], [0, 20, 76, 3.4], [18, 10, 24, 2.2]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.8);
  const turn = (a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return ([x, y, z]) => [x * c - z * s, y, x * s + z * c]; };
  const ext = [];
  for (const a of [0, MAX]) { const T = turn(a); for (const q of [[76, 0, 20], [-9, -26, 52], [-9, 26, 52], [6, -26, 0], [6, 26, 0], [0, -26, 46], [0, 26, 46], [24, 18, 10]]) ext.push(T(q)); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const parts = BOXES.map(() => solid(g));
  const spears = SPEARS.map(() => solid(g));
  const mainSpear = spears[1];

  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const T = turn(a), W = (q) => P(...T(q));
    BOXES.forEach(([x0, y0, x1, y1, z0, z1, r], i) => {
      const o = rrect(x0, y0, x1, y1, r, 4), n = rrect(x0 + 0.8, y0 + 0.8, x1 - 0.8, y1 - 0.8, Math.max(r - 0.8, 0.4), 4);
      const pts = o.map((q) => W([q.u, q.v, z0])).concat(o.map((q) => W([q.u, q.v, z1])));
      parts[i].sil.setAttribute("d", poly(hull(pts)));
      parts[i].cr.setAttribute("d", open(run(n, front).map((q) => W([q.u, q.v, z1]))));
    });
    SPEARS.forEach(([y, z, len, r], i) => {
      const ring = (x, rr) => circ(rr, 24).map((q) => W([x, y + q.u, z + q.v]));
      const pts = ring(6, r * 1.5).concat(ring(9, r * 1.5), ring(9, r), ring(6 + len, 0.4));
      spears[i].sil.setAttribute("d", poly(hull(pts)));
      spears[i].cr.setAttribute("d", open([W([9.5, y, z + r * 0.7]), W([6 + len * 0.7, y, z + r * 0.3])]));
    });
  }
  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  mainSpear.sil.classList.add("hi");

  let over = null;
  const c = P(...turn(REST)([20, 0, 24]));
  function aim(p) {
    let a = REST, on = false;
    if (p) {
      const d = Math.hypot(p[0] - c[0], p[1] - c[1]);
      if (d < REACH) { on = true; a = lerp(REST + 4, top, clamp(1 - d / REACH, 0, 1)); }
    }
    sp.t = a;
    read.textContent = on ? Math.round(a) + "°" : "rest";
    B.wake();
  }
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: (p) => { over = p; aim(p); }, leave: () => { over = null; aim(null); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "balespear",
  means: "A tractor bale spear frame with one long spear and two short tines: it tilts back and the spears rise as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [14, 22, 30],
  tour: [[220, 170], [260, 200], [170, 120], null],
  mount,
});
