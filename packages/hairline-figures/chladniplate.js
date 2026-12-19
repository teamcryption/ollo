/**
 * Chladni plate: a square brass plate bolted on a stem over a round foot,
 * sand scattered on its top, and a bow drawn down across its near edge. The
 * pointer is where the bow strokes: it slides along the edge on a spring, and
 * each stretch of the edge sounds a different note, so the sand runs, from
 * the bow outward, into that note's lines: a cross, diagonals, a grid, a ring.
 * At rest the sand lies in the cross. The slider is how tight the lines draw.
 *
 * The pattern: a continuous bow (spring) and a discrete note (tweens with a
 * stagger by distance from the bow); the hit is on the plate's fixed plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid, tween, tset, tval, tdone,
} = HL;

const L = 38, ZP = 42, N = 84, HZ = [262, 523, 784, 1047], REST_Y = -0.5;
const near = (p, m) => {
  const [x, y] = p, c = [];
  if (m === 0) c.push([0, y], [x, 0]);
  if (m === 1 || m === 3) { const a = (x + y) / 2, b = (x - y) / 2; c.push([a, a], [b, -b]); }
  if (m === 2) c.push([0.5 * Math.sign(x || 1), y], [x, 0.5 * Math.sign(y || 1)]);
  if (m === 3) { const r = Math.hypot(x, y) || 1; c.push([0.62 * x / r, 0.62 * y / r]); }
  let best = c[0], bd = Infinity;
  for (const q of c) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; best = q; } }
  return best;
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let tight = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-L, -L, ZP], [L, L, ZP], [L, -L, ZP], [-L, L, ZP], [0, 0, 0], [L + 20, L, ZP - 26], [L + 20, -L, ZP - 26], [L - 10, -L, ZP + 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const tube = (a, b, r) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((v) => v / n);
    let u = [e[1], -e[0], 0]; const un = Math.hypot(...u) || 1; u = u.map((v) => v / un);
    const v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]], pts = [];
    for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; for (const p of [a, b]) pts.push(P(p[0] + c * u[0] + s * v[0], p[1] + c * u[1] + s * v[1], p[2] + c * u[2] + s * v[2])); }
    return poly(hull(pts));
  };
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(16, 48), circ(14.6, 48), 0, 8));
  put(solid(g), prism(P, front, circ(2.6, 20), null, 8, ZP));
  put(solid(g), prism(P, front, ...rings(-L, -L, L, L, 2.5, 1.4), ZP, ZP + 2));
  put(solid(g), prism(P, front, circ(2.4, 20), null, ZP + 2, ZP + 3.5));
  // sand: seeded homes, each grain on its own tween toward the note's lines
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const grains = Array.from({ length: N }, () => {
    const h = [rnd() * 0.9, rnd() * 0.9], el = flatDot(g, C, 0.9, "dot m");
    return { h, el, from: h, to: h, tw: tween(1) };
  });
  const hair = mk("path", { class: "nf lo" }, g), stick = mk("path", { class: "sil hi" }, g), frog = mk("path", { class: "sil" }, g);
  const by = spring(REST_Y * L);
  let mode = -1, lastY = NaN;
  const D = [0.5, 0.12, -0.86];
  const target = (gr, m) => { const q = near(gr.h, m), k = lerp(0.35, 0.06, tight); return [q[0] + (gr.h[0] - q[0]) * k, q[1] + (gr.h[1] - q[1]) * k]; };
  const pos = (gr, now) => { const t = tval(gr.tw, now); return [lerp(gr.from[0], gr.to[0], t), lerp(gr.from[1], gr.to[1], t)]; };
  const plant = (gr, now) => { const p = pos(gr, now); place(gr.el, P(p[0] * L, p[1] * L, ZP + 2)); };

  function setMode(m, now) {
    if (m === mode) return;
    mode = m;
    for (const gr of grains) {
      gr.from = pos(gr, now); gr.to = target(gr, m); gr.tw = tween(0);
      tset(gr.tw, 1, now, Math.hypot(gr.h[0] * L - L, gr.h[1] * L - by.t) * 3.2);
    }
  }
  function drawBow() {
    const y = Math.round(by.x * 100) / 100;
    if (y === lastY) return;
    lastY = y;
    const E = [L + 0.6, y, ZP + 1], A = E.map((c, i) => c + D[i] * 30), Bp = E.map((c, i) => c - D[i] * 18);
    hair.setAttribute("d", seg(P(...A), P(...Bp)));
    const off = [2.6, 0.6, 0.6];
    stick.setAttribute("d", tube(A.map((c, i) => c + off[i]), Bp.map((c, i) => c + off[i]), 1.1));
    frog.setAttribute("d", tube(A.map((c, i) => c + off[i] * 1.6), A.map((c, i) => c + off[i] * 1.6 - D[i] * 7), 2.4));
  }
  const B = register(stage, (dt, now) => {
    const m = stepS(by, dt); drawBow();
    let busy = false;
    for (const gr of grains) if (!tdone(gr.tw, now) || gr.drawn !== mode) { plant(gr, now); gr.drawn = tdone(gr.tw, now) ? mode : -1; busy = true; }
    return m || busy;
  });
  bag.add(B.unregister);

  function aim(pt) {
    let on = false, u = REST_Y;
    if (pt) { const [x, y] = unproj(C, pt[0], pt[1], ZP + 2); on = Math.abs(x) < L + 24 && Math.abs(y) < L + 24; if (on) u = clamp(y / L, -0.9, 0.9); }
    by.t = u * L;
    const m = on ? clamp(Math.floor(((u + 0.9) / 1.8) * 4), 0, 3) : 0;
    setMode(m, performance.now());
    read.textContent = on ? HZ[m] + " Hz" : "rest";
    B.wake();
  }
  aim(null);
  for (const gr of grains) { gr.tw = tween(1); gr.from = gr.to; plant(gr, 0); gr.drawn = mode; }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { tight = v; const m = mode; mode = -1; setMode(m, performance.now()); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "chladniplate",
  means: "A Chladni plate: the bow strokes the edge where the pointer is, and the sand runs into that note's lines.",
  rules: [1, 2, 4, 5, 8],
  range: [0, 1, 1],
  tour: [[184, 190], [240, 160], [301, 131], null],
  mount,
});
