/**
 * Ambulance interior: an ambulance with its near side and roof cut away, the
 * cab whole in front with its light bar, cabinets along the far wall, an
 * attendant's seat, and the stretcher on the floor. The pointer draws the
 * stretcher out of the back, its legs dropping to the ground as each pair
 * clears the sill. At rest it is part way out, the mattress bright. The
 * slider is how far it comes.
 *
 * The pattern: a continuous place (a spring); the hit is on the stretcher's
 * own fixed plane.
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
const S = 1.78, B0 = -30, B1 = 46, Y = 23, FZ = 13, H = 62, REST = 12, SX = -24, DZ = 26;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-82, 34, -4], [98, 34, -4], [98, -32, -4], [-82, -32, 0], [B0, -Y, H]], 200, 166);
  const { P, box, drum, onX, onY, line, face, bar, pad } = kit(C, S);
  const g = mk("g", {}, svg);
  let far = value;
  box(g, -82, -32, 98, 34, -4, 0, 5);

  // the body behind the cab: far wall, bulkhead, floor
  box(g, B0 - 3, -Y - 3, B1, -Y, FZ - 6, H, 1);
  box(g, B0 - 3, -Y, B0, Y, FZ - 6, H, 1);
  box(g, B0, -Y, B1 + 3, Y, FZ - 6, FZ, 1);
  onX(g, B0, -13, 34, 11, 53, 2);

  // the far wall: overhead lockers, a worktop on its cupboards, the oxygen bottle
  box(g, B0 + 2, -Y, B1 - 4, -Y + 9, 45, 59, 1.2);
  for (const x of [-10, 8, 25]) line(g, [[x, -Y + 9, 46], [x, -Y + 9, 58]]);
  for (const x of [-19, -1, 16.5, 33]) line(g, [[x - 3, -Y + 9, 48], [x + 3, -Y + 9, 48]], "nf");
  box(g, B0 + 2, -Y, 18, -Y + 10, FZ, 31, 1.2);
  for (const x of [-12, 4]) line(g, [[x, -Y + 10, FZ + 1], [x, -Y + 10, 29]]);
  box(g, -20, -Y + 1, -2, -Y + 7, 31, 41, 1.5); onY(g, -Y + 7, -18, 33, -9, 39, 0.8);
  drum(g, 28, -Y + 5, 4, FZ, 35); drum(g, 28, -Y + 5, 1.6, 35, 39);
  // the far back door, swung wide, with its pane and lever
  box(g, B1, -Y - 3, B1 + 26, -Y, FZ - 6, H, 1);
  onY(g, -Y, B1 + 5, 36, B1 + 21, 55, 2); onY(g, -Y, B1 + 18, 25, B1 + 22, 31, 0.8);
  line(g, [[B1 + 2, -Y, 18], [B1 + 24, -Y, 18]]);

  // the stretcher: legs, then the deck with its mattress, raised back, pillow and blanket
  const cart = mk("g", {}, g), LX = [10, 43], SY0 = -9, SY1 = 10;
  const wheels = [0, 1].map(() => mk("path", { class: "sil" }, cart)), legs = [0, 1].map(() => mk("path", { class: "sil" }, cart));
  const deck = mk("g", {}, cart);
  box(deck, SX, SY0, SX + 54, SY1, DZ, DZ + 2.4, 2);
  const mat = box(deck, SX + 1, SY0 + 1, SX + 53, SY1 - 1, DZ + 2.4, DZ + 7, 3);
  const bed = [mat.sil];
  bed.push(pad(deck, [[SX + 1, SY0 + 4, 46], [SX + 1, SY1 - 4, 46], [SX + 15, SY0 + 4, 34], [SX + 15, SY1 - 4, 34]], 2.8));
  pad(deck, [[SX + 4, SY0 + 6, 47], [SX + 4, SY1 - 6, 47], [SX + 8, SY0 + 6, 43.5], [SX + 8, SY1 - 6, 43.5]], 1.8, "");
  pad(deck, [[SX + 24, SY0 + 2.5, 34], [SX + 24, SY1 - 2.5, 34], [SX + 50, SY0 + 2.5, 34], [SX + 50, SY1 - 2.5, 34]], 2);
  for (const x of [31, 43]) line(deck, [[SX + x, SY0 + 1, 35.6], [SX + x, SY1 - 1.5, 35.6], [SX + x, SY1 - 0.3, 30]], "nf");
  line(deck, [[SX + 54, SY0 + 2, DZ + 1], [SX + 59, SY0 + 2, DZ + 5], [SX + 59, SY1 - 2, DZ + 5], [SX + 54, SY1 - 2, DZ + 1]], "nf sil");
  for (const q of bed) q.classList.add("hi");

  // the near sill, cut low
  box(g, B0 - 3, Y, B1 + 3, Y + 3, FZ - 6, FZ + 3, 1);
  // the cab, nearer than the bulkhead: bonnet, windscreen and roof, then its near side
  const strip = (a, b) => face(g, [[a[0], -Y, a[1]], [b[0], -Y, b[1]], [b[0], Y + 3, b[1]], [a[0], Y + 3, a[1]]], 1, "sil");
  strip([-78, 25], [-61, 31]); strip([-61, 31], [-48, 52]); strip([-48, 52], [B0 - 3, 54]);
  face(g, [[-59.5, -Y + 4, 33.4], [-49.5, -Y + 4, 49.6], [-49.5, Y - 1, 49.6], [-59.5, Y - 1, 33.4]], 1.5);
  box(g, -44, -17, -37, 18, 53, 58, 2);
  for (const y of [-6, 7]) line(g, [[-37, y, 54], [-37, y, 57]], "nf");
  const F = Y + 3;
  face(g, [[B0 - 3, F, 7], [B0 - 3, F, 54], [-48, F, 52], [-61, F, 31], [-78, F, 25], [-79, F, 7]], 2, "sil");
  face(g, [[-37, F, 32], [-37, F, 49], [-46, F, 48], [-56, F, 32]], 1.5);
  line(g, [[-37, F, 29], [-37, F, 10]]); line(g, [[-57, F, 29], [-57, F, 23]]); line(g, [[-43, F, 26], [-39, F, 26]], "nf");
  face(g, [[-78, F, 15], [-77, F, 21], [-72, F, 21], [-72, F, 15]], 1);
  const disc = (x, y, r) => circ(r, 40).map((q) => P(x + q.u, y, 9.5 + q.v));
  for (const x of [-63, 26]) {
    mk("path", { class: "sil", d: poly(hull(disc(x, F - 1, 9.5).concat(disc(x, F + 3, 9.5)))) }, g);
    mk("path", { d: poly(disc(x, F + 3, 9)) }, g); mk("path", { class: "nf", d: poly(disc(x, F + 3, 4.6)) }, g);
  }

  const x = spring(REST), o = P(0, 0, 0);
  let last = NaN;
  function draw() {
    if (x.x === last) return;
    last = x.x;
    const e = P(last, 0, 0);
    deck.setAttribute("transform", `translate(${(e[0] - o[0]).toFixed(2)} ${(e[1] - o[1]).toFixed(2)})`);
    LX.forEach((lx, i) => {
      const c = SX + lx + last, z = lerp(FZ, 0, clamp((c - B1 - 4) / 6, 0, 1)) + 2.4;
      let d = "", w = "";
      for (const y of [SY0 + 2, SY1 - 2]) {
        d += bar([[c - 5, y, DZ - 0.5], [c, y, z]], 0.9) + bar([[c + 5, y, DZ - 0.5], [c, y, z]], 0.9);
        w += bar([[c, y, z]], 2.3);
      }
      legs[i].setAttribute("d", d); wheels[i].setAttribute("d", w);
    });
  }
  const B = register(stage, (dt) => { const m = stepS(x, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function aim() {
    x.t = over === null ? REST : over * far;
    read.textContent = over === null ? "rest" : Math.round(x.t * 4) + " cm";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, { move: (p) => { over = clamp((unproj(C, p[0], p[1], DZ)[0] + 10) / 75, 0, 1); aim(); }, leave: () => { over = null; aim(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { far = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "ambulanceinterior",
  means: "An ambulance cut open along its side: the pointer rolls the stretcher out of the back and its legs drop to the ground.",
  rules: [1, 3, 5, 8],
  range: [35, 58, 61],
  tour: [[190, 170], [240, 200], [280, 225], null],
  mount,
});
