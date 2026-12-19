/**
 * Electric pen: a stencil pen standing on its needle, a tapered nib, a grip
 * collar on the barrel, and on top a bracket carrying two motor coils and a
 * spoked flywheel with its crank pin. The pointer is the hand on the switch:
 * the nearer it comes, the faster the flywheel spins and the needle strokes.
 * At rest the motor is still, the flywheel bright. The slider is the reach.
 *
 * The pattern: a continuous speed on a spring; the hit is on the ground
 * plane, which never moves. Motion runs only while the speed is above zero.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RW = 19, ZT = 96, REV = 7, PH0 = 0.9;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-RW, -RW, 0], [RW, RW, 0], [RW, -RW, ZT + 4], [-RW, RW, ZT + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const mark = mk("path", { class: "nf lo" }, g);
  mark.setAttribute("d", poly(disc(0, 0, 2.2, 16).map((q) => P(q.u, q.v, 0))));
  const needle = mk("path", { class: "nf sil" }, g);
  const nibs = solid(g);
  mk("path", { d: poly(hull(disc(0, 0, 1, 12).map((q) => P(q.u, q.v, 9)).concat(disc(0, 0, 4, 24).map((q) => P(q.u, q.v, 22))))), class: "sil" }, nibs.g);
  put(solid(g), prism(P, front, disc(0, 0, 4, 24), disc(0, 0, 3.2, 24), 22, 36));
  put(solid(g), prism(P, front, disc(0, 0, 5.4, 28), disc(0, 0, 4.6, 28), 36, 46));
  put(solid(g), prism(P, front, disc(0, 0, 4, 24), disc(0, 0, 3.2, 24), 46, 74));
  const [br, bi] = rings(-15, -6, 15, 6, 4, 1.2);
  put(solid(g), prism(P, front, br, bi, 74, 77));
  put(solid(g), prism(P, front, disc(-8, 0, 4.6), disc(-8, 0, 3.8), 77, 89));
  put(solid(g), prism(P, front, disc(8, 0, 4.6), disc(8, 0, 3.8), 77, 89));
  put(solid(g), prism(P, front, disc(0, 0, 2.2, 16), disc(0, 0, 1.6, 16), 77, ZT - 3));
  const wheel = solid(g);
  put(wheel, prism(P, front, disc(0, 0, RW, 64), disc(0, 0, RW - 2.4, 64), ZT - 3, ZT));
  wheel.sil.classList.add("hi");
  const spokes = mk("path", { class: "nf lo" }, g), pin = mk("path", { class: "sil" }, g);

  const sp = spring(0);
  let ph = PH0, last = "", over = false;
  function draw() {
    const key = ph.toFixed(3);
    if (key === last) return;
    last = key;
    let d = "";
    for (let k = 0; k < 4; k++) {
      const a = ph + (k * Math.PI) / 2;
      d += seg(P(2.6 * Math.cos(a), 2.6 * Math.sin(a), ZT), P((RW - 2.6) * Math.cos(a), (RW - 2.6) * Math.sin(a), ZT));
    }
    spokes.setAttribute("d", d);
    const px = (RW - 5) * Math.cos(ph), py = (RW - 5) * Math.sin(ph);
    pin.setAttribute("d", poly(hull(disc(px, py, 1.6, 12).map((q) => P(q.u, q.v, ZT)).concat(disc(px, py, 1.6, 12).map((q) => P(q.u, q.v, ZT + 3))))));
    const lift = 2.6 * (1 - Math.cos(ph - PH0)) / 2;
    needle.setAttribute("d", seg(P(0, 0, 9), P(0, 0, 0.6 + lift * 1.6)));
  }
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt), on = sp.x > 0.004;
    if (on) ph = (ph + sp.x * REV * Math.PI * 2 * dt) % (Math.PI * 2);
    draw();
    if (over) read.textContent = Math.round((sp.x * 3000) / 50) * 50 + " rpm";
    return m || on;
  });
  bag.add(B.unregister);

  function aim(p) {
    over = false;
    let t = 0;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), dd = Math.hypot(x, y);
      if (dd < reach * 1.6) { over = true; t = lerp(1, 0.12, clamp(dd / reach, 0, 1)); }
    }
    sp.t = t;
    if (!over) read.textContent = "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "electricpen",
  means: "An electric stencil pen: its flywheel spins and its needle strokes faster as the pointer comes near.",
  rules: [1, 3, 5, 7],
  range: [40, 80, 140],
  tour: [[200, 290], [120, 260], [300, 200], null],
  mount,
});
