/**
 * Penny press: a souvenir coin press, a cabinet with a big crank wheel on its
 * side, the ends of its two rollers showing on its front, and a tray at its
 * foot where the coin comes out. The pointer turns the crank by how far
 * across the machine it is: the wheel turns, the rollers turn against each
 * other, and the coin on the tray stretches into its long oval, bright. At
 * rest the coin is a third pressed. The slider is the stretch.
 *
 * The pattern: one continuous value; the pick is the pointer's x against the
 * cabinet's resting corners on screen, which never move.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 44, D = 34, H = 70, WR = 15, WC = [W, D / 2, 44], R1 = [14, H - 30], R2 = [14, H - 46], CO = [22, D + 10, 6];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-2, -2, 0], [W + 8, D + 20, 0], [W + 8, -2, 0], [-2, D + 20, 0], [0, 0, H + 4], [W, D, H + 4], [W + 12, D / 2, 44 + WR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const loopOn = (f, n = 28) => { const pts = []; for (let i = 0; i < n; i++) pts.push(f((i / n) * Math.PI * 2).join(",")); return "M" + pts.join("L") + "Z"; };

  // the cabinet, its cap, the rollers' ends on its front, the tray below them
  const cab = block(0, 0, W, D, 4, 1.4, 0, H);
  block(-2, -2, W + 2, D + 2, 4, 1.4, H, H + 4);
  const rollEnd = (c) => mk("path", { d: loopOn((a) => P(c[0] + 8 * Math.cos(a), D, c[1] + 8 * Math.sin(a))) }, cab.g);
  rollEnd(R1); rollEnd(R2);
  const spokes = mk("path", { class: "nf lo" }, cab.g);
  mk("path", { class: "nf lo", d: seg(P(6, D, 16), P(30, D, 16)) }, cab.g);
  block(4, D, 40, D + 20, 3, 1.2, 0, 6);

  // the crank: a wheel on the right side with its handle
  const wheel = mk("path", { d: loopOn((a) => P(W + 3, WC[1] + WR * Math.cos(a), WC[2] + WR * Math.sin(a)), 32) }, g);
  const arm = mk("path", { class: "nf" }, g);
  const coin = mk("path", {}, g);

  const sp = spring(0.33, { eps: 0.002 });
  let over = null, drawn = NaN;
  function draw() {
    if (sp.x === drawn) return;
    drawn = sp.x;
    const f = clamp(sp.x, 0, 1), th = f * Math.PI * 4;
    const sp1 = (c, a) => seg(P(c[0] - 7 * Math.cos(a), D, c[1] - 7 * Math.sin(a)), P(c[0] + 7 * Math.cos(a), D, c[1] + 7 * Math.sin(a)));
    spokes.setAttribute("d", sp1(R1, th) + sp1(R2, -th));
    const hx = WC[1] + (WR - 3) * Math.cos(th), hz = WC[2] + (WR - 3) * Math.sin(th);
    arm.setAttribute("d", seg(P(W + 3, WC[1], WC[2]), P(W + 3, hx, hz)) + seg(P(W + 3, hx, hz), P(W + 12, hx, hz)) + seg(P(W + 3, WC[1] - 2, WC[2]), P(W + 3, WC[1] + 2, WC[2])));
    const a = 5.5 * (1 + f * (max - 1)), b = 5.5 * (1 - f * 0.25);
    coin.setAttribute("d", loopOn((t) => P(CO[0] + a * Math.cos(t), CO[1] + b * Math.sin(t), CO[2]), 32));
  }
  coin.setAttribute("class", "hi");
  wheel.setAttribute("class", "");
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  /** How far across the machine the pointer is, against its resting corners on screen. */
  const xL = P(0, D + 20, 0)[0], xR = P(W + 8, 0, 0)[0], yT = P(0, 0, H + 4)[1] - 10, yB = P(W, D + 20, 0)[1] + 10;
  function retarget() {
    sp.t = over === null ? 0.33 : over;
    read.textContent = over === null ? "rest" : (19 * (1 + over * (max - 1))).toFixed(0) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { over = sx > xL - 10 && sx < xR + 10 && sy > yT && sy < yB ? clamp((sx - xL) / (xR - xL), 0, 1) : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; drawn = NaN; draw(); if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "pennypress",
  means: "A souvenir penny press: the pointer turns the crank, the rollers turn, and the coin on the tray stretches long.",
  rules: [1, 3, 5, 8],
  range: [1.3, 1.7, 2],
  tour: [[140, 230], [210, 225], [285, 220], null],
  mount,
});
