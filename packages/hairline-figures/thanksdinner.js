/**
 * Family dinner: an oval table laid for six on a round rug, a roast bird on
 * its platter between two pies and two bowls, and six chairs. The pointer
 * picks a place: that chair pulls out from the table, and the chairs round it
 * shift back less, spread by distance. At rest the chairs stand at uneven
 * gaps, one out and bright. The slider is the stagger.
 *
 * The pattern: one of many, spread by distance (cloches).
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, seg, tdone,
  tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const RX = 46, RY = 27, TZ = 24, OUT = 15; // the table's half axes, its top, how far a chair pulls out
// each chair: where its seat's middle stands when pushed in, the way it pulls, its rest share
const CHAIRS = [[-21, -27, 0, -1, 0.15], [21, -27, 0, -1, 0.45], [-46, 0, -1, 0, 0.1], [46, 0, 1, 0, 0.3], [-21, 27, 0, 1, 0.8], [21, 27, 0, 1, 0.1]];

const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const NR = 170, FAR = 12; // px: the falloff's reach, and how far off a part still counts as touched

// every part that answers: c, its rest centre on screen; rest, its rest share; draw(0..1); hl, its bright paths
function answering({ stage, read, bag, items, fav, say, then }, value) {
  let stag = value, act = -2;
  for (const it of items) { it.tw = tween(it.rest); it.last = NaN; }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const it of items) {
      const v = tval(it.tw, now);
      if (v !== it.last) { it.last = v; it.draw(v); }
      if (!tdone(it.tw, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);
  const gap = (a, b) => Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1]);
  function go(a) {
    if (a === act) return;
    const from = items[a >= 0 ? a : Math.max(act, 0)], now = performance.now();
    act = a;
    items.forEach((it, k) => {
      const d = gap(it, from), f = clamp(1 - d / NR, 0, 1);
      tset(it.tw, a < 0 ? it.rest : k === a ? 1 : f * f * 0.8, now, (d / 40) * stag);
      for (const el of it.hl) el.classList.toggle("hi", k === (a < 0 ? fav : a));
    });
    read.textContent = a < 0 ? "rest" : say(items[a], a);
    if (then) then(items[a]);
    B.wake();
  }
  go(-1);
  bag.add(pointer(stage, {
    move: (p) => {
      let best = -1, bd = FAR;
      items.forEach((it, k) => { const d = Math.hypot(p[0] - it.c[0], p[1] - it.c[1]) - it.r; if (d < bd) { bd = d; best = k; } });
      go(best);
    },
    leave: () => go(-1),
  }));
  return (v) => { stag = v; };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.08);
  const oval = (rx, ry, x = 0, y = 0, n = 64) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return { u: x + rx * Math.cos(a), v: y + ry * Math.sin(a), nu: Math.cos(a), nv: Math.sin(a) }; });
  fit(C, [...oval(76, 60).map((q) => [q.u, q.v, 0]), [-21, -48, 37], [-70, 0, 37]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (to, d, cls) => mk("path", { d, class: cls }, to);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const s = solid(to), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (to, x, y, r, z0, z1, b = 1) => { const s = solid(to); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const ball = ([x, y], r, n = 24) => poly(Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]));
  const items = [], rug = solid(g);
  put(rug, prism(P, front, oval(76, 60, 0, 0, 140), oval(73.5, 57.5, 0, 0, 140), 0, 2));
  path(g, poly(ringAt(P, oval(67, 51), 2)), "nf lo dash");

  const chair = (k) => {
    const [x, y, dx, dy, rest] = CHAIRS[k], h = mk("g", {}, g), part = [];
    const legs = [[-7, -7], [7, -7], [-7, 7], [7, 7]].map(([a, b]) => ({ a, b, s: solid(h) }));
    const far = dx + dy < 0, back = mk("g", {}, h), seat = solid(h), bs = solid(back), slat = path(back, "", "nf lo");
    if (!far) h.append(back);
    items[k] = { c: P(x + dx * 9, y + dy * 9, 20), r: 17, rest, hl: [seat.sil, bs.sil], draw: (v) => {
      const cx = x + dx * (6 + v * OUT), cy = y + dy * (6 + v * OUT);
      for (const l of legs) put(l.s, prism(P, front, rings(cx + l.a - 1.1, cy + l.b - 1.1, cx + l.a + 1.1, cy + l.b + 1.1, 0.8, 0.3)[0], null, 2, 14));
      const [so, si] = rings(cx - 8.5, cy - 8.5, cx + 8.5, cy + 8.5, 2.5, 1.2);
      put(seat, prism(P, front, so, si, 14, 17));
      // the backrest, on the side away from the table
      const bx = cx + dx * 8.4, by = cy + dy * 8.4, w = dx ? [1.3, 8.5] : [8.5, 1.3], [bo, bi] = rings(bx - w[0], by - w[1], bx + w[0], by + w[1], 1.2, 0.6);
      put(bs, prism(P, front, bo, bi, 17, 35));
      const f = dx ? (a, z) => P(bx + 1.3, by + a, z) : (a, z) => P(bx + a, by + 1.3, z);
      slat.setAttribute("d", [-4.6, 0, 4.6].map((a) => seg(f(a, 20), f(a, 32))).join(""));
    } };
  };
  for (const k of [2, 0, 1]) chair(k);

  // the table: a pedestal, an oval top in a short cloth
  put(solid(g), prism(P, front, oval(20, 10), oval(18, 8.6), 2, 5));
  put(solid(g), prism(P, front, oval(9, 6), null, 5, 16));
  put(solid(g), prism(P, front, oval(RX, RY), oval(RX - 1.6, RY - 1.6), TZ - 8, TZ));
  const hem = [];
  for (let i = 0; i <= 240; i++) { const a = (-38 + (i * 2.05) / 3) * Math.PI / 180; hem.push(P(RX * Math.cos(a), RY * Math.sin(a), TZ - 4.6 - 1.4 * Math.sin(i * 0.3))); }
  path(g, open(hem), "nf lo");

  const plate = (x, y) => { cyl(g, x, y, 6.2, TZ, TZ + 1, 1.2); path(g, poly(ringAt(P, disc(x, y, 3.4, 28), TZ + 1)), "nf lo"); };
  const bowl = (x, y) => {
    path(g, poly(hull([...ringAt(P, disc(x, y, 3.4, 24), TZ), ...ringAt(P, disc(x, y, 6, 30), TZ + 5)])), "sil");
    path(g, poly(ringAt(P, disc(x, y, 6, 30), TZ + 5)), "nf lo");
    const [bx, by] = P(x, y, TZ + 6);
    path(g, ball([bx - 4, by], 3) + ball([bx + 4, by], 3), ""); path(g, ball([bx, by - 2], 3.4), ""); path(g, ball([bx, by + 1.4], 3), "");
  };
  const pie = (x, y) => {
    path(g, poly(hull([...ringAt(P, disc(x, y, 6.4, 30), TZ), ...ringAt(P, disc(x, y, 8, 36), TZ + 4)])), "sil");
    path(g, poly(ringAt(P, disc(x, y, 6.4, 36).map((q, i) => ({ ...q, u: q.u + q.nu * (i % 2) * 0.7, v: q.v + q.nv * (i % 2) * 0.7 })), TZ + 4)), "nf lo");
    const w = [];
    for (const k of [-3.4, 0, 3.4]) { const l = Math.sqrt(36 - k * k); w.push(seg(P(x + k, y - l, TZ + 4), P(x + k, y + l, TZ + 4)), seg(P(x - l, y + k, TZ + 4), P(x + l, y + k, TZ + 4))); }
    path(g, w.join(""), "nf lo");
  };
  plate(-37, 0); plate(-21, -18.5); plate(21, -18.5);
  bowl(-1, -18); pie(-22, 0);

  // the roast on its platter: body, two drumsticks, the knuckle of each bone
  put(solid(g), prism(P, front, oval(16, 11.5), oval(14.2, 9.8), TZ, TZ + 1.6));
  const body = [];
  for (const [r, z] of [[0.82, 0], [0.98, 3], [1, 6], [0.86, 9.5], [0.55, 12.2], [0.2, 13.2]]) body.push(...ringAt(P, oval(11 * r, 8 * r, -1, 0, 30), TZ + 1.6 + z));
  path(g, poly(hull(body)), "sil");
  const bz = TZ + 1.6, keel = [];
  for (let i = 0; i <= 12; i++) { const a = Math.PI * (0.12 + i * 0.055); keel.push(P(-1 + 11 * Math.cos(a), 0, bz + 5 + 8.2 * Math.sin(a))); }
  path(g, open(keel), "nf lo");
  const leg = (y, s) => {
    const a = P(1, y, bz + 6), b = P(11, y + s * 1.5, bz + 9), e = P(16, y + s * 2, bz + 11.5), c = ([X, Y], r) => Array.from({ length: 20 }, (_, i) => [X + r * Math.cos(i * Math.PI / 10), Y + r * Math.sin(i * Math.PI / 10)]);
    path(g, poly(hull([...c(b, 1.5), ...c(e, 1.5)])), ""); path(g, ball([e[0] + 1.8, e[1] - 1.6], 2.4) + ball([e[0] + 1.8, e[1] + 1.8], 2.4), "");
    path(g, poly(hull([...c(a, 8), ...c(b, 3.2)])), "");
  };
  leg(-5, -1); leg(6, 1);
  pie(26, 0); plate(39, 2); bowl(1, 18.5); plate(-21, 18.5); plate(21, 18.5);
  for (const k of [4, 5, 3]) chair(k);

  const set = answering({ stage, read, bag, items, fav: 4, say: (_it, k) => k + 1 + " · " + OUT * 3 + " cm" }, value);
  bag.add(() => svg.replaceChildren());
  return { set, destroy: bag.dispose };
}

hairline({
  name: "thanksdinner",
  means: "A family table with a roast, pies and bowls: the chair under the pointer pulls out, and the ones round it shift back less.",
  rules: [2, 3, 5, 6],
  range: [0, 45, 90],
  tour: [[120, 180], [250, 110], [300, 210], null],
  mount,
});
