/**
 * Cornhole: one sloped board with a round hole near its high end, and a bean
 * bag on it. The pointer picks a spot on the board: the bag arcs there along
 * a dashed throw and slides; near the hole it drops onto it. At rest the bag
 * sits mid-board, bright. The slider is the height of the throw.
 *
 * The pattern: one part following the pointer over a fixed surface (terrain).
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, proj, rrect, run, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const L = 96, W = 48, ZH = 18, ZL = 5, HX = 22, HY = 24, HR = 7, BS = 6, TX = L + 34;
const REST = [64, 30];
const zt = (x) => ZH + (ZL - ZH) * (x / L);
const on = (ring, dx, dy, dz) => ring.map((q) => [q.u + dx, q.v + dy, zt(q.u + dx) + dz]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let arc = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, 0, 0], [L, W, 0], [L, 0, 0], [0, W, 0], [0, 0, ZH + 4], [TX, HY, 0], [L * 0.6, HY, ZH + 40]], 200, 168);
  const P = proj(C), front = facing(C);
  const pr = (pts) => pts.map((p) => P(p[0], p[1], p[2]));
  const g = mk("g", {}, svg);

  // the board: a wedge whose top slopes from the far end down toward the thrower
  const ring = rrect(0, 0, L, W, 3, 4), inner = rrect(1.6, 1.6, L - 1.6, W - 1.6, 2, 4);
  mk("path", { class: "sil", d: poly(hull(pr(on(ring, 0, 0, 0)).concat(ring.map((q) => P(q.u, q.v, 0))))) }, g);
  mk("path", { class: "nf lo", d: open(pr(on(run(inner, front), 0, 0, 0))) }, g);
  mk("path", { class: "nf", d: poly(pr(on(circ(HR, 32), HX, HY, 0))) }, g);
  mk("path", { class: "nf lo", d: open(pr(on(circ(HR - 1.4, 32).filter((q) => q.u + q.v < 0), HX, HY, -2.2))) }, g);

  const throwP = mk("path", { class: "nf dash" }, g);
  const bagS = mk("path", { class: "sil hi" }, g), bagC = mk("path", { class: "nf lo" }, g);
  const sq = rrect(-BS, -BS, BS, BS, 3.5, 4), sqi = rrect(-BS + 1.2, -BS + 1.2, BS - 1.2, BS - 1.2, 2.5, 4);
  const bx = spring(REST[0]), by = spring(REST[1]);
  let last = "";

  function draw(force) {
    const x = bx.x, y = by.x, key = x.toFixed(2) + "," + y.toFixed(2);
    if (key === last && !force) return;
    last = key;
    bagS.setAttribute("d", poly(hull(pr(on(sq, x, y, 0)).concat(pr(on(sq, x, y, 2.8))))));
    bagC.setAttribute("d", open(pr(on(run(sqi, front), x, y, 2.8))));
    const a = [TX, HY, 0], b = [x, y, zt(x) + 2.8], pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      pts.push(P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + 4 * arc * t * (1 - t)));
    }
    throwP.setAttribute("d", open(pts));
  }

  const B = register(stage, (dt) => {
    const m = stepS(bx, dt) | stepS(by, dt);
    draw(false);
    return !!m;
  });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { bx.t = REST[0]; by.t = REST[1]; read.textContent = "rest"; B.wake(); return; }
    const [wx, wy] = unproj(C, p[0], p[1], 10);
    if (wx < -6 || wx > L + 6 || wy < -6 || wy > W + 6) return aim(null);
    let x = clamp(wx, BS + 2, L - BS - 2), y = clamp(wy, BS + 2, W - BS - 2);
    const inHole = Math.hypot(x - HX, y - HY) < HR + 4;
    if (inHole) { x = HX; y = HY; }
    bx.t = x; by.t = y;
    read.textContent = inHole ? "3 pts" : "1 pt";
    B.wake();
  }
  draw(true);
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { arc = v; draw(true); }, destroy: bag.dispose };
}

hairline({
  name: "cornhole",
  means: "A cornhole board: a bean bag arcs to the spot under the pointer and drops onto the hole when you aim near it.",
  rules: [1, 3, 5, 8],
  range: [10, 26, 40],
  tour: [[230, 200], [202, 183], [165, 125], null],
  mount,
});
