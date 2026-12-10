/**
 * Paper jogger: a bed tilted down to its far corner on a pedestal, with two
 * walls along the low edges and a loose stack of sheets on it. As the pointer
 * nears, the bed shakes and the sheets slide down into the corner until the
 * stack is square; the shaking dies as the stack settles. At rest the stack
 * is ragged and the sheet sticking out furthest is bright. The slider is the
 * jogger's strength.
 *
 * The pattern: a continuous nearness on a spring; the hit is the pointer on
 * the pedestal's plane, which never moves. The shake is the spring's own
 * remaining distance, so it stops when the spring lands.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 26, TX = 0.3, TY = 0.07, K = 6, REST = 0.15, FAV = 2;
const MESS = [[5, 2], [1, 7], [11, 6], [3, 1], [7, 9], [2, 4]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let power = value, over = false;
  const C = Cam(45, 0.5, 2.6);
  const S = (x, y, z) => [x, y, z + H + TX * x + TY * y];
  fit(C, [[-18, -18, 0], [18, 18, 0], S(-33, -33, 0), S(30, 30, 14), S(30, -33, 22), S(-33, 30, 22)], 200, 170);
  const P0 = proj(C), front = facing(C), P = (x, y, z) => P0(...S(x, y, z));
  const g = mk("g", {}, svg);
  const box = (s, Pr, x0, y0, x1, y1, z0, z1, r = 2.5, b = 0.9) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(Pr, front, o, i, z0, z1)); };

  // back to front: pedestal, the two walls, the bed, the sheets from the bottom up
  box(solid(g), P0, -14, -14, 14, 14, 0, 14, 4, 1.2);
  box(solid(g), P, -34, -34, 30, -31, 0, 16, 1.5, 0.6);
  box(solid(g), P, -34, -31, -31, 30, 0, 16, 1.5, 0.6);
  box(solid(g), P, -31, -31, 30, 30, 0, 3, 3, 1);
  const sheets = MESS.map((m, k) => ({ k, m, s: solid(g) }));

  const sq = spring(REST);
  let last = "";
  function draw(now) {
    const shake = clamp(Math.abs(sq.x - sq.t) * 4, 0, 1.4) * power, key = sq.x.toFixed(3) + shake.toFixed(2);
    if (key === last && shake === 0) return;
    last = key;
    const u = 1 - clamp(sq.x, 0, 1);
    sheets.forEach(({ k, m, s }) => {
      const j = shake * Math.sin(now * 0.09 + k * 1.7), dx = m[0] * u + j, dy = m[1] * u - j;
      box(s, P, -30 + dx, -30 + dy, 14 + dx, 14 + dy, 3.2 + k * 1.7, 4 + k * 1.7, 1.2, 0.5);
    });
    read.textContent = over ? Math.round(sq.t * 50 * power) + " Hz" : "rest";
  }

  const B = register(stage, (dt, now) => { const m = stepS(sq, dt); draw(now); return m; });
  bag.add(B.unregister);

  function near(p) {
    over = false;
    let next = REST;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], H), d = Math.hypot(x, y);
      if (d < 110) { over = true; next = clamp(1.15 - d / 80, 0.4, 1); }
    }
    sq.t = next;
    sheets.forEach(({ k, s }) => s.sil.classList.toggle("hi", k === (over ? K - 1 : FAV)));
    last = "";
    B.wake();
  }
  near(null);
  bag.add(pointer(stage, { move: near, leave: () => near(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { power = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "paperjogger",
  means: "A paper jogger: the tilted bed shakes as the pointer nears and the ragged stack slides into its corner, square.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[200, 149], [150, 130], [200, 218], null],
  mount,
});
