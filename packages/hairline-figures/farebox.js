/**
 * Fare box: a pedestal with a glass chute standing on it and a slotted cap on
 * the chute, and a stack of coins inside the glass. The pointer's place across
 * the box says how many fares are in: coins drop down the chute from the cap
 * one after another and stack, or rise back out. At rest three coins lie in
 * the bottom, the top one bright. The slider is the stagger between coins.
 *
 * The pattern: a count chosen along screen x over a static box; each coin is
 * a discrete drop on the long ease, staggered from the stack's top.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, ZB = 34, ZT = 82, RC = 7.6, TH = 2.6, REST = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.1);
  const ext = [[-17, -17, 0], [17, 17, 0], [17, -17, 0], [-17, 17, 0], [-11.5, -11.5, ZT + 5], [11.5, 11.5, ZT + 5]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const sb = ext.map((p) => P(...p)), bx = sb.map((p) => p[0]), by = sb.map((p) => p[1]);
  const X0 = Math.min(...bx) - 12, X1 = Math.max(...bx) + 12, Y0 = Math.min(...by) - 12, Y1 = Math.max(...by) + 12;

  // the pedestal, with a drawer line on its front
  const [pr, pi] = rings(-17, -17, 17, 17, 6, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, ZB));
  mk("path", { class: "nf lo", d: seg(P(-11, 17, 12), P(11, 17, 12)) + seg(P(17, -11, 12), P(17, 11, 12)) }, g);
  // the glass chute: open, so the coins show; its back edge sits behind them
  const [gr, gi] = rings(-10, -10, 10, 10, 8, 1.2);
  const glass = prism(P, front, gr, gi, ZB, ZT);
  mk("path", { class: "nf lo", d: glass.crease }, g);
  const coinG = mk("g", {}, g);
  mk("path", { class: "nf sil", d: glass.sil }, g);
  // the cap with its coin slot
  const [cr, ci] = rings(-11.5, -11.5, 11.5, 11.5, 9, 1.2);
  const cap = solid(g);
  put(cap, prism(P, front, cr, ci, ZT, ZT + 5));
  mk("path", { class: "nf lo", d: seg(P(-6, 2.5, ZT + 5), P(6, -2.5, ZT + 5)) }, cap.g);

  const [kr, ki] = rings(-RC, -RC, RC, RC, RC, 0.9);
  const coins = [];
  for (let i = 0; i < N; i++) {
    const s = solid(coinG);
    coins.push({ s, z: tween(i < REST ? ZB + i * TH : ZT), last: NaN });
  }
  function draw(c, z) {
    if (z === c.last) return;
    c.last = z;
    const hide = z > ZT - TH - 0.5;
    c.s.g.setAttribute("display", hide ? "none" : "inline");
    if (!hide) put(c.s, prism(P, front, kr, ki, z, z + TH));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    coins.forEach((c) => { draw(c, tval(c.z, now)); if (!tdone(c.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  let n = -1, over = null;
  function setCount(m, on) {
    if (m === n && on === over) return;
    const now = performance.now(), from = n < 0 ? m : n;
    n = m; over = on;
    coins.forEach((c, i) => {
      const z = i < m ? ZB + i * TH : ZT;
      tset(c.z, z, now, Math.abs(i - (m > from ? from : m)) * stag);
      c.s.sil.classList.toggle("hi", i === m - 1);
    });
    read.textContent = on ? "× " + m : "rest";
    B.wake();
  }
  function hit(p) {
    if (!p || p[0] < X0 || p[0] > X1 || p[1] < Y0 || p[1] > Y1) return setCount(REST, false);
    setCount(clamp(Math.round(((p[0] - X0) / (X1 - X0)) * N), 1, N), true);
  }
  setCount(REST, false);
  bag.add(pointer(stage, { move: hit, leave: () => hit(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "farebox",
  means: "A fare box: coins drop down its glass chute one after another and stack, as many as the pointer's place says.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[125, 223], [275, 223], [200, 191], null],
  mount,
});
