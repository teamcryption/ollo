/**
 * Hope apparatus: a tall glass jar on a foot, a trough of freezing mixture
 * collared round its middle, and two thermometers pushed through its side,
 * one above the collar and one below. The pointer is a height in the water:
 * the thermometer nearer it rises, the far one falls, and the read-out gives
 * the temperature there (4 °C at the foot, 0 °C at the top). At rest the lower
 * column stands high, bright. The slider is how quickly the columns follow.
 *
 * The pattern: a continuous level (terrain's spring, on a length per column);
 * the hit is on the thermometers' vertical plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RJ = 14, RC = 24, ZJ0 = 6, ZC0 = 40, ZC1 = 58, ZJ1 = 94, ZT = [24, 80], X0 = 12, X1 = 60;
const REST = [34, 12], FAV = 0, MAXC = X1 - X0 - 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-28, -28, 0], [28, 28, 0], [28, -28, 0], [-28, 28, 0], [0, 0, ZJ1], [X1 + 2, 0, ZT[0] - 3], [X1 + 2, 0, ZT[1] + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-28, -28, 28, 28, 7, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, ZJ0));
  put(solid(g), prism(P, front, circ(RJ, 48), null, ZJ0, ZC0 + 1));

  const therm = (k) => {
    const z = ZT[k], el = solid(g), [r, i] = rings(X0, -2, X1, 2, 1.8, 0.7);
    put(el, prism(P, front, r, i, z - 2, z + 2));
    let ticks = "";
    for (let t = 0; t < 7; t++) { const x = X0 + 6 + t * 6.5; ticks += seg(P(x, 2, z + 2), P(x, 2, z + 0.4)); }
    mk("path", { class: "nf lo", d: ticks }, el.g);
    const col = mk("path", { class: "nf" }, el.g);
    return { k, z, el, col, sp: spring(REST[k], { k: 100 * value, c: 18 * Math.sqrt(value) }), drawn: NaN };
  };
  const th = [therm(0)];
  // the collar, a trough of freezing mixture, then the jar's neck rising out of it
  const [cr, ci] = [circ(RC, 64), circ(RC - 1.8, 64)];
  put(solid(g), prism(P, front, cr, ci, ZC0, ZC1));
  put(solid(g), prism(P, front, circ(RJ, 48), circ(RJ - 1.4, 48), ZC1, ZJ1));
  th.push(therm(1));

  function draw(t) {
    const len = t.sp.x;
    if (Math.abs(len - t.drawn) < 0.01) return;
    t.drawn = len;
    t.col.setAttribute("d", seg(P(X0 + 1, 0, t.z + 2), P(X0 + 1 + len, 0, t.z + 2)));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const t of th) { if (stepS(t.sp, dt)) m = true; draw(t); }
    return m;
  });
  bag.add(B.unregister);

  // the pointer on the vertical plane y = 0, through both thermometers
  const o = P(0, 0, 0), ax = P(1, 0, 0), az = P(0, 0, 1);
  const a1 = ax[0] - o[0], a2 = ax[1] - o[1], b1 = az[0] - o[0], b2 = az[1] - o[1], det = a1 * b2 - a2 * b1;
  const onPlane = (sx, sy) => { const dx = sx - o[0], dy = sy - o[1]; return [(dx * b2 - dy * b1) / det, (a1 * dy - a2 * dx) / det]; };

  let h = null;
  function retarget() {
    let near = FAV;
    th.forEach((t) => {
      const hk = (t.z - ZJ0) / (ZJ1 - ZJ0);
      t.sp.t = h === null ? REST[t.k] : lerp(5, MAXC, clamp(1 - Math.abs(h - hk) * 1.4, 0.1, 1));
    });
    if (h !== null) near = Math.abs(h - (ZT[0] - ZJ0) / (ZJ1 - ZJ0)) < Math.abs(h - (ZT[1] - ZJ0) / (ZJ1 - ZJ0)) ? 0 : 1;
    th.forEach((t) => t.el.sil.classList.toggle("hi", t.k === near));
    read.textContent = h === null ? "rest" : (4 - 4 * h).toFixed(1) + "°C";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, z] = onPlane(p[0], p[1]);
      h = x < -40 || x > X1 + 16 || z < -6 || z > ZJ1 + 14 ? null : clamp((z - ZJ0) / (ZJ1 - ZJ0), 0, 1);
      retarget();
    },
    leave: () => { h = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const t of th) { t.sp.k = 100 * v; t.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "hopesapparatus",
  means: "Hope's apparatus: a jar collared in ice with two thermometers; the one nearer the pointer's height rises, the other falls.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[254, 113], [200, 150], [270, 222], null],
  mount,
});
