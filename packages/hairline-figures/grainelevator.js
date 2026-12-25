/**
 * Grain elevator: a tall wooden elevator with sloped shoulders and a small
 * headhouse on top, a drive shed with a truck on its ramp, and a rail wagon on
 * the track beside it. The pointer's height swings the loading spout: as it
 * comes down the wagon rolls under it and fills. At rest the spout is nearly
 * level, bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous value on a spring.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const EAVE = 62, RIDGE = 78, HEAD = 93, PIV = [9, -4, 58], LEN = 39;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-40, 78, -4], [56, -46, -4], [56, 78, -4], [-11, -22, 103]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (cls, d, to = g) => mk("path", { class: cls, d }, to);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 1, to = g) => {
    const s = solid(to), [a, c] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, c, z0, z1));
    return s;
  };
  const shape = (pts) => { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => 1.6), 3)); };
  const quad = (a, b, c, d, r = 0.8) => fillet([[a, b], [c, b], [c, d], [a, d]], [r, r, r, r], 3);
  const onX = (x, y0, z0, y1, z1, r) => poly(quad(y0, z0, y1, z1, r).map(([y, z]) => P(x, y, z)));
  const onY = (y, x0, z0, x1, z1, r) => poly(quad(x0, z0, x1, z1, r).map(([x, z]) => P(x, y, z)));

  box(-40, -46, 56, 78, -4, 0, 5, 2);
  // the track
  line("nf lo", [28, 40].map((x) => seg(P(x, -43, 0), P(x, 75, 0))).join("") + Array.from({ length: 13 }, (_, i) => seg(P(25, -41 + i * 9.5, 0), P(43, -41 + i * 9.5, 0))).join(""));

  // the elevator: body, shoulder roof, headhouse, its roof
  box(-30, -24, 8, 16, 0, EAVE, 1.5, 1);
  let d = "";
  for (let z = 10; z < EAVE - 4; z += 10) d += open([P(-29, 16, z), P(7, 16, z)]) + open([P(8, 15, z), P(8, -23, z)]);
  line("nf lo", d);
  line("sil", shape([[-32, -26, EAVE], [10, -26, EAVE], [-32, 18, EAVE], [10, 18, EAVE], [-11, -26, RIDGE], [-11, 18, RIDGE]]));
  line("nf lo", open([P(-11, 17, RIDGE - 1.5), P(8.5, 17, EAVE + 1)]));
  line("sil", poly([[-21, 12, 70], [-11, 12, RIDGE], [-1, 12, 70], [-1, -18, 70], [-1, -18, HEAD], [-21, -18, HEAD], [-21, 12, HEAD]].map((p) => P(...p))));
  line("nf", onY(12, -14, 80, -8, 88));
  line("nf", onX(-1, -8, 78, 0, 87));
  line("sil", shape([[-23, -20, HEAD], [1, -20, HEAD], [-23, 14, HEAD], [1, 14, HEAD], [-11, -20, 103], [-11, 14, 103]]));
  line("nf lo", open([P(-11, 13, 101.8), P(-0.5, 13, HEAD + 0.8)]));

  // the drive shed, its ramp, and the truck backing down from it
  box(-27, 16, 5, 34, 0, 19, 1, 0.8);
  line("nf", onY(34, -20, 0.5, -2, 16));
  line("sil", shape([[-29, 15, 18], [7, 15, 18], [-29, 36, 18], [7, 36, 18], [-11, 15, 28], [-11, 36, 28]]));
  line("nf lo", open([P(-11, 35, 27), P(5.5, 35, 18.8)]));
  line("sil", shape([[-21, 34, 4], [-1, 34, 4], [-21, 50, 0], [-1, 50, 0], [-1, 34, 0]]));
  box(-18, 45, -4, 54, 3, 15, 1.6, 1);
  line("nf", onX(-4, 46.5, 8.5, 52, 13));
  box(-20, 55, -2, 73, 4, 16, 1.2, 1.4);
  line("nf lo", onY(73, -18, 6, -4, 14));
  for (const y of [49, 68]) line("", poly(circ(3.4, 20).map((q) => P(-2, y + q.u, 3.4 + q.v))));

  // the rail wagon, drawn once and rolled along the track
  const car = mk("g", {}, g);
  box(26, -24, 42, 16, 3, 8, 1, 0.8, car);
  for (const y of [-18, -11, 3, 10]) line("", poly(circ(3, 20).map((q) => P(42, y + q.u, 3 + q.v))), car);
  box(24, -26, 44, 18, 8, 25, 1.5, 1.6, car);
  line("nf lo", [-17, -8.5, 0, 8.5].map((y) => seg(P(44, y, 9.5), P(44, y, 23.5))).join(""), car);
  const heap = line("nf", "", car);

  const pipe = line("sil hi", ""), lip = line("nf hi", "");
  line("sil", shape([-9, 1].flatMap((y) => [[8, y, 52], [13, y, 52], [13, y, 63], [8, y, 63]])));
  function draw(t) {
    const a = lerp(-0.12, 0.92, t), dx = Math.cos(a), dz = -Math.sin(a);
    const ring = (o, r) => circ(r, 22).map((q) => P(PIV[0] + dx * o - dz * q.v, PIV[1] + q.u, PIV[2] + dz * o + dx * q.v));
    pipe.setAttribute("d", poly(hull(ring(2, 3.6).concat(ring(LEN, 3)))));
    lip.setAttribute("d", poly(ring(LEN, 3)));
    const k = lerp(34, 0, t), o = P(0, 0, 0), q = P(0, k, 0);
    car.setAttribute("transform", `translate(${q[0] - o[0]} ${q[1] - o[1]})`);
    const n = 1 + 9 * t, m = [];
    for (const [r, z] of [[1, 0], [0.75, 0.5], [0.4, 0.85], [0.12, 1]]) m.push(...ringAt(P, circ(1, 24).map((q) => ({ u: 34 + q.u * 8 * r, v: -4 + q.v * 18 * r })), 25 + n * z));
    heap.setAttribute("d", poly(hull(m)));
  }

  const REST = 0.16, sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const B = register(stage, (dt) => {
    const more = stepS(sp, dt);
    if (sp.x !== last) { last = sp.x; draw(clamp(sp.x, 0, 1)); }
    return more;
  });
  bag.add(B.unregister);
  draw(REST);

  // the hit: the pointer's own place on the still frame, never the drawing
  function aim(p) {
    const on = p && p[0] > 30 && p[0] < 370 && p[1] > 16 && p[1] < 308;
    sp.t = on ? clamp((p[1] - 70) / 170, 0, 1) : REST;
    read.textContent = on ? "spout " + Math.round(lerp(0, 53, sp.t)) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "grainelevator",
  means: "A tall wooden grain elevator: the spout swings down with the pointer while the rail wagon rolls under it and fills.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[250, 120], [262, 180], [250, 240], null],
  mount,
});
