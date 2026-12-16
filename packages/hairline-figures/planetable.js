/**
 * Plane table: a surveyor's drawing board on a tripod, a sheet pinned to it
 * and an alidade, a sighting ruler with a vane at each end, lying on the sheet
 * against the station pin. The pointer is the far mark being sighted: the
 * alidade turns on its spring to point at it and the bright ray drawn along
 * its edge swings with it. At rest it lies on one bearing, two earlier rays
 * dim on the sheet. The slider is how quickly the alidade follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit is
 * on the board's top plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const TOP = 46, BX = 30, BY = 22, SX = 26, SY = 18, FOOT = 34, REST = -32, OLD = [148, 236];
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
/** How far a ray from the station runs before it leaves the sheet. */
const reach = (a) => Math.min(SX / Math.max(1e-3, Math.abs(Math.cos(a))), SY / Math.max(1e-3, Math.abs(Math.sin(a))));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[-FOOT, -FOOT, 0], [FOOT, FOOT, 0], [FOOT, -FOOT, 0], [-FOOT, FOOT, 0], [-BX, -BY, TOP + 12], [BX, -BY, TOP], [-BX, BY, TOP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the tripod: three tapered legs, far to near, then the head under the board
  const legs = [45, 165, 285].map((d) => d * Math.PI / 180).sort((a, b) => Math.cos(a) + Math.sin(a) - (Math.cos(b) + Math.sin(b)));
  for (const a of legs) {
    const top = ringAt(P, disc(4 * Math.cos(a), 4 * Math.sin(a), 1.7), TOP - 7), foot = ringAt(P, disc(FOOT * Math.cos(a), FOOT * Math.sin(a), 1.1), 0);
    mk("path", { class: "sil", d: poly(hull(top.concat(foot))) }, g);
    place(flatDot(g, C, 1.1, "dot off"), P(FOOT * Math.cos(a), FOOT * Math.sin(a), 0));
  }
  put(solid(g), prism(P, front, circ(6, 28), circ(5, 28), TOP - 8, TOP - 2.5));

  // the board, the sheet on it, two earlier rays and the station pin
  const [br, bi] = rings(-BX, -BY, BX, BY, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, TOP - 2.5, TOP));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-SX, -SY, SX, SY, 1, 2), TOP)) }, g);
  for (const d of OLD) {
    const a = d * Math.PI / 180, L = reach(a) * 0.86;
    mk("path", { class: "nf lo", d: seg(P(0, 0, TOP), P(L * Math.cos(a), L * Math.sin(a), TOP)) }, g);
    place(flatDot(g, C, 1, "dot off"), P(L * Math.cos(a), L * Math.sin(a), TOP));
  }
  const ray = mk("path", { class: "nf hi" }, g);
  place(flatDot(g, C, 1.3, "dot m"), P(0, 0, TOP));

  // the alidade: a ruler beside the ray, a vane standing at each end
  const RULE = rings(-11, 2, 11, 7, 1.2, 0.6), VANE = rings(-0.6, 2.4, 0.6, 6.6, 0.3, 0.2);
  const alid = mk("g", {}, g), ruler = solid(alid);
  const vanes = [-9.5, 9.5].map((u) => ({ u, el: solid(alid), ring: VANE[0].map((q) => ({ ...q, u: q.u + u })) }));
  const sp = spring(REST * Math.PI / 180, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const L = reach(a);
    ray.setAttribute("d", open([P(0, 0, TOP), P(L * Math.cos(a), L * Math.sin(a), TOP)]));
    put(ruler, prism(P, front, turn(RULE[0], a), turn(RULE[1], a), TOP, TOP + 2));
    // the vane nearer the viewer is painted last
    const near = Math.cos(a) + Math.sin(a) > 0 ? 1 : 0;
    vanes.forEach((v) => put(v.el, prism(P, front, turn(v.ring, a), null, TOP + 2, TOP + 11)));
    alid.append(vanes[1 - near].el.g, vanes[near].el.g);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const aim = over && Math.hypot(over[0], over[1]) > 3 ? Math.atan2(over[1], over[0]) : over ? sp.t : REST * Math.PI / 180;
    sp.t = sp.t + wrap(aim - sp.t);
    const deg = Math.round((((sp.t * 180) / Math.PI) % 360 + 360) % 360) % 360;
    read.textContent = over ? String(deg).padStart(3, "0") + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      over = Math.hypot(x, y) > 110 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "planetable",
  means: "A surveyor's plane table: the alidade turns to sight the pointer and the bright ray on the sheet swings with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[42, 137], [200, 236], [121, 38], null],
  mount,
});
