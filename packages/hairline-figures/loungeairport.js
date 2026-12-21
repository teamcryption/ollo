/**
 * Airport lounge: an open-top cutaway of a departure lounge on one slab, a
 * tall window of panes along the back wall with a parked jet's tail fin
 * beyond, a buffet counter with domed dishes along the left wall, and four
 * swivel armchairs on round pedestals facing the window. Each chair turns on
 * a spring toward the pointer, the nearer ones more. At rest they face the
 * window at slightly different angles, one bright. The slider is the reach.
 *
 * The pattern: parts turning to face the pointer (officechairs); the pointer
 * is read on the ground plane.
 */
const {
  Cam, clamp, circ, fit, facing, hull, poly, prism, proj, rad, rings, ringAt, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = 150, RY = 100, WZ = 50, CY = 56, CXS = [44, 72, 100, 128], REST = [-12, 6, -4, 14], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, -4], [RX, 0, -4], [0, RY, -4], [RX, RY, -4], [0, 0, WZ], [RX, 0, WZ], [0, RY, WZ]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const onY = (y, x0, x1, z0, z1) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);

  box(0, 0, RX, RY, -4, 0, 6, 2);
  box(0, 0, RX, 5, 0, WZ, 1.5, 0.7);
  box(0, 0, 5, RY, 0, WZ, 1.5, 0.7);
  // the window wall: five tall panes, and a jet's tail fin beyond them
  let win = onY(5, 30, 146, 6, 44);
  for (let x = 53.2; x < 146; x += 23.2) win += seg(P(x, 5, 6), P(x, 5, 44));
  win += poly([P(96, 5, 10), P(120, 5, 10), P(128, 5, 36), P(118, 5, 36)]) + seg(P(70, 5, 10), P(140, 5, 10));
  mk("path", { class: "nf lo", d: win }, g);
  // the buffet counter with three domed dishes
  box(6, 18, 24, 84, 0, 18, 2, 1);
  mk("path", { class: "nf lo", d: seg(P(24, 22, 4), P(24, 80, 4)) }, g);
  for (const y of [28, 48, 68]) {
    const r = circ(6, 16).map((s) => ({ ...s, u: s.u + 15, v: s.v + y })), r2 = circ(3.5, 16).map((s) => ({ ...s, u: s.u + 15, v: s.v + y }));
    const d = solid(g);
    d.sil.setAttribute("d", poly(hull(ringAt(P, r, 18).concat(ringAt(P, r, 21), ringAt(P, r2, 25)))));
    d.cr.setAttribute("d", seg(P(15, y, 25), P(15, y, 27)));
  }

  // a chair: pedestal, then seat, back and arms rotated by its angle
  const turn = (ring, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((p) => ({ u: cx + p.u * c - p.v * s, v: cy + p.u * s + p.v * c, nu: p.nu * c - p.nv * s, nv: p.nu * s + p.nv * c })); };
  const part = (u0, v0, u1, v1, r, b) => [rrect(u0, v0, u1, v1, r, 4), rrect(u0 + b, v0 + b, u1 - b, v1 - b, r - b, 4)];
  const SEAT = part(-9, -9, 9, 9, 3, 1.2), BACK = part(-10, 6, 10, 11, 2, 0.8), ARM = [part(-11, -8, -7, 10, 1.5, 0.6), part(7, -8, 11, 10, 1.5, 0.6)];
  const chairs = CXS.map((x, k) => {
    const base = solid(g), [br, bi] = [circ(7, 16), circ(5.8, 16)].map((r) => r.map((s) => ({ ...s, u: s.u + x, v: s.v + CY })));
    put(base, prism(P, front, br, bi, 0, 2));
    mk("path", { class: "nf lo", d: seg(P(x, CY, 2), P(x, CY, 8)) }, g);
    const grp = mk("g", {}, g);
    return { k, x, grp, seat: solid(grp), back: solid(grp), arms: [solid(grp), solid(grp)], a: spring(REST[k]), last: NaN };
  });
  function draw(c, deg) {
    if (deg === c.last) return;
    c.last = deg;
    const a = rad(deg), T = ([r, i]) => [turn(r, c.x, CY, a), turn(i, c.x, CY, a)];
    const pr = (s, ri, z0, z1) => { const [r, i] = T(ri); put(s, prism(P, front, r, i, z0, z1)); };
    pr(c.seat, SEAT, 8, 14);
    pr(c.back, BACK, 8, 30);
    pr(c.arms[0], ARM[0], 8, 20); pr(c.arms[1], ARM[1], 8, 20);
    // paint far to near inside the chair: the back sits behind the seat when the chair faces the window
    const parts = [c.seat.g, c.back.g, c.arms[0].g, c.arms[1].g];
    const depth = (gp, u, v) => { const cs = Math.cos(a), sn = Math.sin(a); return (c.x + u * cs - v * sn) + (CY + u * sn + v * cs); };
    const ds = [depth(0, 0, 0), depth(0, 0, 8.5), depth(0, -9, 1), depth(0, 9, 1)];
    parts.map((p, i) => [p, ds[i]]).sort((m, n) => m[1] - n[1]).forEach(([p]) => c.grp.appendChild(p));
  }

  chairs[FAV].seat.sil.classList.add("hi"); chairs[FAV].back.sil.classList.add("hi");
  const B = register(stage, (dt) => { let m = false; for (const c of chairs) { if (stepS(c.a, dt)) m = true; draw(c, c.a.x); } return m; });
  bag.add(B.unregister);

  let near = -1;
  function light(k) { chairs.forEach((c, i) => { const on = i === (k < 0 ? FAV : k); c.seat.sil.classList.toggle("hi", on); c.back.sil.classList.toggle("hi", on); }); }
  function move([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, 0);
    if (wx < 0 || wx > RX || wy < 0 || wy > RY) return leave();
    near = 0;
    chairs.forEach((c, i) => {
      // the chair's back is at +v, so it faces -v; angle 0 faces the window (-y)
      const want = Math.atan2(wx - c.x, -(wy - CY)) * 180 / Math.PI, d = Math.hypot(wx - c.x, wy - CY);
      const w = clamp(1 - d / 120, 0.25, 1) * (0.4 + 0.6 * reach);
      c.a.t = clamp(want, -150, 150) * w;
      if (Math.abs(wx - c.x) < Math.abs(wx - chairs[near].x)) near = i;
    });
    light(near);
    read.textContent = Math.round(chairs[near].a.t) + "°";
    B.wake();
  }
  function leave() { chairs.forEach((c, k) => { c.a.t = REST[k]; }); near = -1; light(-1); read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "loungeairport",
  means: "An airport lounge with a window wall and a buffet: the swivel armchairs turn toward the pointer, the nearest the most.",
  rules: [1, 3, 5, 6],
  range: [0, 1, 1],
  tour: [[111, 204], [249, 204], [166, 245], null],
  mount,
});
