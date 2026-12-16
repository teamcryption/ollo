/**
 * Video call: an open laptop with four people on its screen, each on a tile
 * of its own standing a little proud of the glass. The tiles answer the
 * pointer like a field: the nearest comes far forward over the keys, the
 * others by how near they are. At rest they stand at uneven depths, the
 * speaker's furthest out, bright. The slider is how far a tile comes.
 *
 * The pattern: a field on a face; one spring per tile, and the hit is read on
 * the screen's own plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 104, D = 64, H = 70, A = 0.2, CA = Math.cos(A), SA = Math.sin(A), TW = 44, TH = 27, REST = [3, 5, 14, 2], FAV = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.28);
  const at = (u, v, w) => [u, w * CA - v * SA, 5 + v * CA + w * SA];
  fit(C, [[0, 0, 0], [W, 0, 0], [0, D, 0], [W, D, 0], at(0, H, 0), at(W, H, 0)], 200, 166);
  const P = proj(C), front = facing(C), F = (u, v, w) => P(...at(u, v, w));
  const on = (ring, w) => ring.map((q) => F(q.u, q.v, w));
  const g = mk("g", {}, svg);

  // the deck: its slab, three rows of keys and the trackpad
  const [br, bi] = rings(0, -2, W, D, 5, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  let keys = poly(ringAt(P, rrect(36, 44, 68, 59, 2, 4), 5));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) keys += poly(ringAt(P, rrect(8 + c * 11.2, 8 + r * 11, 17.4 + c * 11.2, 17 + r * 11, 1.6, 2), 5));
  mk("path", { class: "nf lo", d: keys }, g);

  // the lid: one slab, and the edge of the glass
  const lid = rrect(0, 0, W, H, 4, 6);
  mk("path", { class: "sil", d: poly(hull(on(lid, 0).concat(on(lid, -3.5)))) }, g);
  mk("path", { class: "nf lo", d: poly(on(rrect(3, 3.5, W - 3, H - 3, 2.4, 4), 0)) }, g);

  // the tiles, left to right and bottom to top: one is only hidden by those right of it or above it
  const arc = (cu, cv, r, a0, a1, s = 1, n = 20) => {
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); pts.push([cu + r * s * Math.cos(a), cv + r * Math.sin(a)]); }
    return pts;
  };
  const tiles = [];
  for (let c = 0; c < 2; c++) for (let r = 0; r < 2; r++) {
    const u0 = 6 + c * (TW + 4), v0 = 6 + r * (TH + 4), i = tiles.length, s = solid(g);
    tiles.push({ i, cu: u0 + TW / 2, cv: v0 + TH / 2, v0, s, ring: rrect(u0, v0, u0 + TW, v0 + TH, 3.5, 5), body: mk("path", { class: "nf" }, s.g), w: spring(REST[i]), last: NaN });
  }
  function draw(t, w) {
    if (w === t.last) return;
    t.last = w;
    const back = on(t.ring, 0), face = on(t.ring, w), q = (pts) => pts.map(([a, b]) => F(a, b, w));
    put(t.s, { sil: poly(hull(back.concat(face))), crease: poly(on(t.ring.map((p) => ({ u: t.cu + (p.u - t.cu) * 0.95, v: t.cv + (p.v - t.cv) * 0.92 })), w)) });
    // a person: shoulders rising from the tile's foot, the head, and hair that differs
    const hv = t.v0 + 17, b = t.v0 + 1.6;
    let d = open(q(arc(t.cu, b, 9, 0, Math.PI, 1.35))) + poly(q(arc(t.cu, hv, 5.4, 0, Math.PI * 2, 0.92, 28)));
    if (t.i === 0) d += open(q([[t.cu - 4.8, hv + 1], [t.cu + 1, hv + 2.8], [t.cu + 4.8, hv + 1]]));
    if (t.i === 1) d += open(q(arc(t.cu, hv, 7.4, -0.75, Math.PI + 0.75, 0.95)));
    if (t.i === 2) d += open(q(arc(t.cu, hv, 7.2, 0.1, Math.PI - 0.1))) + poly(q(arc(t.cu - 6.8, hv, 1.9, 0, Math.PI * 2, 0.7, 12))) + poly(q(arc(t.cu + 6.8, hv, 1.9, 0, Math.PI * 2, 0.7, 12)));
    if (t.i === 3) d += poly(q(arc(t.cu, hv + 7, 2.2, 0, Math.PI * 2, 1, 14)));
    t.body.setAttribute("d", d);
  }

  const B = register(stage, (dt) => {
    let moving = false;
    for (const t of tiles) { if (stepS(t.w, dt)) moving = true; draw(t, t.w.x); }
    return moving;
  });
  bag.add(B.unregister);

  /** The pointer on the glass, in the screen's own u and v. */
  const o = F(0, 0, 0), eu = F(1, 0, 0), ev = F(0, 1, 0);
  const a = eu[0] - o[0], b = ev[0] - o[0], c = eu[1] - o[1], d = ev[1] - o[1], det = a * d - b * c;
  function aim(p) {
    let best = -1;
    if (p) {
      const x = p[0] - o[0], y = p[1] - o[1], u = (x * d - b * y) / det, v = (a * y - c * x) / det;
      if (u > -8 && u < W + 8 && v > -14 && v < H + 8) {
        let bd = Infinity;
        for (const t of tiles) {
          const k = Math.hypot(u - t.cu, (v - t.cv) * 1.5);
          t.w.t = 1.5 + reach * Math.pow(clamp(1 - k / 62, 0, 1), 1.2);
          if (k < bd) { bd = k; best = t.i; }
        }
      }
    }
    tiles.forEach((t) => { if (best < 0) t.w.t = REST[t.i]; t.s.sil.classList.toggle("hi", t.i === (best < 0 ? FAV : best)); });
    read.textContent = best < 0 ? "rest" : Math.round(tiles[best].w.t) + " cm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "videocall",
  means: "Four people on a laptop's screen, each on a tile: the tile nearest the pointer comes forward, the others by how near they are.",
  rules: [1, 3, 5, 8],
  range: [16, 32, 44],
  tour: [[216, 93], [293, 122], [270, 192], null],
  mount,
});
