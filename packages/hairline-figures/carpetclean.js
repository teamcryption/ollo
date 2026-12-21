/**
 * Carpet clean: an upright carpet cleaner on a fringed rug. Behind it the
 * pile lies in clean combed lines; ahead of it the rug is still speckled
 * with dirt. The pointer is where the cleaner should be: it rolls there on a
 * spring and the clean part follows it. At rest it stands mid-rug, its head
 * bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous position (terrain's spring); the hit is on the
 * floor plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, ringAt, circ, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 110, Y1 = 46, HY0 = 9, HY1 = 37, REST = 54, MIN = 16, MAX = X1 - 7;
const SPECK = Array.from({ length: 70 }, (_, i) => [5 + ((i * 37) % 100), 4 + ((i * 23) % 38)]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-5, 0, 0], [X1 + 5, Y1, 0], [X1 + 5, 0, 0], [-5, Y1, 0], [MIN - 22, 23, 64], [MAX - 22, 23, 64]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let fringe = "";
  for (let y = 3; y < Y1; y += 4) fringe += seg(P(-4, y, 0.4), P(0, y, 0.4));
  mk("path", { class: "nf lo", d: fringe }, g);
  const [cr, ci] = rings(0, 0, X1, Y1, 3, 1.4);
  put(solid(g), prism(P, front, cr, ci, 0, 2));
  fringe = "";
  for (let y = 3; y < Y1; y += 4) fringe += seg(P(X1, y, 0.4), P(X1 + 4, y, 0.4));
  mk("path", { class: "nf lo", d: fringe }, g);
  const pile = mk("path", { class: "nf lo" }, g), dirt = mk("path", { class: "nf" }, g);
  const farW = mk("path", { class: "nf" }, g), bodyS = solid(g), headS = solid(g), nearW = mk("path", { class: "nf" }, g);
  const handle = mk("path", { class: "nf" }, g), cap = mk("path", { class: "nf lo" }, g);
  headS.sil.classList.add("hi");
  const sx = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  const wheel = (x, y) => poly(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return P(x + 4.5 * Math.cos(a), y, 4.5 + 4.5 * Math.sin(a)); }));

  function draw() {
    const m = Math.round(sx.x * 4) / 4;
    if (m === last) return;
    last = m;
    let d = "";
    for (let y = 4; y < Y1 - 2; y += 3.5) d += seg(P(3, y, 2), P(Math.max(3, m - 4), y, 2));
    pile.setAttribute("d", d);
    d = "";
    for (const [x, y] of SPECK) if (x > m + 6) d += seg(P(x, y, 2), P(x + 1.6, y + 0.6, 2));
    dirt.setAttribute("d", d);
    farW.setAttribute("d", wheel(m - 11, 14));
    nearW.setAttribute("d", wheel(m - 11, 32));
    const [br, bi] = rings(m - 16, 14, m - 3, 32, 5, 1.4);
    put(bodyS, prism(P, front, br, bi, 3, 34));
    const [hr, hi] = rings(m - 4, HY0, m + 5, HY1, 3, 1.2);
    put(headS, prism(P, front, hr, hi, 2, 8));
    cap.setAttribute("d", poly(ringAt(P, circ(4, 20).map((q) => ({ ...q, u: q.u + m - 9.5, v: q.v + 23 })), 34)));
    handle.setAttribute("d", seg(P(m - 12, 23, 34), P(m - 22, 23, 62)) + seg(P(m - 22, 16, 62), P(m - 22, 30, 62)));
  }
  const B = register(stage, (dt) => { const a = stepS(sx, dt); draw(); return a; });
  bag.add(B.unregister);
  function retarget() {
    sx.t = over === false ? REST : over;
    read.textContent = over === false ? "rest" : (clamp((over - MIN) / (MAX - MIN), 0, 1) * 8.5).toFixed(1) + "m²";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > -8 && x < X1 + 8 && y > -12 && y < Y1 + 12 ? clamp(x, MIN, MAX) : false;
      retarget();
    },
    leave: () => { over = false; retarget(); },
  }));
  retarget();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sx.k = 100 * v; sx.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "carpetclean",
  means: "An upright carpet cleaner on a dirty rug: it rolls to the pointer and leaves clean combed pile behind it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[164, 198], [207, 219], [251, 241], null],
  mount,
});
