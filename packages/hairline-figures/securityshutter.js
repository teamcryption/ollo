/**
 * Security shutter: a two-storey corner shop on a pavement, flat roof with a
 * parapet, two upper windows, a blank sign band, and a roller shutter in its
 * box over the shopfront's window and door. The pointer's place across the
 * figure is how far the shutter has come down, on a spring. At rest it is a
 * a third down over the glass, its bottom rail bright. The slider is its reach.
 *
 * The pattern: one continuous value (terrain's spring) read from the
 * pointer's screen x, which the geometry never moves.
 */
const {
  Cam, clamp, facing, fit, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -30, X1 = 30, Y0 = -20, Y1 = 14, Z0 = 4, ZT = 37, ZH = 72, SX0 = -26, SX1 = 26, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-40, -28, 0], [40, 28, 0], [-40, 28, 0], [40, -28, 0], [X0, Y0, ZH + 2], [X1, Y1, ZH + 2]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const F = (x, z) => P(x, Y1, z), S = (y, z) => P(X1, y, z);
  const rect = (f, a0, b0, a1, b1) => poly([f(a0, b0), f(a1, b0), f(a1, b1), f(a0, b1)]);

  // pavement with its kerb, the building, its parapet
  const [pr, pi] = rings(-40, -28, 40, 28, 6, 1.6);
  const pave = solid(g);
  put(pave, prism(P, front, pr, pi, 0, Z0));
  const [br, bi] = rings(X0, Y0, X1, Y1, 2.2, 1.2);
  const bld = solid(g);
  put(bld, prism(P, front, br, bi, Z0, ZH));
  const [rr, ri] = rings(X0 + 2.4, Y0 + 2.4, X1 - 2.4, Y1 - 2.4, 1.2, 0.6);
  mk("path", { class: "nf lo", d: poly(ri.map((q) => P(q.u, q.v, ZH))) + poly(rr.map((q) => P(q.u, q.v, ZH))) }, bld.g);

  // facade: upper windows with sills, the sign band, and the shopfront behind the shutter
  const fac = [];
  for (const x of [-20, 6]) fac.push(rect(F, x, 50, x + 14, 64), rect(F, x + 0.6, 50.6, x + 13.4, 63.4), seg(F(x + 7, 50.6), F(x + 7, 63.4)));
  fac.push(rect(F, -26, 40, 26, 46));
  // shopfront: a wide window and a door with its handle, on a step
  fac.push(rect(F, SX0 + 1, Z0 + 4, 6, ZT - 2), seg(F(-9, Z0 + 4), F(-9, ZT - 2)), rect(F, 10, Z0, 23, ZT - 2), seg(F(12, 18), F(12, 22)));
  // the side: a window on the upper floor and one below
  fac.push(rect(S, -12, 50, 4, 64), rect(S, -12, 14, 4, 30));
  mk("path", { class: "nf lo", d: fac.join("") }, bld.g);
  const [sr, si] = rings(8, Y1, 25, Y1 + 4, 1, 0.5);
  put(solid(g), prism(P, front, sr, si, Z0, Z0 + 2));

  // the shutter: a slatted curtain from its box, and the box over it
  const sh = mk("g", {}, g), curtain = mk("path", { class: "" }, sh), slats = mk("path", { class: "nf lo" }, sh), rail = mk("path", { class: "sil hi" }, sh);
  const guides = mk("path", { class: "nf lo", d: seg(F(SX0 - 1, Z0), F(SX0 - 1, ZT)) + seg(F(SX1 + 1, Z0), F(SX1 + 1, ZT)) }, g);
  void guides;
  const [hr, hi] = rings(SX0 - 2, Y1, SX1 + 2, Y1 + 4, 1.8, 0.7);
  put(solid(g), prism(P, front, hr, hi, ZT, ZT + 5));

  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const zb = lerp(ZT, Z0 + 2, t * reach), y = Y1 + 0.6;
    const R = (x, z) => P(x, y, z);
    curtain.setAttribute("d", rect(R, SX0, ZT, SX1, zb));
    let d = "";
    for (let z = ZT - 2.6; z > zb + 1.5; z -= 2.6) d += seg(R(SX0, z), R(SX1, z));
    slats.setAttribute("d", d);
    rail.setAttribute("d", rect(R, SX0 - 0.6, zb + 1.4, SX1 + 0.6, zb) + seg(R(-2, zb + 0.7), R(2, zb + 0.7)));
  }

  const sp = spring(REST);
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function move([sx]) {
    const t = clamp((sx - 100) / 80, 0, 1);
    sp.t = t;
    read.textContent = Math.round(t * reach * 240) + "cm";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; last = NaN; draw(sp.x); }, destroy: bag.dispose };
}

hairline({
  name: "securityshutter",
  means: "A corner shop with a roller shutter over its window and door: the shutter comes down further as the pointer moves across.",
  rules: [3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[110, 200], [150, 200], [185, 205], null],
  mount,
});
