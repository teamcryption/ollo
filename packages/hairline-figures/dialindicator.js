/**
 * Dial indicator: a round gauge held on a post over a surface plate, its
 * plunger resting on a gauge block. The pointer's place across the plate sets
 * how high the block stands: the plunger presses in and the bright needle
 * sweeps round the dial. At rest the block is part raised, the needle a third
 * of the way round. The slider is how quickly the gauge follows.
 *
 * The pattern: a continuous input on a spring; the hit is a fixed screen band.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DX = 10, RD = 22, ZD = 54, REST = 0.35;
const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-44, -30, -5], [40, 30, -5], [40, -30, -5], [-44, 30, -5], [-32, 0, 74], [DX + RD, 0, ZD + 12], [DX - RD, 0, ZD + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const col = (s, cx, cy, r, b, z0, z1, n = 24) => put(s, prism(P, front, at(circ(r, n), cx, cy), at(circ(r - b, n), cx, cy), z0, z1));
  { const [r, i] = rings(-44, -30, 40, 30, 4, 1.5); put(solid(g), prism(P, front, r, i, -5, 0)); }
  col(solid(g), -32, 0, 4, 1, 0, 74);
  { const [r, i] = rings(-34, -3, -10, 3, 1.5, 0.7); put(solid(g), prism(P, front, r, i, 60, 66)); }
  const block = solid(g), plunger = solid(g);
  col(solid(g), DX, 0, 4.5, 1, 44, ZD);
  col(solid(g), DX, 0, RD, 1.6, ZD, ZD + 12, 64);
  const ZF = ZD + 12.1;
  let td = "";
  for (let k = 0; k < 20; k++) {
    const a = (k / 20) * Math.PI * 2, L = k % 5 === 0 ? 4 : 2, c = Math.cos(a), s = Math.sin(a);
    td += seg(P(DX + (17 - L) * c, (17 - L) * s, ZF), P(DX + 17 * c, 17 * s, ZF));
  }
  mk("path", { class: "nf lo", d: td }, g);
  const needle = mk("path", { class: "nf hi" }, g);
  mk("path", { class: "nf lo", d: poly(circ(1.6, 12).map((q) => P(DX + q.u, q.v, ZF))) }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  function draw(t) {
    const key = t.toFixed(3);
    if (key === last) return;
    last = key;
    const h = 12 + t * 16;
    { const [r, i] = rings(DX - 12, -12, DX + 12, 12, 2, 1); put(block, prism(P, front, r, i, 0, h)); }
    col(plunger, DX, 0, 1.8, 0.6, h, 44, 16);
    const a = -2.4 + t * 5.2;
    needle.setAttribute("d", seg(P(DX - 3 * Math.cos(a), -3 * Math.sin(a), ZF), P(DX + 15 * Math.cos(a), 15 * Math.sin(a), ZF)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // a fixed band across the plate, by screen x: it never moves under the pointer
  const xa = P(-44, 30, 0)[0], xb = P(40, -30, 0)[0];
  function set(t) {
    sp.t = t ?? REST;
    read.textContent = t == null ? "rest" : `${t.toFixed(2)} mm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(sx < xa - 10 || sx > xb + 10 || sy < 20 || sy > 300 ? null : clamp((sx - xa) / (xb - xa), 0, 1)),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw(REST);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "dialindicator",
  means: "A dial indicator over a plate: moving across raises the gauge block, the plunger presses in and the needle sweeps round.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[217, 150], [109, 203], [291, 221], null],
  mount,
});
