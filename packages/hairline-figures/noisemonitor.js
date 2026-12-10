/**
 * Noise monitor: a weatherproof cabinet with a segmented bar meter on its
 * side, a thin mast rising from its top to a round windscreen over the
 * microphone. The nearer the pointer comes to the microphone, the higher
 * the bar meter rises, segment by segment. At rest two segments are lit,
 * bright. The slider is how far the microphone hears.
 *
 * The pattern: a gauge answering the pointer's distance from one fixed part.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 40, Y1 = 26, ZT = 50, MZ = 96, MR = 8, N = 9, REST = 0.2;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-2, -2, 0], [X1 + 2, Y1 + 2, 0], [X1 + 2, -2, 0], [-2, Y1 + 2, 0], [20 - MR, 13 - MR, MZ + MR], [20 + MR, 13 + MR, MZ + MR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(g); const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  block(-2, -2, X1 + 2, Y1 + 2, 3, 1.2, 0, 4);
  const cab = block(0, 0, X1, Y1, 4, 1.5, 4, ZT);
  // the bar meter: segments on the side facing right
  const segs = [];
  for (let i = 0; i < N; i++) {
    const z0 = 10 + i * 4.2, pts = [[8, z0], [18, z0], [18, z0 + 2.8], [8, z0 + 2.8]];
    segs.push(mk("path", { class: "nf lo", d: poly(fillet(pts, [0.6, 0.6, 0.6, 0.6], 2).map(([y, z]) => P(X1, y, z))) }, cab.g));
  }
  // the mast and the windscreen
  put(solid(g), prism(P, front, disc(20, 13, 1.6, 16), disc(20, 13, 0.8, 16), ZT, MZ - MR + 1));
  const ball = solid(g), pts = [];
  for (let i = -6; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(...ringAt(P, disc(20, 13, MR * Math.cos(a) + 0.01), MZ + MR * Math.sin(a))); }
  ball.sil.setAttribute("d", poly(hull(pts)));
  ball.cr.setAttribute("d", open(ringAt(P, run(disc(20, 13, MR - 0.6), front), MZ)));

  const lv = spring(REST, { eps: 0.002 });
  let lit = -1;
  function draw(v) {
    const n = clamp(Math.round(v * N), 1, N);
    if (n === lit) return;
    lit = n;
    segs.forEach((s, i) => { s.classList.toggle("hi", i < n); s.classList.toggle("lo", i >= n); });
  }
  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(lv.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's distance from the microphone, which never moves
  const mic = P(20, 13, MZ);
  let near = -1;
  function aim(t) {
    near = t;
    lv.t = t < 0 ? REST : lerp(0.3, 1, t);
    read.textContent = t < 0 ? "rest" : Math.round(38 + lv.t * 62) + " dB";
    B.wake();
  }
  function move([sx, sy]) {
    const d = Math.hypot(sx - mic[0], sy - mic[1]);
    aim(d > reach ? -1 : clamp(1 - d / reach, 0, 1));
  }
  aim(-1);
  bag.add(pointer(stage, { move, leave: () => aim(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "noisemonitor",
  means: "A noise monitor: its bar meter rises segment by segment as the pointer nears the microphone on its mast.",
  rules: [1, 3, 4, 5],
  range: [90, 150, 220],
  tour: [[200, 59], [232, 140], [262, 230], null],
  mount,
});
