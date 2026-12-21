/**
 * Traffic jam: a three-lane road with three cars in each lane, bunched
 * bumper to bumper. The pointer's place along the road sets the flow: the
 * further along, the wider the gaps open, each lane at its own pace, and the
 * lead car of the lane under the pointer is bright. At rest the jam is tight
 * and the middle lane's lead car is bright. The read-out is the speed.
 *
 * The pattern: one value answering where the pointer stands (spring); the
 * hit is the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const K = 0.6, LANES = [10, 30, 50], START = [10, 0, 18], PACE = [1, 0.8, 1.15], GAP0 = 33, GAP1 = 52, L = 158, REST = 0.08;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
function car(p, P, front) {
  const far = mk("path", { class: "sil" }, p), body = solid(p), near = mk("path", { class: "sil" }, p), hubs = mk("path", { class: "nf lo" }, p), cabin = solid(p), glass = mk("path", { class: "nf lo" }, p);
  const FOOT = rrect(-25, -11, 25, 11, 5), SILL = rrect(-24.4, -10.4, 23, 10.4, 5), IN = rrect(-23.2, -9.2, 21.8, 9.2, 4), C0 = rrect(-19, -9.4, 12, 9.4, 3), C1 = rrect(-13, -7.4, 3, 7.4, 3), C2 = rrect(-12, -6.4, 2, 6.4, 2.2);
  return (cx, cy) => {
    const T = (r) => turn(r.map((q) => ({ ...q, u: q.u * K, v: q.v * K })), 0, cx, cy), Lp = (u, v, h) => P(cx + u * K, cy + v * K, h * K);
    const taper = (sol, foot, top, inner, z0, z1) => put(sol, { sil: poly(hull([...ringAt(P, T(foot), z0 * K), ...ringAt(P, T(top), z1 * K)])), crease: open(ringAt(P, run(T(inner), front), z1 * K)) });
    const wheel = (u, v, r) => poly(circ(r, 20).map((q) => Lp(u + q.u, v, 4.8 + q.v)));
    far.setAttribute("d", [-15, 15].map((u) => wheel(u, 8, 4.8)).join(""));
    taper(body, FOOT, SILL, IN, 3.4, 12);
    near.setAttribute("d", [-15, 15].map((u) => wheel(u, -11, 4.8)).join(""));
    hubs.setAttribute("d", [-15, 15].map((u) => wheel(u, -11, 2.4)).join(""));
    taper(cabin, C0, C1, C2, 12, 20);
    const onNose = (v, t) => Lp(lerp(12, 3, t), v * lerp(1, 0.82, t), 12 + 8 * t);
    glass.setAttribute("d", poly([onNose(-7.4, 0.14), onNose(7.4, 0.14), onNose(6.6, 0.84), onNose(-6.6, 0.84)]));
    return body;
  };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-14, 0, -3], [L, 0, -3], [-14, 60, -3], [L, 60, -3], [L - 10, 0, 14]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const slab = solid(g), [ra, ri] = rings(-14, 0, L, 60, 5, 1.4);
  put(slab, prism(P, front, ra, ri, -3, 0));
  let d = "";
  for (const y of [20, 40]) for (let x = -8; x < L - 6; x += 14) d += seg(P(x, y, 0), P(x + 7, y, 0));
  mk("path", { class: "nf lo", d: d + seg(P(-10, 2.5, 0), P(L - 4, 2.5, 0)) + seg(P(-10, 57.5, 0), P(L - 4, 57.5, 0)) }, g);
  const cars = [];
  LANES.forEach((y, l) => { for (let i = 0; i < 3; i++) cars.push({ l, i, y, pose: car(mk("g", {}, g), P, front), body: null }); });

  const sp = spring(REST);
  let last = NaN, lit = null, lane = 1;
  function draw() {
    const s = sp.x;
    if (s === last) return;
    last = s;
    cars.forEach((c) => {
      const gap = lerp(GAP0, GAP1, clamp(s * PACE[c.l], 0, 1)) + (c.i === 1 ? 1.5 : 0);
      c.body = c.pose(START[c.l] + 10 + c.i * gap, c.y);
    });
  }
  function light(l) {
    if (lit) lit.classList.remove("hi");
    lit = cars[l * 3 + 2].body.sil;
    lit.classList.add("hi");
  }
  draw();
  light(1);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -16 || x > L + 2 || y < -4 || y > 64) return leave();
    sp.t = REST + (1 - REST) * clamp((x + 10) / (L - 20), 0, 1) * reach;
    lane = clamp(Math.floor(y / 20), 0, 2);
    light(lane);
    read.textContent = Math.round(lerp(4, 96, sp.t)) + " km/h";
    B.wake();
  }
  function leave() {
    sp.t = REST;
    light(1);
    read.textContent = "rest";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "cartrafficjam",
  means: "A traffic jam on a three-lane road: further along the road, the bunched cars open their gaps and the speed climbs.",
  rules: [1, 3, 4, 5, 8],
  range: [0.3, 1, 1],
  tour: [[159, 121], [237, 160], [289, 186], null],
  mount,
});
