/**
 * Pricking iron: a comb of six tines under a flat blade, a shank and a round
 * striking cap, held over a piece of leather beside the row it has already
 * pricked. The pointer's height over the iron is how hard it is struck: the
 * lower the pointer, the deeper the tines drive into the leather, and the
 * holes under them show. At rest it hovers just above, bright.
 * The slider is how deep the iron can go.
 *
 * The pattern: one continuous value on a spring (terrain), read from fixed
 * screen bands taken at rest, never from the iron on screen.
 */
const {
  Cam, clamp, fit, facing, prism, proj, rings, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const XS = [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5], TL = 6, REST = -3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 3.2);
  fit(C, [[-40, -16, -4], [40, 16, -4], [40, -16, -4], [-40, 16, -4], [0, 0, -REST + TL + 30]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [lr, li] = rings(-40, -16, 40, 16, 6, 1.8);
  put(solid(g), prism(P, front, lr, li, -4, 0));
  for (let x = -36; x < -18; x += 5) place(flatDot(g, C, 0.7, "dot off"), P(x, -2, 0));
  const holes = XS.map((x) => { const d = flatDot(g, C, 0.7, "dot off"); place(d, P(x, 0, 0)); return d; });
  const tines = XS.map(() => solid(g));
  const blade = solid(g), shank = solid(g), cap = solid(g);
  blade.sil.classList.add("hi");
  const dp = spring(REST);
  let last = NaN;

  function draw(d) {
    const k = Math.round(d * 100) / 100;
    if (k === last) return;
    last = k;
    const tip = -d;
    XS.forEach((x, i) => {
      const z0 = Math.max(0, tip);
      const [r, n] = rings(x - 1, -0.7, x + 1, 0.7, 0.4, 0.2);
      put(tines[i], z0 < tip + TL ? prism(P, front, r, n, z0, tip + TL) : { sil: "", crease: "" });
      holes[i].setAttribute("class", d > 0.3 ? "dot m" : "dot off");
    });
    const [br, bi] = rings(-15, -1.4, 15, 1.4, 1.2, 0.5);
    put(blade, prism(P, front, br, bi, tip + TL, tip + TL + 8));
    const [sr, si] = rings(-3, -2, 3, 2, 1.8, 0.6);
    put(shank, prism(P, front, sr, si, tip + TL + 8, tip + TL + 24));
    const [cr, ci] = rings(-6, -6, 6, 6, 6, 1.4);
    put(cap, prism(P, front, cr, ci, tip + TL + 24, tip + TL + 29));
  }

  const B = register(stage, (dt) => { const m = stepS(dp, dt); draw(dp.x); return m; });
  bag.add(B.unregister);

  // fixed bands from the rest pose: the cap's top down to under the leather
  const cx = P(0, 0, 0)[0], top = P(0, 0, -REST + TL + 29)[1], bot = P(0, 16, -4)[1];
  function setDepth(d) {
    dp.t = d;
    read.textContent = d === REST ? "rest" : `${Math.round(d)} mm`;
    B.wake();
  }
  function move([sx, sy]) {
    if (Math.abs(sx - cx) > 70 || sy < top - 20 || sy > bot + 20) return setDepth(REST);
    setDepth(clamp(((sy - top) / (bot - top)) * max, 0, max));
  }
  setDepth(REST);
  bag.add(pointer(stage, { move, leave: () => setDepth(REST) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "prickingiron",
  means: "A pricking iron over leather: the lower the pointer, the deeper the six tines drive in and the holes show.",
  rules: [1, 3, 5, 8],
  range: [2, 4, 5.5],
  tour: [[200, 120], [200, 200], [200, 250], null],
  mount,
});
