/**
 * Toll plaza: a wide canopy over five islands, a booth on each, and four lanes
 * between them, every lane closed by a barrier arm with a car pulling up to
 * it. The pointer lifts the barrier of its lane, the neighbours less, and the
 * cars roll up as their arms rise. At rest one arm, bright, stands half open.
 * The slider is how high an arm may lift.
 *
 * The pattern: a falloff along a row (terrain), one spring per lane.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, run, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const PITCH = 40, W = 180, D0 = 12, D1 = 142, ARM = 30, AY = 67, AZ = 12;
const REST = [0.16, 0.68, 0.3, 0.06], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.4);
  fit(C, [[-4, D1, -4], [W + 4, D0, -4], [W + 4, D1, -4], [-4, 22, 66], [W, 22, 66]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const shape = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };
  const box = (p, ...a) => { const s = solid(p); put(s, shape(...a)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));

  box(g, -4, D0, W + 4, D1, -4, 0, 4, 1.5);
  // islands, booths and the posts that carry the canopy
  for (let k = 0; k < 5; k++) {
    const x = 10 + k * PITCH;
    box(g, x - 6, 20, x + 6, 84, 0, 3, 6, 1);
    box(g, x - 2, 28, x + 2, 32, 3, 58, 1, 0.5);
    box(g, x - 5, 36, x + 5, 58, 3, 32, 1.6);
    line(g, fy(58, x - 3.4, 15, x + 3.4, 28), "");
    line(g, fx(x + 5, 39, 15, 55, 28), "");
    line(g, seg(P(x + 5, 47, 15), P(x + 5, 47, 28)));
    box(g, x - 6, 35, x + 6, 59, 32, 34.4, 1.8);
    box(g, x - 1.6, 48, x + 1.6, 51, 34.4, 58, 0.8, 0.4);
  }
  // the canopy: a deep slab, its joints, a lamp over every lane
  box(g, -3, 22, W + 3, 62, 56, 66, 4, 2);
  line(g, [0, 1, 2, 3, 4].map((k) => seg(P(10 + k * PITCH, 26, 66), P(10 + k * PITCH, 58, 66))).join(""));
  for (let k = 0; k < 4; k++) line(g, fy(62, 23 + k * PITCH, 58.4, 37 + k * PITCH, 63.6, 2.6), "");

  // barriers stand before the canopy; the cars nearer still
  const lanes = REST.map((q, k) => {
    const x = 10 + k * PITCH;
    box(g, x - 3, AY - 3, x + 3, AY + 3, 3, 15, 1, 0.6);
    return { x, q: spring(q), last: NaN, arm: line(g, "", "sil"), bands: line(g, "") };
  });
  for (const l of lanes) {
    const c = mk("g", {}, g);
    l.car = { body: solid(c), cab: solid(c), glass: line(c, "", ""), marks: line(c, ""), wheels: line(c, "", "") };
  }
  const wheel = (x, y) => poly([...Array(16)].map((_, i) => P(x, y + 3 * Math.cos(i * Math.PI / 8), 3 + 3 * Math.sin(i * Math.PI / 8))));
  function draw(l) {
    if (l.q.x === l.last) return;
    const q = (l.last = l.q.x), a = rad(q * 84), c = Math.cos(a), s = Math.sin(a);
    const at = (u, v) => P(l.x + u * c - v * s, AY + 3.4, AZ + u * s + v * c);
    l.arm.setAttribute("d", poly([at(-4, -1.9), at(ARM, -1.1), at(ARM + 0.8, 0), at(ARM, 1.1), at(-4, 1.9), at(-4.8, 0)]));
    l.bands.setAttribute("d", [8, 15, 22].map((u) => seg(at(u, -1.4), at(u + 1.6, 1.4))).join(""));
    const x = l.x + 20, y = 108 - 32 * q, k = l.car;
    put(k.body, shape(x - 8, y, x + 8, y + 30, 2, 9, 3.4, 1));
    const foot = rrect(x - 7, y + 8, x + 7, y + 27, 3), top = rrect(x - 5.6, y + 12, x + 5.6, y + 23.4, 2.4), inn = rrect(x - 4.8, y + 12.8, x + 4.8, y + 22.6, 1.8);
    put(k.cab, { sil: poly(hull(ringAt(P, foot, 9).concat(ringAt(P, top, 16)))), crease: open(ringAt(P, run(inn, front), 16)) });
    k.glass.setAttribute("d", poly([P(x - 5, y + 26, 10), P(x + 5, y + 26, 10), P(x + 4.4, y + 24, 15), P(x - 4.4, y + 24, 15)]) + poly([P(x + 6.8, y + 11, 10), P(x + 6.8, y + 24, 10), P(x + 5.8, y + 21.6, 15), P(x + 5.8, y + 13.4, 15)]));
    k.marks.setAttribute("d", seg(P(x - 6, y + 30, 6), P(x - 3, y + 30, 6)) + seg(P(x + 3, y + 30, 6), P(x + 6, y + 30, 6)));
    k.wheels.setAttribute("d", wheel(x + 8, y + 6.4) + wheel(x + 8, y + 23.6));
  }
  const B = register(stage, (dt) => { let m = false; for (const l of lanes) { if (stepS(l.q, dt)) m = true; draw(l); } return m; });
  bag.add(B.unregister);

  function set(at) {
    const wx = at === null ? null : clamp(at, 24, 156);
    let act = FAV;
    if (wx !== null) act = clamp(Math.round((wx - 30) / PITCH), 0, 3);
    lanes.forEach((l, k) => {
      l.q.t = wx === null ? REST[k] : reach * clamp(1 - Math.max(0, Math.abs(wx - 30 - k * PITCH) - 10) / 62, 0, 1);
      l.arm.classList.toggle("hi", k === act);
    });
    read.textContent = wx === null ? "rest" : Math.round(lanes[act].q.t * 84) + "°";
    B.wake();
  }
  lanes.forEach(draw); set(null);
  bag.add(pointer(stage, { move: (p) => set(unproj(C, p[0], p[1], 0)[0]), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "tollplaza",
  means: "A motorway toll plaza: the barrier in the pointer's lane lifts, its neighbours follow less, and the cars roll up.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[90, 220], [170, 250], [270, 250], null],
  mount,
});
