/**
 * Crank calculator: a ribbed cylinder with a carriage ring on top, a ring of
 * ten counter windows round its top face and a crank on a shaft at its
 * centre. The nearer the pointer, the more turns: the crank turns them over
 * and the counter ring advances, the crank stopping over the newest window, which is bright. At rest three
 * turns are counted. The slider is the most turns the pointer can ask for.
 *
 * The pattern: a discrete count (tween) from how near the pointer is; the
 * hit is the rest pose's screen centre, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, circ,
  disposer, flatDot, mk, place, pointer, put, register, solid, tween, tset, tval, tdone,
} = HL;

const RB = 20, ZB = 56, ZK = 66, AR = 17, REST = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-24, -24, 0], [24, 24, 0], [24, -24, 0], [-24, 24, 0], [0, 0, ZK + 22], [AR + 4, AR + 4, ZK + 22], [-AR - 4, -AR - 4, ZK + 22]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RB, 56), circ(RB - 1.6, 56), 0, ZB));
  const rib = [];
  for (let k = 0; k < 7; k++) { const t = Math.PI * 0.25 + (k - 3) * 0.24; rib.push(seg(P(RB * Math.cos(t), RB * Math.sin(t), 8), P(RB * Math.cos(t), RB * Math.sin(t), ZB - 10))); }
  mk("path", { class: "nf lo", d: rib.join("") }, g);
  put(solid(g), prism(P, front, circ(RB + 3, 56), circ(RB + 1.6, 56), ZB, ZK));
  const dots = Array.from({ length: 10 }, (_, k) => {
    const t = (k / 10) * Math.PI * 2 - 2.2, el = flatDot(g, C, 1.3, "dot off");
    place(el, P(17 * Math.cos(t), 17 * Math.sin(t), ZK)); return el;
  });
  put(solid(g), prism(P, front, circ(2.6, 20), null, ZK, ZK + 9));
  const arm = mk("path", { class: "sil" }, g), knob = solid(g);
  const tw = tween(REST);
  let count = REST, last = NaN;
  function draw(now) {
    const a = Math.round((tval(tw, now) * Math.PI * 2.2 - 2.2) * 1000) / 1000;
    if (a === last) return;
    last = a;
    const ex = AR * Math.cos(a), ey = AR * Math.sin(a), disc = (x, y, z, r) => circ(r, 20).map((q) => P(x + q.u, y + q.v, z));
    arm.setAttribute("d", poly(hull(disc(0, 0, ZK + 9, 3.5).concat(disc(0, 0, ZK + 12, 3.5), disc(ex, ey, ZK + 9, 2.5), disc(ex, ey, ZK + 12, 2.5)))));
    put(knob, prism(P, front, circ(2.8, 20).map((q) => ({ ...q, u: q.u + ex, v: q.v + ey })), null, ZK + 12, ZK + 22));
  }
  draw(0);
  const B = register(stage, (dt, now) => { draw(now); return !tdone(tw, now); });
  bag.add(B.unregister);

  const Q = P(0, 0, 40);
  function aim(pt) {
    const d = pt ? Math.hypot(pt[0] - Q[0], pt[1] - Q[1]) : Infinity, on = d < 180;
    count = on ? Math.round((1 - clamp((d - 20) / 150, 0, 1)) * 9 * most) : REST;
    tset(tw, count, performance.now(), 0);
    dots.forEach((el, k) => el.setAttribute("class", k === count ? "dot" : k < count ? "dot m" : "dot off"));
    read.textContent = on ? String(count) : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "crankcalculator",
  means: "A crank calculator: the nearer the pointer, the more turns the top crank makes, and the counter ring advances with it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[200, 73], [200, 177], [200, 229], null],
  mount,
});
