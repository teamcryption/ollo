/**
 * Ultrasound room: the couch with its paper roll, a big wall screen showing
 * the fan of a scan, a changing curtain, a stool, and the scanner on its cart
 * with a long arm that carries the probe. The arm follows the pointer round
 * until the probe hangs over the couch, and the couch comes up to meet it. At
 * rest it is parked over the floor, bright. The slider is how quickly it follows.
 *
 * The pattern: one angle on a spring, aimed from the cart's column on a fixed
 * plane, which nothing on screen moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and the builders: boxes, turned boxes, drums, wall panels, lines and rods, all rounded, all opaque. */
function kit(svg, S, W, D, H) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-4, D, -4], [W, -4, -4], [W, D, -4], [-4, -4, H], [-4, D, H], [W, -4, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (to, d, cls = "nf lo") => mk("path", { class: cls, d }, to);
  const set = (s, T, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, T(a), T(b), z0, z1));
    return s;
  };
  const box = (to, ...q) => set(solid(to), (r) => r, ...q);
  // a box in a frame of its own, turned by a and standing at cx, cy
  const turn = (cx, cy, a) => (ring) => {
    const c = Math.cos(a), s = Math.sin(a);
    return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const tube = (s, x, y, R, z0, z1) => { put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1)); return s; };
  const drum = (to, ...q) => tube(solid(to), ...q);
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => path(to, poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))), cls);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => path(to, poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))), cls);
  const line = (to, pts, cls) => path(to, open(pts.map((q) => P(...q))), cls);
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 24).map((q) => [a + q.u, b + q.v]); };
  const rodD = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const rod = (to, pts, r, cls = "sil") => path(to, rodD(pts, r), cls);
  const shell = () => {
    box(g, -4, -4, W, D, -4, 0, 2);
    box(g, -4, -4, 0, D, 0, H, 0.8);
    box(g, 0, -4, W, 0, 0, H, 0.8);
  };
  return { C, P, front, g, path, set, box, turn, at, tube, drum, onX, onY, line, rodD, rod, shell };
}
const PX = 88, PY = 46, ARM = 46, ZA = 66, REST = 84, MIN = 62, MAX = 196, DEG = Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, path, set, box, turn, at, drum, onX, line, rod, rodD, shell } = kit(svg, 1.94, 118, 106, 78);
  shell();
  // the wall screen and the fan of the scan
  box(g, 0, 30, 4, 92, 34, 72, 1.5); onX(g, 4, 33, 37, 89, 69, 1.2, "nf lo");
  const fan = (r, a0 = -42, a1 = 42) => Array.from({ length: 25 }, (_, i) => { const t = lerp(a0, a1, i / 24) * DEG; return P(4, 61 + r * Math.sin(t), 68 - r * Math.cos(t)); });
  path(g, poly([...fan(5), ...fan(28).reverse()]), "nf sil");
  path(g, open(fan(13)) + open(fan(21, -42, -10)));
  path(g, poly(circ(4.4, 24).map((q) => P(4, 66 + q.u * 1.3, 50 + q.v))), "nf sil");
  // the changing curtain on its rail
  rod(g, [[12, 8, 68], [56, 8, 68]], 0.9); for (const x of [12, 56]) rod(g, [[x, 1, 68], [x, 8, 68]], 0.9);
  const wave = (z) => Array.from({ length: 73 }, (_, i) => P(14 + (i / 72) * 36, 8 + 2 * Math.sin((i / 72) * Math.PI * 14), z));
  path(g, poly([...wave(66), ...wave(6).reverse()]), "sil");
  for (let k = 0; k < 7; k++) { const x = 14 + ((k * 2 + 0.5) / 14) * 36; line(g, [[x, 10, 8], [x, 10, 65]]); }
  // a sink cabinet on the same wall
  box(g, 74, 0, 112, 16, 0, 28, 1.5); box(g, 73, 0, 113, 17, 28, 31, 1.5);
  line(g, [[93, 16, 3], [93, 16, 26]]); for (const x of [90.5, 95.5]) line(g, [[x, 16, 14], [x, 16, 20]], "nf sil");
  path(g, poly(circ(6, 32).map((q) => P(93 + q.u * 1.5, 9 + q.v * 0.8, 31)))); line(g, [[93, 2, 31], [93, 2, 40], [93, 7, 40], [93, 7, 37]], "nf sil");
  // the couch: plinth, deck, pad, raised head with the paper roll, and the sheet down its middle
  box(g, 30, 36, 50, 84, 0, 4, 2); const post = solid(g), bed = mk("g", {}, g);
  box(bed, 26, 24, 54, 98, 16, 19, 2);
  rod(bed, [[28, 20, 35], [52, 20, 35]], 2.8);
  box(bed, 26, 40, 54, 98, 19, 25.4, 3);
  path(bed, poly(hull([26, 54].flatMap((x) => [[25, 24], [22, 36], [26, 37.8], [47, 25.4], [47, 19]].map(([y, z]) => P(x, y, z))))), "sil");
  for (const x of [33, 47]) line(bed, [[x, 26, 37.8], [x, 47, 25.4], [x, 96, 25.4], [x, 98, 24], [x, 98, 19]]);
  // the stool
  drum(g, 64, 90, 7, 0, 2); drum(g, 64, 90, 1.6, 2, 14); drum(g, 64, 90, 7.5, 14, 18);
  // the scanner: base, body, the column behind, the screen on its neck, the sloped console
  box(g, 74, 34, 102, 58, 2, 6, 3); for (const [x, y] of [[78, 56], [100, 56], [100, 38]]) drum(g, x, y, 2.2, 0, 3);
  box(g, 80, 37, 98, 55, 6, 28, 2); for (const z of [12, 18]) line(g, [[83, 55, z], [95, 55, z]]);
  path(g, poly(hull([76, 102].flatMap((x) => [[36, 28], [36, 35], [62, 30], [62, 27]].map(([y, z]) => P(x, y, z))))), "sil");
  const desk = (x, y) => P(x, y, 35 - ((y - 36) / 26) * 5);
  path(g, poly([[76, 36], [102, 36], [102, 62], [76, 62]].map((q) => desk(...q))));
  for (const y of [52.5, 57]) for (const x of [80, 84.5, 89]) path(g, poly(circ(1.4, 14).map((q) => desk(x + q.u, y + q.v))));
  path(g, poly(circ(3, 24).map((q) => desk(96 + q.u, 55 + q.v))));
  drum(g, PX, PY, 3, 33, ZA);
  box(g, 78, 49.4, 100, 52, 37, 53, 1); path(g, poly(rrect(80, 39, 98, 51, 0.8, 6).map((q) => P(q.u, 52, q.v))));
  const arm = solid(g), knob = drum(g, PX, PY, 4.4, ZA + 5, ZA + 7);
  const cord = path(g, "", "nf sil"), drop = path(g, "", "sil"), probe = path(g, "", "sil");
  for (const el of [arm.sil, knob.sil, drop, probe]) el.classList.add("hi");
  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (a.x === last) return;
    last = a.x;
    const t = last * DEG, x = PX + ARM * Math.cos(t), y = PY + ARM * Math.sin(t), cone = (r, z) => at(circ(r, 32), x, y).map((q) => P(q.u, q.v, z));
    const up = 15 * clamp((last - 92) / 76, 0, 1);
    set(post, (q) => q, 35, 46, 45, 74, 4, 16 + up, 2);
    bed.setAttribute("transform", `translate(0 ${(P(0, 0, up)[1] - P(0, 0, 0)[1]).toFixed(2)})`);
    drop.setAttribute("d", rodD([[x, y, ZA - 1], [x, y, 54]], 1.8));
    probe.setAttribute("d", poly(hull([...cone(2.6, 57), ...cone(6, 46), ...cone(4.4, 43)])));
    cord.setAttribute("d", open(Array.from({ length: 21 }, (_, i) => { const k = i / 20, f = 0.3 + k * 0.66; return P(lerp(PX, x, f), lerp(PY, y, f), ZA - 9 * Math.sin(Math.PI * k)); })));
    set(arm, turn(PX, PY, t), -5, -3, ARM + 3.4, 3, ZA, ZA + 5, 3);
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 40);
      let d = Math.atan2(y - PY, x - PX) / DEG;
      if (d < -60) d += 360;
      if (Math.hypot(x - PX, y - PY) > 5) a.t = clamp(d, MIN, MAX);
    } else a.t = REST;
    read.textContent = p ? Math.round(a.t - MIN) + "°" : "rest";
    B.wake();
  }
  aim(null);
  draw();
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "ultrasoundroom",
  means: "An ultrasound room: the scanner's arm swings to follow the pointer, until its probe hangs over the couch, which lifts to meet it.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[181, 148], [205, 229], [164, 112], null],
  mount,
});
