/**
 * Flower fridge: a florist's chiller with a lit header and a glass front of
 * two sliding panes, and buckets of flowers on two shelves behind the glass.
 * The pointer's place along the front slides the right pane across: the
 * further left, the wider the fridge opens, and the warmer it reads. At rest
 * the pane stands a little open, bright. The slider is how far it may slide.
 *
 * The pattern: one part on one spring; the hit is read against the front
 * face at rest, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 84, D = 34, H = 72, M = 5, Z0 = 8, Z1 = H - 9, SH = 36, REST = 0.22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value / 100;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, 0, 0], [W, 0, 0], [0, D, 0], [W, D, 0], [0, 0, H], [W, 0, H], [0, D, H], [W, D, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const F = (x, z, y = D) => P(x, y, z), rect = (x0, z0, x1, z1, r, y) => poly(fillet([F(x0, z0, y), F(x1, z0, y), F(x1, z1, y), F(x0, z1, y)], [r, r, r, r]));
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, W, D, 5, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, H));
  // the lit header, the kick plate and the opening behind the glass
  mk("path", { class: "nf lo", d: seg(F(M, H - 5), F(W - M, H - 5)) + seg(F(M, 5), F(W - M, 5)) + rect(M, Z0, W - M, Z1, 3, D) }, g);
  // two shelves of buckets, a few stems and heads in each
  let shelf = "";
  for (const z of [Z0 + 1, SH]) {
    shelf += seg(F(M + 1, z, D - 6), F(W - M - 1, z, D - 6));
    for (let k = 0; k < 4; k++) {
      const cx = M + 11 + k * 18.5, y = D - 6;
      mk("path", { d: poly(fillet([F(cx - 6, z, y), F(cx + 6, z, y), F(cx + 7.5, z + 11, y), F(cx - 7.5, z + 11, y)], [1.5, 1.5, 1, 1])) }, g);
      for (const [dx, h] of [[-4, 9], [0, 15], [4, 11]]) {
        const hx = cx + dx * 1.2 + (k % 2 ? 1 : -1), hz = z + 11 + h - (z > Z0 + 2 && h > 13 ? 3 : 0);
        mk("path", { class: "nf lo", d: open([F(cx + dx * 0.5, z + 10, y), F(hx, hz, y)]) }, g);
        const head = [];
        for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 2.4 : 3.4; head.push(F(hx + r * Math.cos(a), hz + r * Math.sin(a), y)); }
        mk("path", { d: poly(fillet(head, new Array(10).fill(0.8), 2)) }, g);
      }
    }
  }
  mk("path", { class: "nf lo", d: shelf }, g);
  // the fixed left pane, then the sliding right pane in front of it
  const PW = (W - 2 * M) / 2 + 3;
  mk("path", { class: "nf", d: rect(M, Z0, M + PW, Z1, 2, D + 0.6) + rect(M + 2.5, Z0 + 2.5, M + PW - 2.5, Z1 - 2.5, 1.5, D + 0.6) }, g);
  const pane = mk("path", { class: "nf sil hi" }, g), inner = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw(f) {
    if (f === last) return;
    last = f;
    const x0 = W - M - PW - f * (PW - 6), y = D + 1.6;
    pane.setAttribute("d", rect(x0, Z0, x0 + PW, Z1, 2, y));
    inner.setAttribute("d", rect(x0 + 2.5, Z0 + 2.5, x0 + PW - 2.5, Z1 - 2.5, 1.5, y) + seg(F(x0 + 1.2, Z0 + 18, y), F(x0 + 1.2, Z1 - 18, y)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const L = F(0, 0), R = F(W, 0);
  function aim(p) {
    let f = -1;
    if (p) {
      const u = (p[0] - L[0]) / (R[0] - L[0]), x = clamp(u, 0, 1) * W, top = F(x, H)[1], bot = F(x, 0)[1];
      if (u > -0.1 && u < 1.1 && p[1] > top - 12 && p[1] < bot + 12) f = clamp(1.1 - u * 1.2, 0, 1) * max;
    }
    const act = f >= 0;
    sp.t = act ? f : REST;
    read.textContent = act ? (3 + f * 5).toFixed(1) + "°C" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "flowerfridge",
  means: "A florist's glass-front fridge of flower buckets: the pointer slides its glass pane open, wider the further left it goes.",
  rules: [1, 3, 5, 8],
  range: [40, 80, 100],
  tour: [[230, 200], [170, 170], [124, 147], null],
  mount,
});
