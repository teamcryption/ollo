/**
 * Flotation cell: a square mineral flotation tank on a skid, a bridge across
 * its top carrying the impeller drive, and a side launder on its near face.
 * The pointer's height is the froth: the froth crown rises in the tank and,
 * past the lip, spills over into the launder. At rest a low crown sits just
 * over the rim, bright. The slider is how quickly the froth follows.
 *
 * The pattern: a continuous level (terrain's spring); the hit is the
 * pointer's screen height over a fixed band, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 30, H = 44, LW = 11, LZ = H - 9, F0 = 6, FM = 14, REST = 2.5, BZ = H + 17;
const BUB = [[-12, -8], [6, -14], [-4, 10]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-W - 3, -W - 3, 0], [W + LW, W + 3, 0], [W + LW, -W - 3, 0], [-W - 3, W + 3, 0], [0, 0, BZ + 16], [-W, -W, BZ + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-W - 3, -W - 3, W + 3, W + 3, 3, 1);
  put(solid(g), prism(P, front, br, bi, 0, 3));
  const [tr, ti] = rings(-W, -W, W, W, 4, 1.6);
  put(solid(g), prism(P, front, tr, ti, 3, H));
  mk("path", { class: "nf lo", d: poly(ringAt(P, ti, H)) }, g);
  // far bridge leg, then the froth, its bubbles and the shaft, then the near leg and the bridge
  const leg = (y0, y1) => { const [a, b] = rings(-2.5, y0, 2.5, y1, 1, 0.5); put(solid(g), prism(P, front, a, b, H, BZ)); };
  leg(-W + 0.5, -W + 4);
  const froth = solid(g);
  froth.sil.classList.add("hi");
  const dots = BUB.map(() => flatDot(g, C, 1.1, "dot off"));
  const shaft = mk("path", { class: "nf sil" }, g);
  const [lr, li] = rings(W, -W + 2, W + LW, W - 2, 2.5, 1);
  put(solid(g), prism(P, front, lr, li, LZ - 12, LZ));
  mk("path", { class: "nf lo", d: poly(ringAt(P, li, LZ)) }, g);
  const spill = mk("path", { class: "sil" }, g);
  leg(W - 4, W - 0.5);
  const [bm, bmi] = rings(-3.5, -W - 1, 3.5, W + 1, 1.5, 0.7);
  put(solid(g), prism(P, front, bm, bmi, BZ, BZ + 3));
  const [gr, gi] = rings(-6, -6, 6, 6, 2.5, 1);
  put(solid(g), prism(P, front, gr, gi, BZ + 3, BZ + 8));
  const [mr, mi] = rings(-4, -4.5, 4, 4.5, 3.5, 1);
  put(solid(g), prism(P, front, mr, mi, BZ + 8, BZ + 16));

  const foot = rrect(-W + 2.5, -W + 2.5, W - 2.5, W - 2.5, 3, 5);
  const top = rrect(-W + 4.5, -W + 4.5, W - 4.5, W - 4.5, 2.5, 5), inner = rrect(-W + 5.7, -W + 5.7, W - 5.7, W - 5.7, 1.5, 5);
  const f = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(f.x - drawn) < 1e-3) return;
    drawn = f.x;
    const z = H + f.x;
    froth.sil.setAttribute("d", poly(hull(ringAt(P, foot, H).concat(ringAt(P, top, z)))));
    froth.cr.setAttribute("d", open(ringAt(P, run(inner, front), z)));
    BUB.forEach(([x, y], i) => place(dots[i], P(x, y, z)));
    shaft.setAttribute("d", seg(P(0, 0, z), P(0, 0, BZ)));
    const s = clamp((f.x - F0) / (FM - F0), 0, 1), hw = s * (W - 9);
    if (s < 0.02) { spill.setAttribute("d", ""); return; }
    const pts = [P(W - 4, -hw, z), P(W - 4, hw, z), P(W + LW * 0.55, hw * 1.15, LZ + 0.5), P(W + LW * 0.55, -hw * 1.15, LZ + 0.5)];
    spill.setAttribute("d", poly(fillet(pts, [1.5, 1.5, 1.5, 1.5])));
  }

  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(); return m; });
  bag.add(B.unregister);

  const yTop = P(0, 0, BZ + 6)[1], yBot = P(W, W, 0)[1], xL = P(-W, W + 3, 0)[0] - 8, xR = P(W + LW, -W, 0)[0] + 8;
  let over = false;
  function set(t) {
    over = t !== null;
    f.t = over ? lerp(1.5, FM, t) : REST;
    read.textContent = over ? `froth ${Math.round(f.t * 2)}cm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const inside = p[0] > xL && p[0] < xR && p[1] > yTop - 20 && p[1] < yBot + 10;
      set(inside ? clamp((yBot - p[1]) / (yBot - yTop), 0, 1) : null);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return {
    set: (v) => { f.k = 100 * v; f.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "flotation",
  means: "A flotation cell: the froth rises in the tank with the pointer's height and spills over the lip into the side launder.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[194, 250], [194, 134], [194, 95], null],
  mount,
});
