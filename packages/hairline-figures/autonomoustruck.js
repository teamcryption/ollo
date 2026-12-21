/**
 * Self-driving truck: a tractor unit and box trailer in the near lane of a
 * highway, lane lines and a barrier on the road, a lidar pod on the cab roof
 * and a sensor bar on the bumper. Ahead of it, a fan of sensing arcs lies on
 * the road. The pointer's distance ahead of the truck stretches the fan to
 * it, the arcs spacing out; the read-out is the range. At rest the fan
 * reaches a little way and the lidar pod is bright.
 *
 * The pattern: one reach following where the pointer stands (spring).
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 26, Y0 = 10, FX = 88, FY = Y0 + W / 2, RMIN = 12, RMAX = 74, REST = 30, NA = 5, HALF = 0.36;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-6, -8, 0], [170, -8, 0], [170, 52, 0], [-6, 52, 0], [0, Y0, 48]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (parent, x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(parent), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const wheel = (cx, y, r) => { const pts = []; for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push(P(cx + r * Math.cos(t), y, 7 + r * Math.sin(t))); } return poly(pts); };

  // the road: slab, a barrier along the far edge, edge line and lane dashes
  block(g, -6, -8, 170, 52, 4, 2, -3, 0);
  block(g, -4, -7, 168, -4, 1.2, 0.5, 0, 6);
  let d = seg(P(-2, 48, 0), P(166, 48, 0));
  for (let x = 0; x < 164; x += 18) d += seg(P(x, 4, 0), P(x + 9, 4, 0));
  mk("path", { class: "nf lo", d }, g);

  // the sensing fan, on the road ahead
  const fan = mk("path", { class: "nf lo" }, g);
  const edge = mk("path", { class: "nf" }, g);

  // the truck: far wheels, trailer, tractor with windscreen, lidar pod, bumper sensors
  for (const cx of [10, 22, 62, 78]) mk("path", { d: wheel(cx, Y0, 7), class: "lo" }, g);
  block(g, 2, Y0 + 2, 84, Y0 + W - 2, 2, 1, 5, 9);
  const tr = block(g, 0, Y0, 56, Y0 + W, 3, 1.4, 9, 44);
  mk("path", { class: "nf lo", d: seg(P(4, Y0 + W, 14), P(52, Y0 + W, 14)) }, tr.g);
  const cab = block(g, 60, Y0 + 1, 84, Y0 + W - 1, 6, 1.6, 9, 38);
  mk("path", { class: "nf lo", d: poly([P(84, Y0 + 5, 24), P(84, Y0 + W - 5, 24), P(84, Y0 + W - 5, 33), P(84, Y0 + 5, 33)]) + poly([P(66, Y0 + W - 1, 23), P(78, Y0 + W - 1, 23), P(78, Y0 + W - 1, 32), P(66, Y0 + W - 1, 32)]) }, cab.g);
  const pod = solid(g);
  put(pod, prism(P, front, circ(4, 20).map((q) => ({ u: q.u + 72, v: q.v + FY, nu: q.nu, nv: q.nv })), null, 38, 44));
  block(g, 83, Y0 + 4, 87, Y0 + W - 4, 1.2, 0.5, 11, 14);
  for (const cx of [10, 22, 62, 78]) { mk("path", { d: wheel(cx, Y0 + W, 7), class: "sil" }, g); mk("path", { d: wheel(cx, Y0 + W, 2.6), class: "nf lo" }, g); }

  const r = spring(REST);
  let last = NaN;
  const arc = (R) => { const pts = []; for (let i = 0; i <= 16; i++) { const a = -HALF + (2 * HALF * i) / 16; pts.push(P(FX + R * Math.cos(a), FY + R * Math.sin(a), 0.2)); } return pts; };
  function draw(R) {
    if (R === last) return;
    last = R;
    let dd = seg(P(FX, FY, 0.2), P(FX + R * Math.cos(HALF), FY + R * Math.sin(HALF), 0.2)) + seg(P(FX, FY, 0.2), P(FX + R * Math.cos(HALF), FY - R * Math.sin(HALF), 0.2));
    for (let k = 1; k < NA; k++) dd += open(arc((R * k) / NA));
    fan.setAttribute("d", dd);
    edge.setAttribute("d", open(arc(R)));
  }
  const B = register(stage, (dt) => { const m = stepS(r, dt); draw(r.x); return m; });
  bag.add(B.unregister);
  draw(REST);

  let on = null;
  function set(dist) {
    const live = dist !== null;
    if (live !== on) { on = live; pod.sil.classList.toggle("hi", !live); edge.classList.toggle("hi", live); }
    const R = live ? clamp(dist, RMIN, RMIN + (RMAX - RMIN) * reach) : REST;
    r.t = R;
    read.textContent = live ? Math.round(R * 2) + " m" : "rest";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < FX - 4 || x > 172 || y < -10 || y > 54) return set(null);
    set(Math.hypot(x - FX, y - FY));
  }
  set(null);
  bag.add(pointer(stage, { move, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "autonomoustruck",
  means: "A self-driving truck on a highway lane: its fan of sensing arcs stretches ahead to the pointer and shows the range.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[240, 215], [272, 235], [292, 228], null],
  mount,
});
