/**
 * Flax hackle: a heavy board set with rows of iron spikes, and a strick of
 * flax lying combed through them. The pointer is where the strick is drawn
 * to: its head follows on a spring, and the spikes it is passing lean with
 * the pull, most at its head, less behind it. At rest the strick lies half
 * drawn through, bright. The slider is how far the spikes lean.
 *
 * The pattern: a continuous pull (terrain's spring, on one position); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, open, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 50, BY = 17, BT = 6, SPK = 22, LEN = 38, S0 = -14, S1 = 48, REST = 4;
const SX = Array.from({ length: 10 }, (_, i) => -36 + i * 8), SY = [-9, 0, 9];
const FY = [-10, -7.5, -5, -2, 1, 4, 6.5, 9.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lean = value;
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [-BX, -BY, SPK + 2], [BX + 8, BY, SPK + 2]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-BX, -BY, BX, BY, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, BT));
  const far = mk("path", { class: "nf sil" }, g);
  const strick = mk("path", { class: "nf hi" }, g);
  const nearEl = mk("path", { class: "nf sil" }, g);
  const sp = spring(REST);
  let last = NaN, over = null;

  function tip(x, s) {
    const d = x - s, f = d > 0 ? Math.exp(-(d * d) / 40) : d > -LEN ? 0.55 + 0.45 * Math.exp(-(d * d) / 120) : 0.08;
    return clamp(3.2 * lean * f, 0, 5);
  }
  function draw() {
    const s = sp.x;
    if (Math.abs(s - last) < 1e-3) return;
    last = s;
    let a = "", b = "";
    for (const y of SY) for (const x of SX) {
      const d = seg(P(x, y, BT), P(x + tip(x, s), y, SPK));
      if (y < 0) a += d; else b += d;
    }
    far.setAttribute("d", a);
    nearEl.setAttribute("d", b);
    strick.setAttribute("d", FY.map((y, j) => {
      const pts = [];
      for (let i = 0; i <= 20; i++) {
        const x = s - LEN - (j % 3) * 2 + (i / 20) * (LEN + 4 + (j % 2) * 3);
        pts.push(P(x, y * (i < 4 ? 0.6 + i * 0.1 : 1), 15 + 0.35 * Math.sin(i * 0.7 + j * 1.3)));
      }
      return open(pts);
    }).join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over === null ? REST : over;
    read.textContent = over === null ? "rest" : Math.round((over - S0) * 0.75) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(y) > BY + 30 || Math.abs(x) > BX + 26 ? null : clamp(x, S0, S1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { lean = v; last = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "hackle",
  means: "Flax hackle: the pointer draws the strick through the spikes, and the spikes lean with the pull.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[171, 186], [230, 215], [292, 247], null],
  mount,
});
