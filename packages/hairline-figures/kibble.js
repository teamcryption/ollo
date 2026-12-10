/**
 * Kibble: an ore bucket hung on its rope in a gallows headframe, two legs and
 * a crossbeam over a timber collar, the rope running over a sheave on top.
 * The pointer's height over the frame is where the kibble should be: it rides
 * up and down the shaft on a spring, and lights. At rest the kibble hangs a
 * little above the collar and the sheave is bright. The slider is the spring.
 *
 * The pattern: a continuous lift (terrain's spring, on one height); the hit
 * maps the pointer's screen y against the kibble's fixed travel.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 92, LX = 20, H0 = 4, H1 = 58, REST = 16, SR = 9, ZC = TOP + 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-26, -20, -4], [26, 20, -4], [26, -20, -4], [-26, 20, -4], [-SR, 0, ZC + SR + 1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the collar: a low plate with the shaft's mouth in it
  const [cr, ci] = rings(-24, -18, 24, 18, 5, 1.2);
  const collar = solid(g);
  put(collar, prism(P, front, cr, ci, -4, 0));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-14, -13, 14, 13, 3, 4), 0)) }, collar.g);

  const leg = (x) => { const [r, i] = rings(x - 2.5, -2.5, x + 2.5, 2.5, 1.2, 0.6); put(solid(g), prism(P, front, r, i, 0, TOP)); };
  leg(-LX);
  const rope = mk("path", { class: "nf lo" }, g);
  const kg = mk("g", {}, g);
  const ksil = mk("path", { class: "sil" }, kg), kcr = mk("path", { class: "nf lo" }, kg), bail = mk("path", { class: "nf" }, kg);
  leg(LX);
  const [br, bi] = rings(-LX - 4, -3, LX + 4, 3, 1.5, 0.6);
  put(solid(g), prism(P, front, br, bi, TOP, TOP + 5));
  // the sheave: a wheel standing in the x–z plane, a little thickness along y
  const wheel = (r, y) => Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2; return P(-SR + r * Math.cos(a), y, ZC + r * Math.sin(a)); });
  const sg = mk("g", {}, g);
  const sheave = mk("path", { class: "sil", d: poly(hull(wheel(SR, -1.6).concat(wheel(SR, 1.6)))) }, sg);
  mk("path", { class: "nf lo", d: poly(wheel(SR - 2.2, 1.6)) }, sg);
  mk("ellipse", { class: "dot off", cx: P(-SR, 1.6, ZC)[0], cy: P(-SR, 1.6, ZC)[1], rx: 1.4, ry: 1.4 }, sg);

  const foot = circ(8, 28), top = circ(11.5, 28), inner = circ(10.3, 28), band = circ(9.8, 28);
  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(z) {
    const zr = Math.round(z * 100) / 100;
    if (zr === last) return;
    last = zr;
    const zt = zr + 17;
    ksil.setAttribute("d", poly(hull(ringAt(P, foot, zr).concat(ringAt(P, top, zt)))));
    kcr.setAttribute("d", poly(ringAt(P, inner, zt)) + open(ringAt(P, run(band, front), zr + 7)));
    bail.setAttribute("d", open([P(-11.5, 0, zt), P(-8, 0, zt + 7), P(0, 0, zt + 10), P(8, 0, zt + 7), P(11.5, 0, zt)]));
    rope.setAttribute("d", seg(P(0, 0, zt + 10), P(0, 0, ZC)));
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(h.x); return m; });
  bag.add(B.unregister);

  const ya = P(0, 0, H0 + 8)[1], yb = P(0, 0, H1 + 8)[1], cx = P(0, 0, 0)[0];
  let over = false;
  function set(t) {
    over = t !== null;
    h.t = over ? H0 + t * (H1 - H0) : REST;
    ksil.classList.toggle("hi", over);
    sheave.classList.toggle("hi", !over);
    read.textContent = over ? Math.round((ZC - h.t - 27) / 2) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(Math.abs(sx - cx) > 70 || sy < yb - 40 || sy > ya + 50 ? null : clamp((sy - ya) / (yb - ya), 0, 1)),
    leave: () => set(null),
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "kibble",
  means: "An ore kibble on its rope in a headframe: the pointer's height raises or lowers the bucket up the shaft.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 215], [200, 172], [200, 125], null],
  mount,
});
