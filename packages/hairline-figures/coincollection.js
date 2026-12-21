/**
 * Coin collection: an open album lying flat, two pages with sleeve strips and
 * a round pocket per coin, and a magnifier on a stand reaching over it from
 * behind. The pointer picks a coin: it lifts out of its pocket, the coins
 * near it lift a little, staggered from it, and the lens glides over it. At
 * rest one coin is raised under the lens, bright. The slider is the stagger.
 *
 * The pattern: a grid on a plane, picked on the coins' resting top.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZP = 4, CR = 5, LIFT = 9, FAV = 7, PX = -14, PY = -12, ZA = 36, LR = 10;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const COINS = [];
for (const x0 of [0, 40]) for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) COINS.push([x0 + 10 + c * 17, 10 + r * 16]);
COINS.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-22, -20, 0], [78, -2, 0], [78, 54, 0], [-2, 54, 0], [PX, PY, ZA + 3], [70, 8, ZA + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the stand: a round foot and a pole, behind the album
  put(solid(g), prism(P, front, disc(PX, PY, 7), disc(PX, PY, 5.6), 0, 2.4));
  put(solid(g), prism(P, front, disc(PX, PY, 1.4, 12), disc(PX, PY, 0.8, 12), 2.4, ZA + 1));

  // the album: cover, two page blocks, sleeve strips and pockets
  box(g, -2, -2, 78, 54, 3, 1, 0, 1.6);
  const lines = [];
  for (const x0 of [0, 40]) {
    box(g, x0, 0, x0 + 36, 52, 2, 0.8, 1.6, ZP);
    for (let r = 0; r < 3; r++) lines.push(seg(P(x0 + 2, 15 + r * 16, ZP), P(x0 + 34, 15 + r * 16, ZP)));
  }
  for (const [x, y] of COINS) lines.push(poly(ringAt(P, disc(x, y, CR + 1.3), ZP)));
  mk("path", { class: "nf lo", d: lines.join("") }, g);

  const coins = COINS.map(([x, y], k) => ({ k, x, y, s: solid(g), z: tween(k === FAV ? LIFT * 0.7 : 0), last: NaN }));
  function drawCoin(c, z) {
    if (z === c.last) return;
    c.last = z;
    put(c.s, prism(P, front, disc(c.x, c.y, CR), disc(c.x, c.y, CR - 1.4), ZP + z, ZP + z + 1.4));
  }

  // the arm and lens, following a tweened point
  const arm = mk("path", { class: "sil" }, g), lens = solid(g), glass = mk("path", { class: "nf lo" }, lens.g);
  const lx = tween(COINS[FAV][0]), ly = tween(COINS[FAV][1]);
  let lastL = "";
  function drawLens(x, y) {
    const key = x + "," + y;
    if (key === lastL) return;
    lastL = key;
    arm.setAttribute("d", poly(hull(ringAt(P, disc(PX, PY, 1.6, 10), ZA).concat(ringAt(P, disc(PX, PY, 1.6, 10), ZA + 1.8), ringAt(P, disc(x, y, 1.6, 10), ZA), ringAt(P, disc(x, y, 1.6, 10), ZA + 1.8)))));
    put(lens, prism(P, front, disc(x, y, LR, 40), disc(x, y, LR - 1.6, 40), ZA - 1, ZA + 1.4));
    glass.setAttribute("d", poly(ringAt(P, disc(x, y, LR - 3.2, 32), ZA + 1.4)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of coins) { drawCoin(c, tval(c.z, now)); if (!tdone(c.z, now)) moving = true; }
    drawLens(tval(lx, now), tval(ly, now));
    return moving || !tdone(lx, now) || !tdone(ly, now);
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZP);
    let best = -1, bd = 10;
    coins.forEach((c, k) => { const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, k0 = a < 0 ? FAV : a;
    act = a;
    const f = coins[from < 0 ? FAV : from];
    coins.forEach((c, k) => {
      const d = Math.hypot(c.x - coins[k0].x, c.y - coins[k0].y);
      const z = a < 0 ? (k === FAV ? LIFT * 0.7 : 0) : k === a ? LIFT : Math.max(0, 3.5 - d / 8);
      tset(c.z, z, now, Math.hypot(c.x - f.x, c.y - f.y) / 16 * stag);
      c.s.sil.classList.toggle("hi", k === k0);
    });
    tset(lx, coins[k0].x, now, 0); tset(ly, coins[k0].y, now, 0);
    read.textContent = a < 0 ? "rest" : "coin " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "coincollection",
  means: "An open coin album under a magnifier: the coin under the pointer lifts from its pocket and the lens glides over it.",
  rules: [1, 2, 4, 5],
  range: [0, 40, 80],
  tour: [[130, 195], [208, 183], [272, 215], null],
  mount,
});
