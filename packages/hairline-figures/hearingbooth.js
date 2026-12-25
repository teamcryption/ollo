/**
 * Hearing test booth: a soundproof cabin on feet with a thick foam-lined
 * door, a double window, and a vent box on its roof; the tester's desk, with
 * an audiometer, and a stool stand outside the window. The pointer swings the
 * door: further out opens it wider on the patient's chair, and the stool rolls
 * over. At rest it stands ajar, the door bright. The slider is how wide it may go.
 *
 * The pattern: a continuous angle (a spring); the hit is on the floor's own
 * fixed plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The kit: boxes, drums, flat panels and padded bars, all rounded, all opaque. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const boxd = (s, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const box = (to, ...q) => boxd(solid(to), ...q);
  const drum = (to, x, y, R, z0, z1) => {
    const s = solid(to);
    put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1));
    return s;
  };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const path = (pts) => open(pts.map((q) => P(...q)));
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: path(pts) }, to);
  const face = (to, pts, r = 1, cls = "") => mk("path", { class: cls, d: poly(fillet(pts.map((q) => P(...q)), pts.map(() => r * S), 4)) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 18).map((q) => [a + q.u, b + q.v]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const pad = (to, pts, r, cls = "sil") => mk("path", { class: cls, d: bar(pts, r) }, to);
  return { P, front, at, boxd, box, drum, onX, onY, path, line, face, bar, pad };
}
const S = 1.75, X0 = -56, X1 = 8, Y0 = -56, Y1 = 4, FZ = 6, H = 82, A = -46, W = 42, T = 8, REST = 36;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-62, 62, -5], [62, 62, -5], [62, -62, -5], [-62, -62, 0], [X0, Y0, H + 8]], 200, 166);
  const { P, at, box, drum, onX, onY, line, face, bar, pad } = kit(C, S);
  const g = mk("g", {}, svg);
  let wide = value;
  box(g, -62, -62, 62, 62, -5, 0, 4);

  // the cabin: feet, walls, roof with its vent box
  for (const [x, y] of [[X0 + 6, Y1 - 5], [X1 - 5, Y1 - 5], [X1 - 5, Y0 + 6]]) drum(g, x, y, 3.4, 0, FZ);
  box(g, X0, Y0, X1, Y1, FZ, H, 3);
  box(g, X0 + 14, Y0 + 12, X0 + 44, Y0 + 34, H, H + 8, 3);
  for (const y of [18, 23, 28]) line(g, [[X0 + 18, Y0 + y, H + 8], [X0 + 40, Y0 + y, H + 8]]);

  // the window to the tester: thick frame, inner pane, and a glint
  onX(g, X1, Y0 + 9, 34, Y1 - 9, 68, 3, "sil");
  onX(g, X1, Y0 + 13, 38, Y1 - 13, 64, 2);
  line(g, [[X1, -18, 44], [X1, -28, 60]]); line(g, [[X1, -23, 44], [X1, -33, 60]]);

  // the doorway, cut through a thick wall; inside, foam ribs and the patient's chair
  const Z0 = FZ + 3, Z1 = H - 7, B0 = A + W, IN = Y1 - T;
  onY(g, Y1, A, Z0, B0, Z1, 1.5, "sil");
  line(g, [[A, IN, Z1 - 6.5], [A, IN, Z0], [B0 - T, IN, Z0]], "nf");
  for (let x = A + 6; x < B0 - T - 1; x += 6) line(g, [[x, IN, Z0 + 12], [x, IN, Z1 - 8]]);
  const c0 = A + 11, c1 = A + 27;
  for (const x of [c0, c1]) pad(g, [[x, Y1 - 3, Z0 + 14], [x, Y1 - 3, Z0 + 3]], 0.9);
  pad(g, [[c0, IN, Z0 + 18], [c1, IN, Z0 + 18], [c0, IN, Z0 + 36], [c1, IN, Z0 + 36]], 2.4);
  pad(g, [[c0, IN + 2, Z0 + 15], [c1, IN + 2, Z0 + 15], [c0, Y1 - 3, Z0 + 14], [c1, Y1 - 3, Z0 + 14]], 2.2);
  // the headphones on their hook
  const arc = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [A + 19 - 6.5 * Math.cos(a), IN, Z0 + 49 + 7 * Math.sin(a)]; });
  line(g, arc, "nf sil");
  for (const x of [A + 12.5, A + 25.5]) pad(g, [[x, IN, Z0 + 49], [x, IN, Z0 + 45]], 2.3);

  // the tester's desk under the window, its audiometer and microphone, and a stool
  for (const [x, y] of [[45, -52], [21, 6], [45, 6]]) box(g, x - 1.4, y - 1.4, x + 1.4, y + 1.4, 0, 25, 0.6);
  box(g, 18, -56, 48, 10, 25, 29, 2);
  box(g, 24, -42, 42, -10, 29, 37, 3);
  for (const y of [-34, -18]) { mk("path", { d: poly(at(circ(4.6, 30), 35, y).map((q) => P(q.u, q.v, 37))) }, g); line(g, [[35, y, 37], [38.5, y + 1, 37]], "nf"); }
  line(g, [[28, -38, 37], [28, -14, 37]], "nf");
  line(g, [[28, -2, 29], [28, -2, 40], [31, -3, 44]], "nf sil"); pad(g, [[31, -3, 44], [33, -4, 46]], 1.9);
  const stool = mk("g", {}, g), o = P(0, 0, 0);
  drum(stool, 0, 0, 10, 0, 2.5); drum(stool, 0, 0, 1.6, 2.5, 16); drum(stool, 0, 0, 10.5, 16, 20.5);

  // the door, and what it has on the face turned to us
  const door = solid(g), gasket = mk("path", { class: "nf" }, g), ribs = mk("path", { class: "nf lo" }, g), knob = mk("path", { class: "sil" }, g);
  const t = spring(REST);
  let last = NaN;
  function draw() {
    if (t.x === last) return;
    last = t.x;
    const a = rad(t.x), u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]];
    const w = (q) => [A + q.u * u[0] + q.v * n[0], Y1 + 0.5 + q.u * u[1] + q.v * n[1]];
    const on = (r, z) => r.map((q) => P(...w(q), z)), ring = rrect(0, 0, W, T, 1.6, 6);
    door.sil.setAttribute("d", poly(hull(on(ring, Z0).concat(on(ring, Z1)))));
    door.cr.setAttribute("d", poly(on(rrect(1, 1, W - 1, T - 1, 1, 6), Z1)));
    // plain while nearly shut, foam-lined once it has swung past edge-on
    const foam = u[1] > u[0], v = foam ? 0 : T, f = (x, z) => P(...w({ u: x, v }), z);
    gasket.setAttribute("d", poly(rrect(3.5, Z0 + 4, W - 3.5, Z1 - 4, 2, 6).map((q) => f(q.u, q.v))));
    let d = "";
    if (foam) for (let x = 8.5; x < W - 5; x += 5) d += open([f(x, Z0 + 7), f(x, Z1 - 7)]);
    else d = open([f(9, Z0 + 14), f(W - 9, Z0 + 14)]) + open([f(9, Z1 - 14), f(W - 9, Z1 - 14)]);
    ribs.setAttribute("d", d);
    // the stool rolls from the desk toward the door as it opens
    const k = clamp(t.x / 105, 0, 1.1), e = P(lerp(56, 12, k), lerp(20, 48, k), 0);
    stool.setAttribute("transform", `translate(${(e[0] - o[0]).toFixed(2)} ${(e[1] - o[1]).toFixed(2)})`);
    const m = (Z0 + Z1) / 2, [kx, ky] = w({ u: W - 6, v: foam ? -1.5 : T + 1.5 });
    knob.setAttribute("d", bar([[kx, ky, m - 5], [kx, ky, m + 5]], 1.6));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);
  door.sil.classList.add("hi");

  let over = null;
  function aim() {
    t.t = over === null ? REST : over * wide;
    read.textContent = over === null ? "rest" : Math.round(t.t) + "°";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < A && y < Y1 ? 1 : clamp(Math.atan2(y - Y1, x - A) / rad(100), 0, 1);
      aim();
    },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "hearingbooth",
  means: "A hearing test booth: the pointer swings its thick foam-lined door open on the patient's chair, and the stool rolls over.",
  rules: [1, 3, 5, 8],
  range: [70, 105, 118],
  tour: [[200, 205], [150, 230], [105, 215], null],
  mount,
});
