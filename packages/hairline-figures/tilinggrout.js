/**
 * Wall tiling: a wall on a floor with a grid of square tiles laid to dado
 * height, a spacer dot at every joint, and a stack of fresh tiles and a tub
 * of adhesive on the floor. The pointer's height on the wall sets how many
 * rows are laid: tiles slide in onto the wall, staggered out from the tile
 * under the pointer, or lift off again above it. At rest three rows are
 * laid, and the middle tile of the top row is bright. The slider is the
 * stagger.
 *
 * The pattern: one of many on a face (lockers), filled row by row; the hit
 * is read on the wall's face plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const W = 112, D = 6, H = 74, M = 7, NC = 7, NR = 5, TW = 14, TH = 12.4, BASE = 5, IN = 0.7, FD = 44, REST = 3, FAVC = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-8, -8, -4], [W + 8, D + FD, -4], [W + 8, -8, -4], [-8, D + FD, -4], [0, 0, H], [W, 0, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [fr, fi] = rings(-8, -8, W + 8, D + FD, 4, 1.6);
  put(solid(g), prism(P, front, fr, fi, -4, 0));
  const [wr, wi] = rings(0, 0, W, D, 2, 1);
  put(solid(g), prism(P, front, wr, wi, 0, H));
  // the setting-out line the rows climb to
  mk("path", { class: "dash", d: seg(P(M - 2, D, BASE + NR * TH + 1.5), P(W - M + 2, D, BASE + NR * TH + 1.5)) }, g);

  const tiles = [];
  for (let c = 0; c < NC; c++) for (let r = 0; r < NR; r++) {
    const x0 = M + c * TW + IN, z0 = BASE + r * TH + IN;
    const el = solid(g), dot = mk("circle", { r: 0, class: "dot off" }, g);
    tiles.push({ c, r, x0, x1: x0 + TW - 2 * IN, z0, z1: z0 + TH - 2 * IN, el, dot, t: tween(r < REST ? 1 : 0), last: NaN });
  }

  // the floor: a stack of new tiles and a round tub of adhesive
  [0, 2.4, 4.8].forEach((z, i) => { const [r, n] = rings(14 + i, D + 18 - i * 0.6, 28 + i, D + 32 - i * 0.6, 1, 0.5); put(solid(g), prism(P, front, r, n, z, z + 2)); });
  const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
  put(solid(g), prism(P, front, at(circ(9, 16), W - 18, D + 24), at(circ(7.6, 16), W - 18, D + 24), 0, 12));

  function draw(b, t) {
    if (t < 0.02) { b.el.sil.setAttribute("d", ""); b.el.cr.setAttribute("d", ""); b.dot.setAttribute("r", 0); return; }
    const y = D + (1 - t) * 10, lift = (1 - t) * 3;
    const [r, i] = rings(b.x0, y, b.x1, y + 1.6, 0.8, 0.5);
    put(b.el, prism(P, front, r, i, b.z0 + lift, b.z1 + lift));
    b.dot.setAttribute("r", t > 0.95 && b.c < NC - 1 ? 0.9 : 0);
    place(b.dot, P(b.x1 + IN, D + 1.6, b.z1 + IN));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of tiles) {
      const t = tval(b.t, now);
      if (t !== b.last) { draw(b, t); b.last = t; }
      if (!tdone(b.t, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  /** The tile under the point, as [column, row], read on the wall's face plane (y = D). */
  function hit([sx, sy]) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const x = ((sx - C.ox) / C.S + D * s) / c, Y = x * s + D * c, z = (Y * C.k - (sy - C.oy) / C.S) / zf;
    if (x < M || x > W - M || z < BASE || z > BASE + NR * TH) return null;
    return [clamp(Math.floor((x - M) / TW), 0, NC - 1), clamp(Math.floor((z - BASE) / TH), 0, NR - 1)];
  }

  let key = "";
  function setActive(a) {
    const k = a ? a[1] + 1 : REST, cp = a ? a[0] : FAVC, nk = a ? k + "," + cp : "rest";
    if (nk === key) return;
    key = nk;
    const now = performance.now();
    tiles.forEach((b) => {
      tset(b.t, b.r < k ? 1 : 0, now, (Math.abs(b.c - cp) + Math.abs(b.r - (k - 1))) * stag);
      b.el.sil.classList.toggle("hi", b.r === k - 1 && b.c === cp);
    });
    read.textContent = a ? "tiles " + k * NC : "rest";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "tilinggrout",
  means: "A wall tiled row by row with spacers at the joints: the pointer's height sets the rows laid, tiles sliding on out from it.",
  rules: [1, 2, 5, 8],
  range: [0, 35, 70],
  tour: [[180, 150], [202, 88], [290, 140], null],
  mount,
});
