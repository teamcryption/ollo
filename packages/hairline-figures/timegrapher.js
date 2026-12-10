/**
 * Timegrapher: a low console with a screen on its top, and beside it a stand
 * holding a watch face up on a cradle. The pointer is where the watch should
 * lean: the cradle tilts the watch toward it on a spring, and the rate trace
 * on the screen shifts its slope with the position. At rest the watch leans a
 * little and the trace runs slightly fast, bright. The slider is the tilt.
 *
 * The pattern: a continuous aim (spotlights), the hit on the ground plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SX = 34, SY = 4, WZ = 46, WR = 15, REST = [0.25, -0.15];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let tilt = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-56, -30, 0], [16, 30, 0], [16, -30, 0], [-56, 30, 0], [SX, SY, WZ + WR], [SX + WR + 4, SY, WZ], [SX, SY + WR + 4, WZ], [SX, SY + 16, 0], [SX + 16, SY, 0]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the console and its screen, a plate set into the top
  const [cr, ci] = rings(-56, -30, 16, 30, 8, 2);
  put(solid(g), prism(P, front, cr, ci, 0, 20));
  const [sr] = rings(-48, -22, 8, 22, 4, 1);
  mk("path", { d: poly(ringAt(P, sr, 20)), class: "nf lo" }, g);
  mk("path", { d: seg(P(-46, 0, 20), P(6, 0, 20)), class: "nf lo dash" }, g);
  const trace = mk("path", { class: "nf hi" }, g);
  // the stand: foot, post, cradle fork
  put(solid(g), prism(P, front, disc(SX, SY, 15, 40), disc(SX, SY, 13, 40), 0, 5));
  put(solid(g), prism(P, front, disc(SX, SY, 3, 20), disc(SX, SY, 2, 20), 5, WZ - 3));
  const body = mk("path", { class: "sil" }, g), dial = mk("path", { class: "nf lo" }, g), crown = mk("path", { class: "sil" }, g);

  const nx = spring(REST[0]), ny = spring(REST[1]);
  let last = "";
  function watch() {
    let n = [nx.x, ny.x, 1];
    const nn = Math.hypot(...n); n = n.map((v) => v / nn);
    let u = [n[2], 0, -n[0]]; const un = Math.hypot(...u); u = u.map((v) => v / un);
    const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    const at = (r, off, a) => [0, 1, 2].map((j) => [SX, SY, WZ][j] + n[j] * off + r * (Math.cos(a) * u[j] + Math.sin(a) * v[j]));
    const ring = (r, off) => Array.from({ length: 40 }, (_, i) => P(...at(r, off, (i / 40) * Math.PI * 2)));
    body.setAttribute("d", poly(hull(ring(WR, -3).concat(ring(WR, 3)))));
    dial.setAttribute("d", poly(ring(WR - 2.5, 3)));
    const cr2 = [];
    for (const r of [WR - 1, WR + 4]) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; cr2.push(P(...[0, 1, 2].map((j) => [SX, SY, WZ][j] + r * u[j] + 2.2 * (Math.cos(a) * n[j] + Math.sin(a) * v[j])))); }
    crown.setAttribute("d", poly(hull(cr2)));
  }
  function draw() {
    const key = nx.x.toFixed(3) + "," + ny.x.toFixed(3);
    if (key === last) return;
    last = key;
    watch();
    const slope = nx.x * 0.5 - ny.x * 0.3, pts = [];
    for (let x = -44; x <= 4; x += 4) pts.push(P(x, clamp(slope * (x + 20), -18, 18), 20));
    trace.setAttribute("d", open(pts));
  }
  const rate = () => Math.round((nx.t * 0.5 - ny.t * 0.3) * 40);

  const B = register(stage, (dt) => { const a = stepS(nx, dt), b = stepS(ny, dt); draw(); return a || b; });
  bag.add(B.unregister);
  function aim(p) {
    if (!p) { nx.t = REST[0]; ny.t = REST[1]; read.textContent = "rest"; B.wake(); return; }
    const [x, y] = unproj(C, p[0], p[1], 0), dx = x - SX, dy = y - SY, d = Math.hypot(dx, dy) || 1;
    const k = clamp(d / 50, 0, 1) * 0.6 * tilt;
    nx.t = (dx / d) * k; ny.t = (dy / d) * k;
    const away = (nx.t + ny.t) / 2 + 0.12;
    if (away < 0) { nx.t -= away; ny.t -= away; }
    const r = rate();
    read.textContent = (r >= 0 ? "+" : "") + r + " s/d";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { tilt = v; }, destroy: bag.dispose };
}

hairline({
  name: "timegrapher",
  means: "A timegrapher: the watch on its stand tilts toward the pointer, and the rate trace on the screen shifts with it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.4],
  tour: [[289, 119], [76, 170], [337, 253], null],
  mount,
});
