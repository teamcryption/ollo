/**
 * Snow chains: a car tyre standing on its tread, the near sidewall showing
 * its rim and hub, and a chain net (two side chains and a zigzag of cross
 * links) laid over the tread. The pointer, read as an angle round the hub,
 * says how far the net is wrapped: it follows on a spring, over the front and
 * up across the top. At rest the net covers a little over half, bright.
 * The slider is how quickly the net follows.
 *
 * The pattern: a continuous angle (spotlights' spring); the hit is the
 * pointer's angle round the hub's screen point, which never moves.
 */
const { Cam, clamp, fit, hull, open, poly, proj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const R = 40, RIM = 25, W = 14, Z = R, A0 = -0.8, A1 = 2.2, REST = 0.55, N = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  const box = [];
  for (const x of [-R, R]) for (const y of [-W, W]) for (const z of [0, 2 * R]) box.push([x, y, z]);
  fit(C, box, 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  const ring = (r, y, n = 56) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(r * Math.cos(t), y, Z + r * Math.sin(t)); });

  // the tyre: one rounded drum, its near sidewall a crease, the rim and hub on it
  put(solid(g), { sil: poly(hull(ring(R, -W).concat(ring(R, W)))), crease: poly(ring(R - 1.6, W)) });
  mk("path", { class: "nf lo", d: poly(ring(RIM, W + 0.2)) + poly(ring(RIM - 3, W + 0.2)) + poly(ring(6, W + 0.4, 24)) }, g);
  const nuts = [];
  for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2 + 0.3; nuts.push(poly(Array.from({ length: 10 }, (_, j) => { const s = (j / 10) * Math.PI * 2; return P(11 * Math.cos(t) + 1.4 * Math.cos(s), W + 0.4, Z + 11 * Math.sin(t) + 1.4 * Math.sin(s)); }))); }
  mk("path", { class: "nf lo", d: nuts.join("") }, g);
  const net = mk("path", { class: "nf hi" }, g);

  const on = (t, y) => P((R + 0.6) * Math.cos(t), y, Z + (R + 0.6) * Math.sin(t));
  const YS = W - 2;
  let last = NaN;
  function draw(c) {
    const k = Math.round(c * 400) / 400;
    if (k === last) return;
    last = k;
    const end = A0 + k * (A1 - A0);
    if (k <= 0.005) { net.setAttribute("d", ""); return; }
    const side = (y) => { const pts = []; for (let t = A0; t < end; t += 0.04) pts.push(on(t, y)); pts.push(on(end, y)); return open(pts); };
    const dt = (A1 - A0) / N / 2, zig = [];
    for (let j = 0; A0 + j * dt <= end; j++) zig.push(on(A0 + j * dt, j % 2 ? YS : -YS));
    const j = Math.floor((end - A0) / dt), f = (end - A0) / dt - j;
    if (f > 0.02) zig.push(on(end, lerpY(j % 2 ? YS : -YS, (j + 1) % 2 ? YS : -YS, f)));
    net.setAttribute("d", side(YS) + side(-YS) + open(zig));
  }
  const lerpY = (a, b, t) => a + (b - a) * t;

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's screen angle round the hub, matched to the nearest tread angle
  const hub = P(0, 0, Z), samples = [];
  for (let i = 0; i <= 60; i++) { const t = A0 + (i / 60) * (A1 - A0), q = P(R * Math.cos(t), 0, Z + R * Math.sin(t)); samples.push([i / 60, Math.atan2(q[1] - hub[1], q[0] - hub[0])]); }
  const reach = Math.hypot(...[0, 1].map((i) => P(R, 0, Z)[i] - hub[i])) * 1.5;
  function hit([sx, sy]) {
    if (Math.hypot(sx - hub[0], sy - hub[1]) > reach) return null;
    const a = Math.atan2(sy - hub[1], sx - hub[0]);
    let best = null, bd = Infinity;
    for (const [c, b] of samples) { const d = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); if (d < bd) { bd = d; best = c; } }
    return bd > 0.9 ? (Math.cos(a) < 0 ? 1 : 0) : best;
  }
  function aim(c) {
    sp.t = c ?? REST;
    read.textContent = c == null ? "rest" : Math.round(clamp(c, 0, 1) * 100) + "%";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(hit(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "snowchains",
  means: "A tyre with a snow chain net on its tread: the pointer's angle round the hub says how far the net wraps.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[260, 216], [222, 105], [136, 134], null],
  mount,
});
