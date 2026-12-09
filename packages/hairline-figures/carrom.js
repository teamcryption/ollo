/**
 * Carrom board: a square board with a raised frame, four corner pockets, the
 * centre circle and the baselines, coins gathered round the queen, and the
 * striker on the near baseline. The striker flicks across the board on a
 * spring to where the pointer is. At rest the coins sit in a loose rosette that
 * scatters from the striker as it nears,
 * and the queen is bright. The slider is how quickly the striker follows.
 *
 * The pattern: a continuous aim (a spring on a point); the hit is on the
 * board's plane, which never moves. Pieces repaint far to near.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 60, IN = 51, ZB = 5, RCOIN = 4.4, RS = 6.6, REST = [-10, 38];
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const COINS = [[0, 0], [7.4, 1], [3, 7.2], [-4.6, 6], [-7.6, -1.4], [-2.2, -7.4], [5.4, -5.6]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-W, -W, 0], [W, W, 0], [W, -W, 0], [-W, W, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the board: frame, the playing field's edge, pockets, centre circle, baselines
  const [br, bi] = rings(-W, -W, W, W, 4, 1.8);
  const board = solid(g);
  put(board, prism(P, front, br, bi, 0, ZB));
  let d = poly(ringAt(P, rrect(-IN, -IN, IN, IN, 1.5, 4), ZB));
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) d += poly(ringAt(P, at(circ(4.2, 24), x * (IN - 5), y * (IN - 5)), ZB));
  d += poly(ringAt(P, circ(15, 48), ZB));
  for (const s of [-1, 1]) {
    d += seg(P(-30, s * 38, ZB), P(30, s * 38, ZB)) + seg(P(-30, s * 42, ZB), P(30, s * 42, ZB));
    d += seg(P(s * 38, -30, ZB), P(s * 38, 30, ZB)) + seg(P(s * 42, -30, ZB), P(s * 42, 30, ZB));
  }
  mk("path", { class: "nf lo", d }, board.g);

  // the pieces: coins, then the striker; re-ordered far to near as the striker moves
  const pieces = mk("g", {}, g);
  const coins = COINS.map(([x, y]) => ({ sd: solid(pieces), x: x * 1.3, y: y * 1.3, k: 0 }));
  const striker = solid(pieces);
  const tx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), ty = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let lastKey = "";

  function draw() {
    const key = tx.x.toFixed(2) + "," + ty.x.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    for (const c of coins) {
      // coins scatter away from the striker, falling off with distance to a floor
      const dx = c.x - tx.x, dy = c.y - ty.x, dd = Math.hypot(dx, dy) || 1, push = 10 * clamp(1 - dd / 40, 0.04, 1);
      const x = c.x + (dx / dd) * push, y = c.y + (dy / dd) * push;
      c.k = x + y;
      put(c.sd, prism(P, front, at(circ(RCOIN, 24), x, y), at(circ(RCOIN - 1, 24), x, y), ZB, ZB + 1.6));
    }
    put(striker, prism(P, front, at(circ(RS, 32), tx.x, ty.x), at(circ(RS - 1.2, 32), tx.x, ty.x), ZB, ZB + 2.2));
    const order = coins.map((c) => ({ g: c.sd.g, k: c.k })).concat([{ g: striker.g, k: tx.x + ty.x }]);
    order.sort((a, b) => a.k - b.k).forEach((o) => pieces.appendChild(o.g));
  }

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(pt) {
    const [x, y] = pt ?? REST;
    tx.t = x; ty.t = y;
    coins[0].sd.sil.classList.toggle("hi", !pt);
    striker.sil.classList.toggle("hi", !!pt);
    read.textContent = pt ? Math.round(Math.hypot(x - REST[0], y - REST[1]) * 0.71) + " cm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZB);
      const lim = IN - RS - 1;
      aim(Math.abs(x) > W + 20 || Math.abs(y) > W + 20 ? null : [clamp(x, -lim, lim), clamp(y, -lim, lim)]);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { tx.k = ty.k = 100 * v; tx.c = ty.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "carrom",
  means: "A carrom board: the striker flicks across the board to where the pointer is, past the coins round the queen.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 107], [200, 150], [200, 211], null],
  mount,
});
