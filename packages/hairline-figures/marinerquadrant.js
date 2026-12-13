/**
 * Mariner quadrant: a quarter-circle plate hung from a ring at its apex, a
 * degree scale round its arc, two pinhole sights on one edge, and a plumb line
 * with its bob hanging from the apex. The quadrant tilts toward the pointer's
 * side on a spring; the plumb line keeps hanging straight down, so it swings
 * across the scale and the read-out gives the angle. At rest the plate leans
 * a little and the plumb line is bright. The slider is the widest tilt.
 *
 * The pattern: a continuous tilt (spring on an angle) from the pointer's
 * screen x, which never moves with the drawing.
 */
const {
  Cam, circ, clamp, fit, flatDot, hull, open, place, poly, proj, rad, ringAt, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const HA = 84, R = 66, REST = -10, TH = 1.2;
const E1 = [Math.SQRT1_2, -Math.SQRT1_2, 0], N = [Math.SQRT1_2, Math.SQRT1_2, 0];
const W = (a, b, c) => [E1[0] * a + N[0] * c, E1[1] * a + N[1] * c, HA + b];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let span = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [W(0, 13, 0), W(0, -R - 12, 0), W(-65, -15, 0), W(65, -15, 0)], 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  const Q = (a, b, c) => P(...W(a, b, c));
  const pol = (deg, r) => [r * Math.cos(rad(deg)), r * Math.sin(rad(deg))];

  // the hanging ring above the apex
  mk("path", { d: poly(Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * 2 * Math.PI; return Q(4.6 * Math.cos(t), 6.6 + 4.6 * Math.sin(t), 0); })), class: "nf" }, g);
  const tabs = [mk("path", { class: "sil" }, g), mk("path", { class: "sil" }, g)];
  const back = mk("path", { class: "lo" }, g), face = mk("path", { class: "sil" }, g);
  const ticks = mk("path", { class: "nf lo" }, g), arcIn = mk("path", { class: "nf lo" }, g);
  const holes = [flatDot(g, C, 1.3, "dot off"), flatDot(g, C, 1.3, "dot off")];
  mk("path", { d: poly(Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * 2 * Math.PI; return Q(2.2 * Math.cos(t), 2.2 * Math.sin(t), TH + 1); })), class: "" }, g);
  // the plumb line and its bob, always straight down
  const L = W(0, 0, TH + 1.6), zb = HA - R - 4;
  const line = mk("path", { d: seg(P(...L), P(L[0], L[1], zb + 1)), class: "nf hi" }, g);
  const ring = (r, z) => ringAt(P, circ(r, 20).map((q) => ({ ...q, u: q.u + L[0], v: q.v + L[1] })), z);
  const bob = mk("path", { d: poly(hull(ring(0.6, zb + 1).concat(ring(3, zb - 2), ring(3.2, zb - 3.5), ring(2, zb - 5.6)))), class: "hi" }, g);

  const ang = spring(REST);
  let last = NaN, over = false;
  function draw() {
    const th = Math.round(ang.x * 20) / 20;
    if (th === last) return;
    last = th;
    const f0 = -135 + th, f1 = -45 + th, pts = [[0, 0]];
    for (let i = 0; i <= 24; i++) pts.push(pol(f0 + (i / 24) * 90, R));
    const rr = pts.map((_, i) => (i === 0 || i === 1 || i === 25 ? 3 : 0.4));
    const shape = HL.fillet(pts, rr, 3);
    back.setAttribute("d", poly(shape.map(([a, b]) => Q(a, b, -TH))));
    face.setAttribute("d", poly(shape.map(([a, b]) => Q(a, b, TH))));
    let d = "";
    for (let k = 0; k <= 18; k++) { const f = f0 + k * 5, [a0, b0] = pol(f, R - 3), [a1, b1] = pol(f, R - (k % 3 ? 7 : 10.5)); d += seg(Q(a0, b0, TH), Q(a1, b1, TH)); }
    ticks.setAttribute("d", d);
    arcIn.setAttribute("d", open(Array.from({ length: 25 }, (_, i) => { const [a, b] = pol(f0 + (i / 24) * 90, R - 12); return Q(a, b, TH); })));
    // the sights: two tabs off the left edge, each with a pinhole
    const u = [Math.cos(rad(f0)), Math.sin(rad(f0))], o = [Math.cos(rad(f0 - 90)), Math.sin(rad(f0 - 90))];
    [16, 46].forEach((s, k) => {
      const at = (p, q) => [u[0] * p + o[0] * q, u[1] * p + o[1] * q];
      const tab = HL.fillet([at(s - 4, -2), at(s + 4, -2), at(s + 4, 6), at(s - 4, 6)], [0.5, 0.5, 2, 2], 3);
      tabs[k].setAttribute("d", poly(tab.map(([a, b]) => Q(a, b, 0))));
      const [ha, hb] = at(s, 3);
      place(holes[k], Q(ha, hb, 0.4));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    over = !!p && p[1] > 20 && p[1] < 300;
    ang.t = over ? clamp((p[0] - 200) / 120, -1, 1) * 34 * span : REST;
    read.textContent = over ? `${Math.round(45 - ang.t)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  void line; void bob;
  return { set: (v) => { span = v; }, destroy: bag.dispose };
}

hairline({
  name: "marinerquadrant",
  means: "A mariner's quadrant on its ring: it tilts toward the pointer and the plumb line swings across the degree scale.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[127, 172], [273, 245], [200, 229], null],
  mount,
});
