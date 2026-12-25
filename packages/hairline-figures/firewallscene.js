/**
 * Firewall: three server racks behind a brick wall that stands in a slot of
 * the floor, and loose blocks coming at it down six lanes. The pointer picks
 * a lane: the wall rises there, less to each side and staggered from it, and
 * the blocks of those lanes run up against the brick and stop. At rest the
 * wall is low and uneven, its tallest pier bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked on the floor or
 * on the wall's own plane, which never move.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const N = 6, STEP = 14, W = N * STEP, WY0 = 30, WY1 = 38, COURSE = 6, CUBE = 9;
const REST = [13, 19, 25, 19, 13, 7], FAV = 2, UP = [44, 37, 28];
const LANES = [[66], [56, 76], [72], [52, 82], [64], [54, 70]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-6, -6, -4], [W + 6, 98, -4], [-6, 98, -4], [W + 6, -6, -4], [0, 0, 50]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r = 1.6, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(solid(g), -6, -6, W + 6, 98, -4, 0, 8, 2);
  // the lanes run up to the wall
  const ln = [];
  for (let k = 1; k < N; k++) ln.push(seg(P(k * STEP, WY1 + 4, 0), P(k * STEP, 93, 0)));
  mk("path", { class: "nf lo", d: ln.join("") }, g);

  // the racks: tall cabinets with their units and lamps on the face towards the wall
  for (let k = 0; k < 3; k++) {
    const x = 1 + k * 29, s = box(solid(g), x, 0, x + 24, 18, 0, 50, 2, 1.4), d = [];
    for (let i = 0; i < 5; i++) d.push(seg(P(x + 3, 18, 12 + i * 8), P(x + 21, 18, 12 + i * 8)));
    mk("path", { class: "nf lo", d: d.join("") }, s.g);
    for (let i = 0; i < 4; i++) for (const u of [5, 8]) place(mk("circle", { class: (i + k + u) % 3 ? "dot off" : "dot m", r: 1.3 }, s.g), P(x + u, 18, 16 + i * 8));
    mk("path", { class: "nf lo", d: [0, 1, 2, 3].map((i) => seg(P(x + 12, 18, 16 + i * 8), P(x + 19, 18, 16 + i * 8))).join("") }, s.g);
  }

  const cols = REST.map((h, k) => {
    const s = solid(g);
    return { k, s, joints: mk("path", { class: "nf lo" }, s.g), z: tween(h), last: NaN };
  });
  const cubes = [];
  LANES.forEach((ys, k) => ys.forEach((y, i) => cubes.push({ k, i, home: y, s: solid(g), y: tween(y), last: NaN })));

  function drawCol(c, h) {
    if (h === c.last) return;
    c.last = h;
    const x0 = c.k * STEP, x1 = x0 + STEP;
    box(c.s, x0, WY0, x1, WY1, 0, h, 0.6, 0.9);
    const d = [];
    // the courses ride with the top; the lower ones are still in the slot
    for (let i = 0, z = h; z > 0; i++, z -= COURSE) {
      if (i) d.push(seg(P(x0 + 0.5, WY1, z), P(x1 - 0.5, WY1, z)));
      if (i && c.k === N - 1) d.push(seg(P(x1, WY1 - 0.5, z), P(x1, WY0 + 0.5, z)));
      if ((i + c.k) % 2 === 0) d.push(seg(P(x0 + STEP / 2, WY1, z), P(x0 + STEP / 2, WY1, Math.max(0, z - COURSE))));
    }
    c.joints.setAttribute("d", d.join(""));
  }
  function drawCube(c, y) {
    if (y === c.last) return;
    c.last = y;
    const x = c.k * STEP + (STEP - CUBE) / 2;
    box(c.s, x, y, x + CUBE, y + CUBE, 0, CUBE, 1.6, 1);
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const c of cols) { drawCol(c, tval(c.z, now)); if (!tdone(c.z, now)) m = true; }
    for (const c of cubes) { drawCube(c, tval(c.y, now)); if (!tdone(c.y, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let [x, y] = unproj(C, sx, sy, 0);
    if (y < WY1) {
      // behind the wall's foot: the pointer is on the wall's plane, or on a rack above it
      const q = unproj(C, sx, sy, 10), t = (WY1 - y) / (q[1] - y);
      x += (q[0] - x) * t;
      if (t * 10 > 66) return -1;
    }
    return x < -5 || x > W + 5 || y > 102 ? -1 : clamp(Math.floor(x / STEP), 0, N - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    let n = 0;
    for (const c of cols) {
      const d = Math.abs(c.k - a), dl = from < 0 ? 0 : Math.abs(c.k - from) * stag;
      tset(c.z, a < 0 || d > 2 ? REST[c.k] : Math.max(UP[d], REST[c.k]), now, dl);
      c.s.sil.classList.toggle("hi", c.k === (a < 0 ? FAV : a));
    }
    for (const c of cubes) {
      const on = a >= 0 && Math.abs(c.k - a) <= 1;
      if (on) n++;
      tset(c.y, on ? WY1 + 1 + c.i * (CUBE + 1.5) : c.home, now, from < 0 ? 0 : Math.abs(c.k - from) * stag);
    }
    read.textContent = a < 0 ? "rest" : n + " blocked";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "firewallscene",
  means: "A firewall before three servers: the bricks rise in the lane under the pointer and the blocks running at them stop.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[123, 184], [190, 218], [236, 241], null],
  mount,
});
