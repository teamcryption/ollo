/**
 * Anniversary clock: a round base under a glass dome; inside, a column holds
 * the clock's drum and dial, and from it a fine wire hangs the torsion
 * pendulum, four balls on a cross. The pointer's x twists the balls toward
 * it on a spring; leaving lets them settle to a slight twist. The balls are
 * the bright mark. The slider is the largest twist.
 *
 * The pattern: one part answering a continuous input (aim, on an angle).
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, rings, seg,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const RB = 40, RD = 33, ZB = 7, ZC = 64, ZT = 97, ZP = 26, RP = 15, BR = 3.4, REST = 25;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  let amp = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [0, 0, ZT]], 200, 166);
  const P = proj(C), front = facing(C);
  const o = P(0, 0, 0), sR = Math.hypot(P(1, -1, 0)[0] - o[0], P(1, -1, 0)[1] - o[1]) / Math.SQRT2;
  const ball = (x, y, z, r) => { const c = P(x, y, z); return Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return [c[0] + r * sR * Math.cos(t), c[1] + r * sR * Math.sin(t)]; }); };
  const vdisc = (y0, z, r) => Array.from({ length: 32 }, (_, i) => { const t = (i / 32) * Math.PI * 2, d = r * Math.cos(t) / Math.SQRT2; return P(d + y0, -d + y0, z + r * Math.sin(t)); });
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RB, 72), circ(RB - 2, 72), 0, ZB));
  // the column behind, the wire, the pendulum, the drum
  put(solid(g), prism(P, front, disc(-9, -9, 2.6), null, ZB, 58));
  const wire = mk("path", { class: "nf lo", d: seg(P(0, 0, 52), P(0, 0, ZP + 2)) }, g);
  const pend = mk("g", {}, g);
  const cross = mk("path", { class: "nf" }, pend);
  const balls = [0, 1, 2, 3].map(() => mk("path", { class: "sil hi" }, pend));
  put(solid(g), prism(P, front, disc(0, 0, 2), null, 50, 54));
  mk("path", { class: "sil", d: poly(hull(vdisc(-3, ZC, 13).concat(vdisc(2, ZC, 13)))) }, g);
  mk("path", { class: "nf", d: poly(vdisc(2, ZC, 10.5)) }, g);
  mk("path", { class: "nf lo", d: seg(P(2, 2, ZC), P(2, 2, ZC + 8)) + seg(P(2, 2, ZC), P(6, -2, ZC - 2)) }, g);
  // the glass dome: a cylinder with a round top
  const dome = [];
  for (let k = 0; k <= 8; k++) { const t = (k / 8) * (Math.PI / 2); for (const q of circ(RD * Math.cos(t), 40)) dome.push(P(q.u, q.v, ZC + 2 + (ZT - ZC - 2) * Math.sin(t))); }
  for (const q of circ(RD, 40)) dome.push(P(q.u, q.v, ZB));
  mk("path", { class: "nf sil", d: poly(hull(dome)) }, g);
  mk("path", { class: "nf lo", d: poly(circ(RD, 72).map((q) => P(q.u, q.v, ZB))) }, g);
  void wire;

  const th = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const pts = [0, 1, 2, 3].map((k) => { const t = rad(a) + (k * Math.PI) / 2; return [RP * Math.cos(t), RP * Math.sin(t)]; });
    cross.setAttribute("d", seg(P(pts[0][0], pts[0][1], ZP), P(pts[2][0], pts[2][1], ZP)) + seg(P(pts[1][0], pts[1][1], ZP), P(pts[3][0], pts[3][1], ZP)));
    const order = pts.map((p, k) => [p[0] + p[1], k]).sort((u, v) => u[0] - v[0]);
    order.forEach(([, k]) => { balls[k].setAttribute("d", poly(ball(pts[k][0], pts[k][1], ZP, BR))); pend.appendChild(balls[k]); });
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(th.x); return m; });
  bag.add(B.unregister);

  const cx = P(0, 0, ZP)[0];
  function aim(t, on) {
    th.t = t;
    read.textContent = on ? (t >= 0 ? "+" : "") + Math.round(t) + "°" : "rest";
    B.wake();
  }
  aim(REST, false);
  bag.add(pointer(stage, {
    move: ([sx]) => aim(clamp((sx - cx) / 70, -1, 1) * amp, true),
    leave: () => aim(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "anniversaryclock",
  means: "An anniversary clock under a glass dome: the torsion pendulum's balls twist toward the pointer and settle back.",
  rules: [1, 3, 5, 8],
  range: [45, 90, 120],
  tour: [[250, 220], [150, 220], [200, 150], null],
  mount,
});
