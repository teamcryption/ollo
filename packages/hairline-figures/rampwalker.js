/**
 * Ramp walker: a wedge-shaped ramp with treads across its top, and a little
 * penguin walker standing on it, beak downhill. The pointer picks a place
 * along the ramp: the walker waddles there on a spring, rocking side to side
 * and swinging its feet with every step. At rest it stands near the top,
 * caught mid-rock, bright. The slider is how briskly it walks.
 *
 * The pattern: a continuous position (terrain's spring) along one fixed line;
 * the hit projects the pointer onto the ramp's screen centre line, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, proj, rad, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const XA = -62, XB = 62, ZA = 36, W = 14, STEP = 10, X0 = -36, S0 = XA + 8, S1 = XB - 8;
const hz = (x) => ZA * (XB - x) / (XB - XA);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[XA, -W, 0], [XB, W, 0], [XA, W, 0], [XB, -W, 0], [XA, 0, ZA + 28], [S0, 0, hz(S0) + 28]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the ramp: a wedge, its profile rounded, extruded across y; treads on its top
  const prof = fillet([[XA, 0], [XB, 0], [XB, 1.6], [XA, ZA]], [2, 0.8, 0.8, 3], 4);
  const ends = [W, -W].flatMap((y) => prof.map(([x, z]) => P(x, y, z)));
  mk("path", { class: "sil", d: poly(hull(ends)) }, g);
  const top = (x, y) => P(x, y, hz(x) + 0.05);
  let treads = open([top(XA + 3, W - 1.4), top(XB - 3, W - 1.4)]);
  for (let x = XA + 12; x < XB - 6; x += 12) treads += seg(top(x, -W + 2.5), top(x, W - 2.5));
  mk("path", { class: "nf lo", d: treads }, g);

  // the walker: feet, body, head, beak, flippers; rebuilt for each position
  const feet = mk("path", { class: "nf lo" }, g);
  const body = mk("path", { class: "sil hi" }, g);
  const head = mk("path", { class: "sil" }, g);
  const marks = mk("path", { class: "nf lo" }, g);
  const eye = mk("circle", { class: "dot m", r: 1.3 }, g);
  const sp = spring(X0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw(s) {
    const k = Math.round(s * 100) / 100;
    if (k === last) return;
    last = k;
    const ph = ((s - XA) / STEP) * Math.PI * 2, a = rad(11) * Math.sin(ph), z0 = hz(s);
    const W3 = (lx, ly, lz) => P(s + lx, ly * Math.cos(a) - lz * Math.sin(a), z0 + ly * Math.sin(a) + lz * Math.cos(a));
    const ringPts = (r, lz, cx = 0) => circ(r, 20).map((q) => W3(cx + q.u, q.v, lz));
    const bodyPts = [[4.6, 0], [6.6, 5], [7, 10], [5.8, 15], [4, 18]].flatMap(([r, lz]) => ringPts(r, lz));
    body.setAttribute("d", poly(hull(bodyPts)));
    const R = 4.6, hc = 21.5, headPts = [];
    for (let i = -3; i <= 3; i++) { const t = (i / 3) * Math.PI / 2; headPts.push(...ringPts(R * Math.cos(t), hc + R * Math.sin(t), 0.6)); }
    head.setAttribute("d", poly(hull(headPts)) + poly([W3(R - 0.2, -1.4, hc), W3(R + 4, 0, hc - 0.6), W3(R - 0.2, 1.4, hc - 1.2)]));
    const sw = 2.4 * Math.sin(ph);
    const foot = (dx, ly) => poly(circ(2.2, 12).map((q) => W3(dx + 2 + q.u * 1.4, ly + q.v * 0.8, 0.2)));
    feet.setAttribute("d", foot(sw, 3) + foot(-sw, -3));
    marks.setAttribute("d", seg(W3(0.5, 6.6, 13), W3(-1, 8.6, 6)) + seg(W3(0.5, -6.6, 13), W3(-1, -8.6, 6)) + open(ringPts(6.8, 9).filter((_, i) => i < 7 || i > 16)));
    const e = W3(R * 0.55, 2.6, hc + 1.4);
    eye.setAttribute("cx", e[0]); eye.setAttribute("cy", e[1]);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer projected onto the ramp's centre line on screen
  const A = P(S0, 0, hz(S0)), Z = P(S1, 0, hz(S1));
  const dx = Z[0] - A[0], dy = Z[1] - A[1], L2 = dx * dx + dy * dy;
  function hit([px, py]) {
    const t = ((px - A[0]) * dx + (py - A[1]) * dy) / L2;
    const qx = A[0] + clamp(t, 0, 1) * dx, qy = A[1] + clamp(t, 0, 1) * dy;
    if (Math.hypot(px - qx, py - qy) > 70) return null;
    return S0 + clamp(t, 0, 1) * (S1 - S0);
  }
  function setTarget(s) {
    sp.t = s ?? X0;
    read.textContent = s == null ? "rest" : Math.round((s - S0) / (STEP / 2)) + " steps";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => setTarget(hit(p)), leave: () => setTarget(null) }));
  bag.add(() => svg.replaceChildren());
  draw(X0);
  setTarget(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "rampwalker",
  means: "A penguin ramp walker: it waddles down the ramp to where the pointer is, rocking with every step.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 140], [217, 205], [270, 245], null],
  mount,
});
