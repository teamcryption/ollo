/**
 * Neonatal unit: a two-wall room with a large clear incubator on its cabinet,
 * a newborn under the hood, a vital-signs monitor on a pole, a gas rail on
 * the wall and a rocking chair by a round window. The pointer lifts the hood,
 * higher on the drawing for wider, and the rocking chair tips back with it.
 * At rest the hood is a little open, bright. The slider is how far it lifts.
 *
 * The pattern: a continuous angle (a spring); the hit is the pointer's own
 * screen height, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The kit: boxes, drums, flat panels and padded bars, all rounded, all opaque. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const boxd = (s, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const box = (to, ...q) => boxd(solid(to), ...q);
  const drum = (to, x, y, R, z0, z1) => {
    const s = solid(to);
    put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1));
    return s;
  };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const path = (pts) => open(pts.map((q) => P(...q)));
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: path(pts) }, to);
  const face = (to, pts, r = 1, cls = "") => mk("path", { class: cls, d: poly(fillet(pts.map((q) => P(...q)), pts.map(() => r * S), 4)) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 18).map((q) => [a + q.u, b + q.v]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const pad = (to, pts, r, cls = "sil") => mk("path", { class: cls, d: bar(pts, r) }, to);
  return { P, front, at, boxd, box, drum, onX, onY, path, line, face, bar, pad };
}
const S = 1.8, W = 58, H = 78, X0 = -38, X1 = 24, Y0 = -8, Y1 = 28, BZ = 33, REST = 10, R = 40;
/** The hood's section, from its hinge: [toward us, up]. */
const SEC = [[0, 0], [36, 0], [36, 16], [27, 27], [0, 27]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-W - 4, W, -5], [W, -W - 4, -5], [W, W, -5], [-W - 4, -W - 4, H]], 200, 164);
  const { P, box, drum, onY, path, line, bar, pad } = kit(C, S);
  const g = mk("g", {}, svg);
  let wide = value;

  box(g, -W - 4, -W - 4, W, W, -5, 0, 2);
  box(g, -W - 4, -W - 4, -W, W, 0, H, 0.8);
  box(g, -W, -W - 4, W, -W, 0, H, 0.8);
  // a round window over the rocking chair
  for (const [r, cls] of [[17, "sil"], [14, ""]]) mk("path", { class: cls, d: poly(circ(r, 48).map((q) => P(36 + q.u, -W, 54 + q.v))) }, g);
  line(g, [[36, -W, 40], [36, -W, 68]]); line(g, [[22, -W, 54], [50, -W, 54]]);
  // the gas rail on the left wall: a long panel with its outlets and a flow tube
  box(g, -W, -8, -W + 3, 50, 47, 57, 1);
  for (const y of [2, 14, 26, 38]) mk("path", { d: poly(circ(2.8, 24).map((q) => P(-W + 3, y + q.u, 52 + q.v))) }, g);
  pad(g, [[-W + 5, 38, 48], [-W + 5, 38, 37]], 2.2);
  // a low cabinet with folded blankets, under the rail
  box(g, -W, 30, -W + 15, 54, 0, 20, 1.5);
  line(g, [[-W + 15, 32, 10], [-W + 15, 52, 10]]);
  box(g, -W + 2, 33, -W + 13, 51, 20, 23.5, 1.6); box(g, -W + 2, 33, -W + 13, 51, 23.5, 27, 1.6);

  // the monitor on its pole, behind the incubator
  drum(g, -32, -44, 8, 0, 2.5); drum(g, -32, -44, 1.5, 2.5, 52);
  box(g, -49, -48, -15, -42, 50, 74, 2);
  onY(g, -42, -46, 53, -18, 71, 1.5);
  line(g, [[-44, 63], [-39, 63], [-37, 68], [-34, 57], [-32, 63], [-20, 63]].map(([x, z]) => [x, -42, z]), "nf");
  line(g, [[-44, -42, 56], [-38, -42, 56]]);

  // the rocking chair: rockers, seat, slatted back and arms, all tipping together
  const chair = mk("g", {}, g), part = (cls = "sil") => mk("path", { class: cls }, chair);
  const r1 = part(), l1 = part(), back = part(), slats = part("nf"), m1 = part(), seat = part(), r2 = part(), l2 = part(), m2 = part();
  function rock(deg) {
    const a = rad(deg), c = Math.cos(a), s = Math.sin(a);
    // (across, forward, up) in the chair's frame, rolled on the rockers about their centre
    const q = (x, y, z) => [37 + x, -27 - R * a + y * c - (z - R) * s, R + y * s + (z - R) * c];
    const strip = (pts, r) => pts.slice(1).map((p, i) => bar([pts[i], p], r)).join("");
    const rail = (x) => {
      const on = (rr) => Array.from({ length: 13 }, (_, i) => { const b = rad(-33 + i * 5.5); return P(...q(x, rr * Math.sin(b), R - rr * Math.cos(b))); });
      return poly([...on(R), ...on(R - 2.8).reverse()]);
    };
    const leg = (x) => strip([q(x, 11, 4), q(x, 12, 26)], 1.1) + strip([q(x, -10, 4), q(x, -10, 18)], 1.1);
    const arm = (x) => bar([q(x, 13, 27), q(x, -13, 28)], 1.7);
    r1.setAttribute("d", rail(-12)); r2.setAttribute("d", rail(12));
    l1.setAttribute("d", leg(-12)); l2.setAttribute("d", leg(12));
    m1.setAttribute("d", arm(-12)); m2.setAttribute("d", arm(12));
    back.setAttribute("d", bar([q(-11, -11, 18), q(11, -11, 18), q(-11, -18, 48), q(11, -18, 48)], 1.8));
    slats.setAttribute("d", [-6.5, 0, 6.5].map((x) => path([q(x, -11, 22), q(x, -16.4, 44)])).join(""));
    seat.setAttribute("d", bar([q(-11, -10, 17), q(11, -10, 17), q(-11, 13, 17), q(11, 13, 17)], 2.2));
  }

  // the incubator: castors, cabinet with drawers, the tray
  for (const [x, y] of [[X0 + 6, Y1 - 5], [X1 - 6, Y1 - 5], [X1 - 6, Y0 + 6]]) drum(g, x, y, 2.8, 0, 5);
  box(g, X0 + 3, Y0 + 3, X1 - 3, Y1 - 3, 5, 28, 3);
  for (const x of [X0 + 21, X1 - 21]) line(g, [[x, Y1 - 3, 7], [x, Y1 - 3, 25]]);
  for (const x of [X0 + 12, -7, X1 - 12]) line(g, [[x - 3, Y1 - 3, 21], [x + 3, Y1 - 3, 21]], "nf");
  box(g, X0 - 2, Y0 - 2, X1 + 2, Y1 + 2, 28, BZ, 4);
  // the hood's far side, the mattress and the newborn, then the hood's clear near faces
  const body = mk("path", {}, g);
  box(g, X0 + 7, Y0 + 6, X1 - 7, Y1 - 6, BZ, BZ + 3.5, 3);
  const my = (Y0 + Y1) / 2;
  pad(g, [[X0 + 13, my - 5, BZ + 5], [X0 + 13, my + 5, BZ + 5]], 2.6, "");
  pad(g, [[X0 + 25, my, BZ + 8], [X0 + 43, my, BZ + 7]], 5);
  pad(g, [[X0 + 15, my, BZ + 10]], 4.8);
  for (const x of [24, 33]) line(g, [[X0 + x, my + 3, BZ + 11], [X0 + x + 6, my + 4, BZ + 5]]);
  const inner = mk("path", { class: "nf lo" }, g), ports = mk("path", { class: "nf" }, g), hood = mk("path", { class: "sil nf hi" }, g);

  const t = spring(REST);
  let last = NaN;
  function draw() {
    if (t.x === last) return;
    last = t.x;
    const a = rad(t.x), c = Math.cos(a), s = Math.sin(a);
    const q = (x, u, n) => P(x, Y0 + u * c - n * s, BZ + u * s + n * c);
    const end = (x) => fillet(SEC.map(([u, n]) => q(x, u, n)), SEC.map(() => 2.2 * S), 4), out = poly(hull(end(X0).concat(end(X1))));
    body.setAttribute("d", out); hood.setAttribute("d", out);
    inner.setAttribute("d", open([q(X0 + 1, 36, 16), q(X1 - 1, 36, 16)]) + open([q(X0 + 1, 27, 27), q(X1 - 1, 27, 27)]) + poly(end(X1 - 0.6)));
    const ring = (x, r) => poly(circ(r, 32).map((p) => q(x + p.u, 36, 8 + p.v)));
    ports.setAttribute("d", [X1 - 30, X1 - 12].map((x) => ring(x, 5.8) + ring(x, 4.3)).join(""));
    rock(lerp(-4, 13, clamp(t.x / 70, 0, 1)));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function aim() {
    t.t = over === null ? REST : over * wide;
    read.textContent = over === null ? "rest" : Math.round(t.t) + "°";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, { move: (p) => { over = clamp((230 - p[1]) / 95, 0, 1); aim(); }, leave: () => { over = null; aim(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "neonatalroom",
  means: "A neonatal unit: the incubator's clear hood lifts over the newborn as the pointer rises, and the rocking chair tips.",
  rules: [1, 3, 5, 8],
  range: [40, 66, 76],
  tour: [[200, 200], [190, 160], [200, 125], null],
  mount,
});
