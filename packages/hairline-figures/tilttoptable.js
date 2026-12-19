/**
 * Tilt-top table: a round top on a birdcage block, a turned column with a
 * knop, and three splayed legs. The pointer's nearness tips the top up on
 * its hinge, toward vertical, on a spring. At rest the top leans a little,
 * bright. The slider is how far it may tip.
 *
 * The pattern: one part answering the pointer's distance (a falloff to a floor).
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rad, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 46, R = 34, T = 2.2, OFF = 7, REST = 16, LEG = 30;
const rot = (ring, a) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value, near = -1;
  const C = Cam(45, 0.5, 2.65);
  fit(C, [[-LEG, -LEG, 0], [LEG, LEG, 0], [LEG, -LEG, 0], [-LEG, LEG, 0], [-R, -R, H + OFF + T], [R, R, H + OFF + T], [-R, OFF + T, H + R], [R, OFF + T, H + R], [R, OFF, H - R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // legs far to near; the column stands between the far leg and the near two
  const angs = [225, 345, 105].map(rad).sort((a, b) => Math.cos(a) + Math.sin(a) - (Math.cos(b) + Math.sin(b)));
  const leg = (a) => put(solid(g), prism(P, front, rot(rrect(2, -2.2, LEG, 2.2, 1.6, 4), a), rot(rrect(2.9, -1.3, LEG - 0.9, 1.3, 0.8, 4), a), 0, 4));
  leg(angs[0]);
  put(solid(g), prism(P, front, circ(3.4, 28), circ(2.5, 28), 4, H));
  put(solid(g), prism(P, front, circ(5.6, 28), circ(4.6, 28), 11, 17));
  put(solid(g), prism(P, front, circ(4.6, 28), circ(3.7, 28), H - 7, H - 3));
  leg(angs[1]); leg(angs[2]);
  const [br, bi] = rings(-5, -5, 5, 5, 1.6, 1);
  put(solid(g), prism(P, front, br, bi, H, H + OFF));

  const top = mk("path", { class: "sil hi" }, g), rim = mk("path", { class: "nf lo" }, g);
  const ring = circ(R, 72), inner = circ(R - 1.8, 72);
  const at = (q, th, w) => { const c = Math.cos(th), s = Math.sin(th); return P(q.u, q.v * c + w * s, H - q.v * s + w * c); };
  let last = NaN;
  function draw(deg) {
    if (Math.abs(deg - last) < 0.01) return;
    last = deg;
    const th = rad(deg), pts = ring.map((q) => at(q, th, OFF)).concat(ring.map((q) => at(q, th, OFF + T)));
    top.setAttribute("d", poly(hull(pts)));
    rim.setAttribute("d", poly(inner.map((q) => at(q, th, OFF + T))));
  }

  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const mid = P(0, 0, H * 0.7);
  function aim() {
    const f = near < 0 ? 0 : near < 50 ? 1 : clamp(1 - (near - 50) / 110, 0.12, 1);
    sp.t = near < 0 ? REST : REST + (max - REST) * f;
    read.textContent = near < 0 ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { near = Math.hypot(sx - mid[0], sy - mid[1]); aim(); },
    leave: () => { near = -1; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "tilttoptable",
  means: "A tilt-top table on a turned pedestal: as the pointer nears, the round top tips up on its hinge toward vertical.",
  rules: [1, 3, 5, 8],
  range: [30, 90, 90],
  tour: [[200, 113], [144, 80], [200, 280], null],
  mount,
});
