/**
 * Plant press: two boards with a stack of drying sheets between them, a bolt
 * at each corner and a wing nut on each bolt. The nearer the pointer, the
 * further the top plate screws down, squeezing the sheets together, on a
 * spring. At rest the press is half closed, the top plate bright.
 * The slider is the reach.
 *
 * The pattern: one continuous value on a spring; the hit is on the ground.
 */
const {
  Cam, circ, fit, facing, prism, proj, rings, unproj, spring, stepS, clamp, lerp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const B = 84, T = 6, NS = 5, GMIN = 4, GMAX = 28, REST = 21, TOPZ = T + GMAX + T + 10;
const BOLTS = [[7, 7], [B - 7, 7], [7, B - 7], [B - 7, B - 7]];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, 0], [B, B, 0], [B, 0, 0], [0, B, 0], [B / 2, B / 2, TOPZ]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, B, B, 5, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, T));
  const lower = BOLTS.map(() => null);
  lower[0] = solid(g);
  const sheets = Array.from({ length: NS }, () => solid(g));
  for (let k = 1; k < 4; k++) lower[k] = solid(g);
  const top = solid(g);
  top.sil.classList.add("hi");
  const nuts = BOLTS.map(() => ({ wing: solid(g), nut: solid(g), shank: solid(g) }));
  const [sr, si] = rings(13, 13, B - 13, B - 13, 2, 1.2);
  const gs = spring(REST);
  let last = NaN;

  function draw() {
    const G = Math.round(gs.x * 20) / 20;
    if (G === last) return;
    last = G;
    const zb = T + G;
    BOLTS.forEach(([x, y], k) => put(lower[k], prism(P, front, disc(x, y, 2.3), disc(x, y, 1.5), T, zb)));
    // the sheets keep a fan at rest and close up as the plate comes down
    sheets.forEach((s, i) => {
      const z = T + ((i + 0.6) / NS) * (G - 1.2) * (1 + 0.04 * (i % 2 ? 1 : -1));
      const d = (i % 2 ? 1.5 : -1.5) * (G / GMAX);
      const [a, b] = [sr.map((q) => ({ ...q, u: q.u + d, v: q.v - d })), si.map((q) => ({ ...q, u: q.u + d, v: q.v - d }))];
      put(s, prism(P, front, a, b, z, z + 1));
    });
    put(top, prism(P, front, br, bi, zb, zb + T));
    BOLTS.forEach(([x, y], k) => {
      const z = zb + T, n = nuts[k];
      const [wr, wi] = rings(x - 10, y - 1, x + 10, y + 1, 1, 0.4);
      put(n.wing, prism(P, front, wr, wi, z + 2, z + 10));
      put(n.nut, prism(P, front, disc(x, y, 4), disc(x, y, 3), z, z + 4));
      put(n.shank, prism(P, front, disc(x, y, 2.3), disc(x, y, 1.5), z + 4, Math.max(z + 5, TOPZ)));
    });
  }

  const L = register(stage, (dt) => { const m = stepS(gs, dt); draw(); return m; });
  bag.add(L.unregister);

  function aim(p) {
    let G = REST, on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], T), d = Math.hypot(x - B / 2, y - B / 2);
      if (d < reach * 1.5) { on = true; G = lerp(GMIN, GMAX, clamp((d - 20) / reach, 0, 1)); }
    }
    gs.t = G;
    read.textContent = on ? `${Math.round(G)} mm` : "rest";
    L.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "plantpress",
  means: "A plant press: the top plate screws down on its four wing-nut bolts, squeezing the sheets, as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [40, 80, 120],
  tour: [[200, 128], [316, 116], [84, 183], null],
  mount,
});
