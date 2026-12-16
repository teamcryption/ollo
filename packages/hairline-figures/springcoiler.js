/**
 * Springcoiler: a spring coiling machine, a head block on a long bed, wire
 * fed over two guide rollers on its top and down its face, and a spring
 * coiling out of the face along a mandrel. The pointer along the mandrel
 * sets how many turns are wound: the coil grows or shrinks to it on a
 * spring. At rest a short spring sits on the mandrel, bright. The slider is
 * how quickly it follows.
 *
 * The pattern: a continuous level (terrain's spring, on one length); the hit
 * reads the pointer against the mandrel's rest span on screen.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 24, R = 9, PITCH = 4.4, NMAX = 14, ML = 66, REST = 5;
const V = [0.61, 0.61, 0.5];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-46, -22, 0], [ML + 6, 22, 0], [ML + 6, -22, 0], [-46, 22, 0], [-40, -18, 52], [ML, 0, ZC + R + 2]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const xring = (x, r) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return P(x, r * Math.cos(a), ZC + r * Math.sin(a)); });

  // the bed, the head block, the wire, then the guide rollers it runs behind
  box(-46, -22, ML + 6, 22, 5, 1.8, 0, 5);
  box(-42, -18, 0, 18, 6, 2, 5, 46);
  mk("path", { class: "nf", d: open([P(-46, -13, 49), P(-30, -13, 49), P(-14, 1, 49), P(-2, 1, 49), P(0.5, 0, 46), P(0.5, 0, ZC + R)]) }, g);
  for (const [x, y] of [[-30, -8], [-14, 6]]) put(solid(g), prism(P, front, disc(x, y, 5), disc(x, y, 3.6), 46, 52));

  // the coil: its back half, the mandrel, its front half
  const back = mk("path", { class: "nf hi" }, g);
  mk("path", { class: "sil", d: poly(hull(xring(0, 3.5).concat(xring(ML, 3.5)))) }, g);
  mk("path", { class: "nf lo", d: poly(xring(ML, 3.5)) }, g);
  const near = mk("path", { class: "nf hi" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(n) {
    const key = Math.round(n * 200);
    if (key === last) return;
    last = key;
    const runs = [[], []];
    let cur = null, side = -1;
    const steps = Math.max(2, Math.ceil(n * 36));
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * n * Math.PI * 2 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      const pt = P(1 + (a - Math.PI / 2) / (2 * Math.PI) * PITCH, R * c, ZC + R * s);
      const vis = V[1] * c + V[2] * s > 0 ? 1 : 0;
      if (vis !== side) { if (cur) cur.push(pt); cur = [pt]; runs[vis].push(cur); side = vis; } else cur.push(pt);
    }
    back.setAttribute("d", runs[0].filter((r) => r.length > 1).map(open).join(""));
    near.setAttribute("d", runs[1].filter((r) => r.length > 1).map(open).join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer along the mandrel's rest span on screen
  const x0 = P(0, 0, ZC)[0], x1 = P(ML, 0, ZC)[0], top = P(-40, -18, 52)[1] - 10, bot = P(ML + 6, 22, 0)[1] + 10;
  function hit([sx, sy]) {
    if (sx < P(-46, 22, 0)[0] - 10 || sx > P(ML + 6, -22, 0)[0] + 10 || sy < top || sy > bot) return null;
    return Math.round(clamp((sx - x0) / (x1 - x0), 0.08, 1) * NMAX);
  }
  function setTurns(n) {
    sp.t = n ?? REST;
    read.textContent = n == null ? "rest" : n + (n === 1 ? " turn" : " turns");
    B.wake();
  }
  setTurns(null);
  bag.add(pointer(stage, { move: (p) => setTurns(hit(p)), leave: () => setTurns(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "springcoiler",
  means: "A spring coiling machine: wire feeds down the head and the coil grows along the mandrel to the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[290, 220], [215, 175], [260, 180], null],
  mount,
});
