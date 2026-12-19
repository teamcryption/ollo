/**
 * Tiled floor: the corner of a room with two low walls and skirting, its
 * screed marked out, and a patch of patterned floor tiles being set on it.
 * The pointer sets them: the tiles round it drop into the grid, the rest hang
 * higher the farther they are. At rest the near tiles are laid and the rest
 * rise in a sweep to the back, one bright. The slider is the reach, in tiles.
 *
 * The pattern: a continuous field (terrain); the hit is on the plane of the
 * laid tiles, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, S = 16, TH = 2.6, HI = 30, WH = 34, E = N * S;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-8, -8, WH], [E + 5, -8, -4], [-8, E + 5, -4], [E + 5, E + 5, -4], [E, -8, WH], [-8, E, WH]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const el = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the screed with its setting-out lines, and the two walls with skirting
  const bed = block(-8, -8, E + 5, E + 5, 2, 1.4, -4, 0);
  let d = "";
  for (let k = 1; k <= N; k++) d += seg(P(k * S, 0, 0), P(k * S, E, 0)) + seg(P(0, k * S, 0), P(E, k * S, 0));
  mk("path", { class: "nf lo", d }, bed.g);
  const wy = block(-8, -8, E + 5, -2, 1, 1, 0, WH), wx = block(-8, -2, -2, E + 5, 1, 1, 0, WH);
  mk("path", { class: "nf lo", d: seg(P(-2, -2, 6), P(E + 5, -2, 6)) }, wy.g);
  mk("path", { class: "nf lo", d: seg(P(-2, -2, 6), P(-2, E + 5, 6)) + seg(P(-2, -2, 0), P(-2, -2, WH)) }, wx.g);

  const tiles = [];
  for (let s = 0; s <= 2 * N - 2; s++) for (let i = 0; i < N; i++) {
    const j = s - i;
    if (j < 0 || j >= N) continue;
    const el = solid(g), rest = HI * clamp((5.6 - s + (i - j) * 0.35) / 5, 0, 1);
    tiles.push({
      i, j, el, rest, cx: (i + 0.5) * S, cy: (j + 0.5) * S, ring: rings(i * S + 0.6, j * S + 0.6, (i + 1) * S - 0.6, (j + 1) * S - 0.6, 1.1, 0.8),
      disc: circ(4.6, 24).map((q) => ({ u: q.u + (i + 0.5) * S, v: q.v + (j + 0.5) * S })),
      mark: (i + j) % 2 ? null : mk("path", { class: "nf lo" }, el.g), sp: spring(rest, { eps: 0.03 }), drawn: NaN,
    });
  }
  const FAV = tiles.find((t) => t.i === 3 && t.j === 2);

  function draw(t) {
    const z = Math.max(0, t.sp.x);
    if (z === t.drawn) return;
    t.drawn = z;
    put(t.el, prism(P, front, t.ring[0], t.ring[1], z, z + TH));
    // every other tile carries an inlaid disc
    if (t.mark) t.mark.setAttribute("d", poly(ringAt(P, t.disc, z + TH)));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const t of tiles) { if (stepS(t.sp, dt)) m = true; draw(t); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    let near = FAV, bd = Infinity, laid = 0;
    for (const t of tiles) {
      if (!over) { t.sp.t = t.rest; continue; }
      const q = Math.hypot(t.cx - over[0], t.cy - over[1]) / S;
      if (q < bd) { bd = q; near = t; }
      // nearer tiles hang lower, so none hides the ones being laid
      t.sp.t = HI * clamp((q - reach) / 2, 0, 1) * clamp(1.05 - (t.i + t.j) * 0.085, 0.25, 1);
      if (t.sp.t === 0) laid++;
    }
    for (const t of tiles) t.el.sil.classList.toggle("hi", t === near);
    read.textContent = over ? laid + (laid === 1 ? " tile" : " tiles") : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TH);
      over = x > -30 && x < E + 14 && y > -30 && y < E + 14 ? [clamp(x, 1, E - 1), clamp(y, 1, E - 1)] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "tilelayout",
  means: "A patterned floor being tiled in the corner of a room: tiles round the pointer drop into the grid, the rest hang.",
  rules: [1, 3, 5, 6],
  range: [0.8, 1.5, 2.6],
  tour: [[200, 156], [70, 191], [200, 256], null],
  mount,
});
