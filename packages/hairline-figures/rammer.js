/**
 * Rammer: a trench rammer, the jumping-jack compactor. A flat shoe on the
 * ground, a bellows leg over it, the engine box on top and a handle frame
 * reaching back. The pointer is the throttle: the nearer it comes to the
 * shoe, the higher the whole machine hops off its print in the trench.
 * At rest it hangs a hand's width up, the shoe bright. The slider is the
 * highest hop.
 *
 * The pattern: a continuous answer on one spring, hit on the ground plane.
 */
const {
  Cam, fit, facing, poly, prism, proj, rings, ringAt, rrect, run, open, unproj, spring, stepS, clamp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = 4, MAXH = 18, R = 46, TOPZ = 46;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 3.7);
  fit(C, [[-30, -14, 0], [18, 14, 0], [18, -14, 0], [-30, 14, 0], [-30, 0, TOPZ + MAXH], [12, 12, TOPZ + MAXH]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the print in the trench floor, where the shoe lands
  mk("path", { class: "nf dash", d: poly(ringAt(P, rrect(-16, -12, 16, 12, 4, 4), 0)) }, g);
  const parts = mk("g", {}, g);
  const handle = solid(parts), handleIn = mk("path", { class: "nf lo" }, handle.g);
  const shoe = solid(parts), leg = solid(parts), folds = mk("path", { class: "nf lo" }, leg.g), engine = solid(parts);
  const tank = solid(parts);
  shoe.sil.classList.add("hi");
  const sp = spring(REST);
  let last = NaN;

  function draw(h) {
    if (h === last) return;
    last = h;
    const box = (x0, y0, x1, y1, r, b, z0, z1, s) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0 + h, z1 + h)); };
    box(-30, -9, -8, 9, 4, 1.2, 40, 43, handle);
    handleIn.setAttribute("d", poly(ringAt(P, rrect(-26, -5, -12, 5, 2.5, 4), 43 + h)));
    box(-16, -12, 16, 12, 4, 1.2, 0, 3, shoe);
    box(-6, -6, 6, 6, 5, 1, 3, 26, leg);
    const ring = rrect(-6, -6, 6, 6, 5, 4), keep = run(ring, front);
    folds.setAttribute("d", [8, 12, 16, 20].map((z) => open(ringAt(P, keep, z + h))).join(""));
    box(-12, -10, 10, 10, 5, 1.6, 26, 40, engine);
    box(-4, -6, 6, 4, 3, 1, 40, 45, tank);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -40 || x > 30 || y < -26 || y > 26) return -1;
    return clamp(1 - Math.hypot(x, y) / R, 0, 1);
  }
  function setT(u) {
    sp.t = u < 0 ? REST : 2 + u * MAXH * amp;
    read.textContent = u < 0 ? "rest" : Math.round(sp.t * 1.5) + " cm";
    B.wake();
  }
  setT(-1);
  bag.add(pointer(stage, { move: (p) => setT(hit(p)), leave: () => setT(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "rammer",
  means: "A trench rammer: the nearer the pointer comes to its shoe, the higher the machine hops off its print.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.8, 1],
  tour: [[226, 291], [216, 270], [216, 247], null],
  mount,
});
