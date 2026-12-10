/**
 * Fondant funnel: a confectioner's funnel held on a stand over a tray, with
 * a plunger rod down its middle and a few fondant drops already set on the
 * tray. The pointer lifts the rod: the higher it is over the funnel, the
 * higher the rod rides on a spring and the bigger the drop that swells at the
 * spout. At rest the rod is seated with a bead at the tip; the knob is bright.
 * The slider is how quickly the rod follows.
 *
 * The pattern: a continuous lift (terrain's spring, on one value); the hit is
 * a fixed screen band through the funnel's rest pose, read by height.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FZ0 = 36, FZ1 = 60, RF0 = 5, RF1 = 20, SPZ = 26, LMAX = 18, REST = 2;
const DROPS = [[-16, 4], [-6, 16], [10, 14], [16, -4]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0], [0, 0, 84 + LMAX]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-30, -30, 30, 30, 8, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, 3));
  // the stand: a post at the back and a bracket reaching into the funnel
  put(solid(g), prism(P, front, circ(3, 20).map((q) => ({ ...q, v: q.v - 24 })), circ(2, 20).map((q) => ({ ...q, v: q.v - 24 })), 3, 56));
  const [br, bi] = rings(-2.5, -24, 2.5, -8, 2, 0.7);
  put(solid(g), prism(P, front, br, bi, 50, 54));
  for (const [x, y] of DROPS.slice().sort((a, b) => a[0] + a[1] - b[0] - b[1])) {
    const sh = (r) => circ(r, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    put(solid(g), prism(P, front, sh(3.6), sh(2.4), 3, 5.5));
  }
  const drop = mk("path", { class: "sil" }, g);
  put(solid(g), prism(P, front, circ(3, 20), circ(2, 20), SPZ, FZ0 + 2));
  // the funnel: a foot ring and a wide top ring, hulled; the opening drawn whole
  const foot = circ(RF0, 40), top = circ(RF1, 48);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, foot, FZ0).concat(ringAt(P, top, FZ1)))) }, g);
  mk("path", { class: "nf", d: poly(ringAt(P, top, FZ1)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(RF1 - 2, 48), FZ1 - 1)) }, g);
  const rod = solid(g), knob = solid(g);
  knob.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw(L) {
    if (L === last) return;
    last = L;
    put(rod, prism(P, front, circ(1.8, 16), circ(1, 16), 50 + L, 80 + L));
    put(knob, prism(P, front, circ(5.5, 24), circ(4, 24), 80 + L, 84 + L));
    // the drop at the spout: a bead that swells with the lift, hanging from the tip
    const r = 1.6 + (L / LMAX) * 3.4, c = P(0, 0, SPZ - r * 1.1), R = r * 2.2;
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = (i / 24) * Math.PI * 2, w = Math.sin(t / 2) ** 0.6;
      pts.push([c[0] + R * Math.sin(t) * w * 0.95, c[1] + R * Math.cos(t) * (Math.cos(t) < 0 ? 1.5 : 1)]);
    }
    drop.setAttribute("d", poly(pts));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, LMAX)); return m; });
  bag.add(B.unregister);

  const [cx, y0] = P(0, 0, SPZ - 10), y1 = P(0, 0, 90)[1], band = (RF1 + 6) * 2.2;
  function to(L) {
    sp.t = L === null ? REST : L;
    read.textContent = L === null ? "rest" : ((L / LMAX) * 2.5).toFixed(1) + " ml";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => to(Math.abs(sx - cx) > band || sy > y0 + 10 ? null : Math.round(clamp((y0 - sy) / (y0 - y1), 0, 1) * LMAX * 10) / 10),
    leave: () => to(null),
  }));
  bag.add(() => svg.replaceChildren());
  to(null);
  draw(REST);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "fondantfunnel",
  means: "A fondant funnel on a stand: the pointer lifts its plunger rod, and a drop swells at the spout as it rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 160], [200, 120], [200, 200], null],
  mount,
});
