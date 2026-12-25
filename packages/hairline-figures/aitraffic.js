/**
 * Smart crossroads: two roads cross on one slab, four kerbed corners with
 * zebra crossings and stop lines, a traffic light on two corners and two
 * cars on each road. The pointer picks a road: its light turns green (the
 * one bright lamp) and its cars roll through the junction, the lead car
 * first, while the other road's cars queue at the stop line. At rest the
 * long road has green. The slider is the gap between the two cars setting off.
 *
 * The pattern: a choice between two, hit on the ground plane, which never moves.
 */
const {
  Cam, facing, fit, flatDot, place, prism, proj, rings, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const E = 58, RW = 13, KZ = 1.6, RED = [-25, -48], GO = [40, 14], SECS = ["26s", "18s"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-E - 2, -E - 2, -4], [E + 2, -E - 2, -4], [E + 2, E + 2, -4], [-E - 2, E + 2, -4], [18, -18, 46], [-18, 18, 46]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(solid(g), -E - 2, -E - 2, E + 2, E + 2, -4, 0, 8, 1.6);
  // road paint: dashed centre lines, stop lines, zebra stripes
  let d = "";
  [[-E + 2, -RW - 8], [RW + 8, E - 2]].forEach(([a, b]) => { d += seg(P(a, 0, 0), P(b, 0, 0)) + seg(P(0, a, 0), P(0, b, 0)); });
  mk("path", { class: "nf dash", d }, g);
  let z = seg(P(-RW - 1, 1, 0), P(-RW - 1, RW - 1, 0)) + seg(P(-RW + 1, -RW - 1, 0), P(-1, -RW - 1, 0));
  for (let k = -10; k <= 10; k += 4) z += seg(P(k, RW + 2, 0), P(k, RW + 6, 0)) + seg(P(-RW - 6, k, 0), P(-RW - 2, k, 0)) + seg(P(RW + 2, k, 0), P(RW + 6, k, 0)) + seg(P(k, -RW - 6, 0), P(k, -RW - 2, 0));
  mk("path", { class: "nf lo", d: z }, g);
  // the kerbed corners
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
    const xs = [sx * RW + sx, sx * (E - 1)].sort((a, b) => a - b), ys = [sy * RW + sy, sy * (E - 1)].sort((a, b) => a - b);
    box(solid(g), xs[0], ys[0], xs[1], ys[1], 0, KZ, 6, 1.4);
  });

  // the lights: pole and head, three lamps on the face toward the cars
  function light(x, y, axis) {
    const grp = mk("g", {}, g);
    box(solid(grp), x - 1.2, y - 1.2, x + 1.2, y + 1.2, KZ, 32, 1.1, 0.4);
    box(solid(grp), x - 3, y - 3, x + 3, y + 3, 30, 46, 2, 0.8);
    const lamps = [42.5, 38, 33.5].map((lz) => { const dt = flatDot(grp, C, 1.5, "dot off"); place(dt, axis === 0 ? P(x - 3.1, y, lz) : P(x, y - 3.1, lz)); return dt; });
    return { grp, x, y, lamps };
  }
  const lights = [light(-RW - 6, RW + 6, 0), light(RW + 6, -RW - 6, 1)];
  // the cars: a body and a cabin, laid along their road
  const cars = [];
  [0, 1].forEach((axis) => [0, 1].forEach((n) => {
    const grp = mk("g", {}, g);
    cars.push({ axis, n, grp, body: solid(grp), cab: solid(grp), pos: tween(RED[n]), last: NaN });
  }));
  function drawCar(c, p) {
    if (p === c.last) return;
    c.last = p;
    const L = c.axis === 0 ? (u0, v0, u1, v1) => [u0, v0, u1, v1] : (u0, v0, u1, v1) => [-v1, u0, -v0, u1];
    const [a0, b0, a1, b1] = L(p - 10, 1.2, p + 10, 11.4), [c0, d0, c1, d1] = L(p - 6, 2.4, p + 4, 10.2);
    box(c.body, a0, b0, a1, b1, 0.6, 6.4, 3.4, 1.1);
    box(c.cab, c0, d0, c1, d1, 6.4, 11.6, 2.8, 1);
  }
  const centre = (it) => (it.lamps ? it.x + it.y : (it.axis === 0 ? it.cur + 6 : it.cur - 6));
  let order = "";

  const B = register(stage, (_dt, now) => {
    let moving = false;
    cars.forEach((c) => { c.cur = tval(c.pos, now); drawCar(c, c.cur); if (!tdone(c.pos, now)) moving = true; });
    const items = cars.concat(lights).sort((a, b) => centre(a) - centre(b));
    const key = items.map((it) => cars.indexOf(it)).join();
    if (key !== order) { order = key; items.forEach((it) => g.appendChild(it.grp)); }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the ground; which road's band it falls in
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (Math.abs(x) > E + 2 || Math.abs(y) > E + 2) return -1;
    const inA = Math.abs(y) < RW + 2, inB = Math.abs(x) < RW + 2;
    if (inA && inB) return Math.abs(y) < Math.abs(x) ? 0 : 1;
    return inA ? 0 : inB ? 1 : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), green = a < 0 ? 0 : a;
    act = a;
    cars.forEach((c) => tset(c.pos, c.axis === green ? GO[c.n] : RED[c.n], now, c.n * stag));
    lights.forEach((l, k) => l.lamps.forEach((dt, i) => dt.setAttribute("class", k === green ? (i === 2 ? "dot" : "dot off") : (i === 0 ? "dot m" : "dot off"))));
    read.textContent = a < 0 ? "rest" : SECS[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aitraffic",
  means: "Smart crossroads: the road under the pointer gets the green light and its cars roll through while the other road queues.",
  rules: [1, 4, 5, 8],
  range: [0, 160, 320],
  tour: [[150, 135], [250, 135], [250, 185], null],
  mount,
});
