/**
 * Doctor's office: an open-top cutaway of a GP's consulting room. An eye
 * chart of blank tiles shrinking row by row and a window with blinds on the
 * back wall, a desk with a monitor and an office chair, and a long
 * examination couch with a step stool beside it. The nearer the pointer comes
 * to the couch, the higher its backrest tilts. At rest the backrest is half
 * raised, bright. The slider is how far the backrest can rise.
 *
 * The pattern: a continuous reach (spring), picked on the ground plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, put, rings, solid,
  spring, stepS, unproj, disposer, mk, pointer, register,
} = HL;

const W = 130, D = 104, H = 44, REST = 16, HY = 58, BL = 26, CX0 = 10, CX1 = 36, MZ = 20;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-3, -3, -4], [W, D, -4], [W, -3, -4], [-3, D, -4], [0, 0, H], [W, 0, H], [0, D, H]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const face = (pts, cls = "", rr = 1) => mk("path", { d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => rr))), class: cls }, g);
  const line = (pts, cls = "nf lo") => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, g);

  box(-3, -3, W, D, -4, 0, 4, 1.6);
  box(0, 0, W, 4, 0, H, 1.5, 0.8);
  box(0, 4, 4, D, 0, H, 1.5, 0.8);
  // the eye chart: a plate of blank tiles, fewer and larger at the top
  face([[14, 4, 8], [38, 4, 8], [38, 4, 40], [14, 4, 40]]);
  const rows = [[1, 6, 34], [2, 4, 27], [3, 3, 21], [4, 2.4, 16], [5, 1.8, 11.5]];
  for (const [n, s, z] of rows) {
    const span = n * s + (n - 1) * s * 0.5, x0 = 26 - span / 2;
    for (let i = 0; i < n; i++) { const x = x0 + i * s * 1.5; face([[x, 4, z], [x + s, 4, z], [x + s, 4, z + s * 0.9], [x, 4, z + s * 0.9]], "nf lo", 0.3); }
  }
  // the window with blinds
  face([[86, 4, 14], [118, 4, 14], [118, 4, 36], [86, 4, 36]], "nf lo");
  for (let z = 18; z < 36; z += 4) line([[87, 4, z], [117, 4, z]]);
  // a hand basin on the side wall
  box(4, 70, 14, 86, 18, 24, 2.5, 1);
  box(4, 77, 9, 79, 24, 30, 0.8, 0.4);
  // the desk, its monitor and the chair
  box(54, 10, 57, 32, 0, 22, 1, 0.5);
  box(97, 10, 100, 32, 0, 22, 1, 0.5);
  box(52, 8, 102, 34, 22, 24.5, 1.8, 0.9);
  box(74, 15, 78, 18, 24.5, 30, 0.8, 0.4);
  box(66, 14, 86, 16.5, 29, 42, 1.2, 0.6);
  box(68, 34, 86, 37, 0, 1.5, 1.5, 0.6);
  put(solid(g), prism(P, front, disc(77, 42, 1.2), disc(77, 42, 0.6), 1.5, 12));
  box(70, 36, 84, 48, 12, 15, 3, 1.2);
  box(70, 47, 84, 50, 15, 30, 2, 0.8);
  // the couch: pedestal, seat pad, the tilting backrest, the step
  box(14, 62, 32, 90, 0, 3, 2, 1);
  box(18, 66, 28, 86, 3, 16, 2, 1);
  box(CX0, HY, CX1, 100, 16, MZ, 2.5, 1.2);
  const back = mk("path", { class: "sil" }, g), crease = mk("path", { class: "nf lo" }, g);
  box(40, 74, 52, 86, 0, 6, 2, 1);

  const ang = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    const pts = [];
    for (const x of [CX0, CX1]) for (const t of [0, 1]) for (const up of [-4, 0]) pts.push(P(x, HY - BL * t * c + (up ? 4 * s : 0), MZ + BL * t * s + up * c));
    back.setAttribute("d", poly(hull(pts)));
    crease.setAttribute("d", open([P(CX0 + 1, HY - BL * c, MZ + BL * s), P(CX0 + 1, HY, MZ), P(CX1 - 1, HY, MZ)]));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -3 || y < -3 || x > W || y > D) return leave();
    const d = Math.hypot(x - 23, y - 80);
    const a = Math.round(clamp(8 + (max - 8) * (1 - d / 150), 8, max));
    ang.t = a;
    back.classList.add("hi");
    read.textContent = a + "°";
    B.wake();
  }
  function leave() { ang.t = REST; back.classList.add("hi"); read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "doctoroffice",
  means: "A GP's room with an eye chart, desk and couch: the nearer the pointer comes to the couch, the higher its backrest tilts.",
  rules: [1, 3, 5, 8],
  range: [40, 70, 80],
  tour: [[290, 210], [200, 240], [115, 159], null],
  mount,
});
