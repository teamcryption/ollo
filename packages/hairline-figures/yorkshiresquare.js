/**
 * Yorkshire square: a square stone fermenting vessel, its lower chamber with
 * a drain cock on the front face, a broad top deck over it and the raised
 * manhole collar in the middle of the deck. The pointer pumps wort up through
 * the manhole: the pool on the deck spreads out toward the pointer on a
 * spring. At rest a small pool rings the collar, bright. The slider is how far
 * the pool may spread.
 *
 * The pattern: a continuous spread (spring); the hit is on the deck's plane,
 * which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, ringAt, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 60, M = 30, ZC = 32, ZD = 36, REST = 15, MIN = 11;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-3, -3, 0], [W + 3, W + 3, 0], [W + 3, -3, 0], [-3, W + 3, 0], [M, M, ZD + 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the chamber, with a drain cock on the face toward +x
  const [cr, ci] = rings(0, 0, W, W, 4, 1.6);
  const ch = solid(g);
  put(ch, prism(P, front, cr, ci, 0, ZC));
  const cock = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; cock.push(P(W, M + 3.2 * Math.cos(a), 9 + 3.2 * Math.sin(a))); }
  mk("path", { class: "nf lo", d: poly(cock) }, ch.g);
  // the deck
  const [dr, di] = rings(-3, -3, W + 3, W + 3, 5, 1.6);
  put(solid(g), prism(P, front, dr, di, ZC, ZD));
  const pool = mk("path", { class: "nf sil hi" }, g);
  // the manhole collar, its opening drawn on its top
  const col = solid(g);
  put(col, prism(P, front, disc(M, M, 8, 40), disc(M, M, 7, 40), ZD, ZD + 5));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(M, M, 5.4, 32), ZD + 5)) }, col.g);

  const s = spring(REST);
  let last = NaN;
  function draw() {
    if (s.x === last) return;
    last = s.x;
    pool.setAttribute("d", poly(ringAt(P, rrect(M - s.x, M - s.x, M + s.x, M + s.x, Math.min(s.x - 2, 9), 8), ZD + 0.3)));
  }
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(v) {
    s.t = v === null ? REST : v;
    read.textContent = v === null ? "rest" : Math.round(v * v * 0.5) + " l";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZD), d = Math.max(Math.abs(x - M), Math.abs(y - M));
      set(d > M + 24 ? null : clamp(d, MIN, reach));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "yorkshiresquare",
  means: "A Yorkshire square fermenter: wort pumped up through the manhole spreads across the top deck toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [18, 30, 31],
  tour: [[200, 142], [300, 112], [100, 112], null],
  mount,
});
