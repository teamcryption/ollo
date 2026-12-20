/**
 * Holiday rental: a wire-bound calendar lying flat, five weeks of day tiles,
 * with a small gabled house and its door key on the strip over them. The
 * pointer picks the last night of the stay: every day up to it rises, highest
 * by the pointer, spreading out from it. At rest a ten-night stay is booked,
 * its last night bright. The slider is the stagger.
 *
 * The pattern: a field of tiles on the discrete clock (tweens).
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CO = 7, RO = 5, D = 16, GX = 4, GY = 42, X1 = GX * 2 + CO * D, Y1 = GY + RO * D + 4, TOP = 5, FAV = 9, LOW = 1.4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, 0, 0], [X1, 0, 0], [X1, Y1, 0], [0, Y1, 0], [10, 8, 52], [X1, Y1, TOP + 15]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the block of leaves on its card, and the wire loops along the back edge
  box(g, -2, -2, X1 + 2, Y1 + 2, 0, 2, 4, 1.4);
  box(g, 0, 0, X1, Y1, 2, TOP, 3, 1.4);
  for (let x = 56; x < X1 - 3; x += 9) {
    const loop = (dx) => Array.from({ length: 15 }, (_, i) => { const a = (-20 + i * 15.7) * Math.PI / 180; return P(x + dx, 1 + 5 * Math.cos(a), TOP + 1.5 + 5 * Math.sin(a)); });
    mk("path", { class: "nf", d: open(loop(0)) + open(loop(1.8)) }, g);
  }
  mk("path", { class: "nf lo", d: seg(P(3, GY - 3, TOP), P(X1 - 3, GY - 3, TOP)) }, g);

  // the house: walls with the gable end, openings, chimney, roof
  const hx0 = 8, hx1 = 44, hy0 = 7, hy1 = 33, hm = 20, wh = TOP + 17, rh = wh + 13, ez = wh - 3;
  const gable = (x) => [P(x, hy0, TOP), P(x, hy1, TOP), P(x, hy1, wh), P(x, hm, rh), P(x, hy0, wh)];
  const qy = (a, b, s, t) => poly([P(a, hy1, s), P(b, hy1, s), P(b, hy1, t), P(a, hy1, t)]);
  mk("path", { class: "sil", d: poly(hull(gable(hx0).concat(gable(hx1)))) }, g);
  mk("path", { class: "nf lo", d: qy(22, 30, TOP, TOP + 12) + qy(11, 18, TOP + 5, TOP + 12) + qy(34, 41, TOP + 5, TOP + 12)
    + poly([P(hx1, 15, TOP + 5), P(hx1, 25, TOP + 5), P(hx1, 25, TOP + 14), P(hx1, 15, TOP + 14)]) + seg(P(hx1, 20, TOP + 5), P(hx1, 20, TOP + 14)) }, g);
  const slope = (s) => poly(hull([hx0 - 3, hx1 + 3].flatMap((x) => [P(x, hm, rh), P(x, hm + s * 16, ez), P(x, hm + s * 16, ez + 2.2), P(x, hm, rh + 2.2)])));
  mk("path", { class: "sil", d: slope(-1) }, g);
  box(g, 14, 12, 20, 18, rh - 6, rh + 9, 0.8, 0.8);
  mk("path", { class: "sil", d: slope(1) }, g);
  let rl = "";
  for (const t of [0.3, 0.6]) rl += seg(P(hx0 - 2, hm + 16 * t, rh + 2.2 - 16 * t), P(hx1 + 2, hm + 16 * t, rh + 2.2 - 16 * t));
  mk("path", { class: "nf lo", d: rl }, g);

  // the key, lying on the strip: bow, shaft and two teeth
  const ky = 23, bow = [];
  for (let i = 0; i <= 24; i++) { const a = (18 + i * 13.5) * Math.PI / 180; bow.push([66 + 9 * Math.cos(a), ky + 9 * Math.sin(a)]); }
  const bit = fillet([[75, ky - 2.4], [108, ky - 2.4], [110, ky], [108, ky + 2.4], [106, ky + 2.4], [106, ky + 9], [101, ky + 9], [101, ky + 2.4], [97, ky + 2.4], [97, ky + 7], [92, ky + 7], [92, ky + 2.4], [75, ky + 2.4]], Array(13).fill(0.7), 2);
  const key = bow.concat(bit), flat = (z) => poly(key.map(([x, y]) => P(x, y, z)));
  mk("path", { class: "sil", d: flat(TOP) }, g);
  mk("path", { class: "sil", d: flat(TOP + 2) }, g);
  mk("path", { d: poly(ringAt(P, circ(4.4, 28).map((q) => ({ ...q, u: q.u + 65, v: q.v + ky })), TOP + 2)) }, g);

  // the day tiles, back to front
  const tiles = [];
  for (let i = 0; i < RO * CO; i++) {
    const x = GX + (i % CO) * D, y = GY + Math.floor(i / CO) * D;
    tiles.push({ c: i % CO, r: Math.floor(i / CO), s: solid(g), ring: rings(x + 1, y + 1, x + D - 1, y + D - 1, 2.6, 1.4), z: tween(LOW), last: NaN });
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const t of tiles) {
      const z = tval(t.z, now);
      if (!tdone(t.z, now)) m = true;
      if (z !== t.last) { t.last = z; put(t.s, prism(P, front, t.ring[0], t.ring[1], TOP, TOP + z)); }
    }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP + LOW), c = Math.floor((x - GX) / D), r = Math.floor((y - GY) / D);
    return c < 0 || r < 0 || c >= CO || r >= RO ? -1 : r * CO + c;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = tiles[a >= 0 ? a : Math.max(act, 0)], last = a < 0 ? FAV : a, L = tiles[last];
    const still = act === -2;
    act = a;
    tiles.forEach((t, i) => {
      const far = Math.hypot(t.c - L.c, t.r - L.r);
      tset(t.z, i > last ? LOW : Math.max(6, 14 - 1.8 * far), now, still ? 0 : Math.hypot(t.c - from.c, t.r - from.r) * stag);
      t.s.sil.classList.toggle("hi", i === last);
    });
    read.textContent = a < 0 ? "rest" : a + 1 + (a ? " nights" : " night");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "rentcalendar",
  means: "A holiday let on its calendar, with the key: every night up to the one under the pointer rises as booked.",
  rules: [1, 2, 4, 8],
  range: [0, 40, 80],
  tour: [[200, 160], [240, 210], [200, 250], null],
  mount,
});
