/**
 * Birthday party: a round table in its cloth with a three-tier cake, party
 * hats beside it, wrapped gifts on the floor and a bunch of balloons tied to
 * a weight. The pointer picks a part: a tier rises off its pillars, a gift's
 * lid comes up, a balloon climbs, and the parts round it follow by distance.
 * At rest the cake is slightly apart and its top tier bright. The slider is
 * the stagger.
 *
 * The pattern: one of many, spread by distance (cloches).
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const T = 56, TZ = 28; // the table's middle and its top
const TIERS = [[17.5, 9], [12.5, 9], [7.8, 8]], GAP = 9;
const GIFTS = [[10, 82, 30, 102, 17], [84, 12, 102, 30, 13], [86, 86, 103, 103, 14]];
const BALLOONS = [[6, 30, 66], [30, 6, 70], [13, 13, 86], [10, 24, 84], [26, 12, 92]];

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
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[0, 0, 0], [110, 0, 0], [0, 110, 0], [110, 110, 0], [18, 18, 104]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (to, d, cls) => mk("path", { d, class: cls }, to);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const s = solid(to), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (to, x, y, r, z0, z1, b = 1) => { const s = solid(to); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const ball = ([x, y], r, n = 24) => poly(Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]));
  box(g, 0, 0, 110, 110, 0, 4, 10, 2);
  const items = [], S = 1.82;

  // the balloons, on strings to one weight in the far corner
  const bag1 = mk("g", {}, g), strings = mk("g", {}, bag1);
  for (const [x, y, z] of BALLOONS) {
    const str = path(strings, "", "nf lo"), b = mk("g", {}, bag1), sil = path(b, "", "sil"), knot = path(b, "", ""), shine = path(b, "", "nf lo");
    items.push({ c: P(x, y, z), r: 14, rest: 0.35, hl: [sil], draw: (v) => {
      const [cx, cy] = P(x, y, z + v * 10), r = 14.5, pts = [];
      for (let i = 0; i < 40; i++) { const a = (i / 40) * 2 * Math.PI, s = Math.sin(a); pts.push([cx + r * Math.cos(a) * (s > 0 ? 1 - 0.16 * s * s : 1), cy + r * s * (s > 0 ? 1.28 : 1.08)]); }
      sil.setAttribute("d", poly(pts));
      const ky = cy + r * 1.28;
      knot.setAttribute("d", poly(fillet([[cx, ky - 1], [cx + 3, ky + 4], [cx - 3, ky + 4]], [0.6, 0.8, 0.8])));
      shine.setAttribute("d", open([0, 1, 2, 3, 4].map((i) => { const a = Math.PI * (1.08 + i * 0.085); return [cx + r * 0.68 * Math.cos(a), cy + r * 0.74 * Math.sin(a)]; })));
      str.setAttribute("d", seg([cx, ky + 4], P(20, 20, 12)));
    } });
  }
  box(g, 14, 14, 26, 26, 4, 12, 2, 1);

  const gift = ([x0, y0, x1, y1, h], rest) => {
    const z = 4 + h, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, w = 1.6;
    box(g, x0 + 1, y0 + 1, x1 - 1, y1 - 1, 4, z, 1.2, 1);
    path(g, [-w, w].map((k) => seg(P(mx + k, y1 - 1, z), P(mx + k, y1 - 1, 4)) + seg(P(x1 - 1, my + k, z), P(x1 - 1, my + k, 4))).join(""), "nf lo");
    const l = mk("g", {}, g), lid = solid(l), rib = path(l, "", "nf lo"), b1 = path(l, "", ""), b2 = path(l, "", ""), kn = path(l, "", "");
    const [o, i] = rings(x0, y0, x1, y1, 1.4, 1);
    items.push({ c: P(mx, my, z), r: 13, rest, hl: [lid.sil], draw: (v) => {
      const a = z + 0.2 + v * 12, t = a + 4;
      put(lid, prism(P, front, o, i, a, t));
      rib.setAttribute("d", [-w, w].map((k) => open([P(mx + k, y0, t), P(mx + k, y1, t), P(mx + k, y1, a)]) + open([P(x0, my + k, t), P(x1, my + k, t), P(x1, my + k, a)])).join(""));
      const [cx, cy] = P(mx, my, t);
      for (const [el, s] of [[b1, -1], [b2, 1]]) el.setAttribute("d", poly(fillet([[cx, cy - 1], [cx + s * 10, cy - 10], [cx + s * 13, cy - 1]], [1, 3, 3])));
      kn.setAttribute("d", ball([cx, cy - 2], 2.8));
    } });
  };
  gift(GIFTS[0], 0.25);
  gift(GIFTS[1], 0);

  // the table in its cloth, swagged round the hem
  const cloth = path(g, poly(hull(ringAt(P, disc(T, T, 33, 56), 4).concat(ringAt(P, disc(T, T, 31, 56), TZ)))), "sil");
  path(g, poly(ringAt(P, disc(T, T, 29.6, 56), TZ)), "nf lo");
  const hem = [];
  for (let i = 0; i <= 96; i++) { const a = (-45 + i * 1.875) * Math.PI / 180; hem.push(P(T + 31.4 * Math.cos(a), T + 31.4 * Math.sin(a), TZ - 4 - 5 * Math.abs(Math.sin((i / 96) * 7 * Math.PI)))); }
  path(g, open(hem), "nf");

  const hat = (x, y, rest) => {
    const h = mk("g", {}, g), cone = path(h, "", ""), band = path(h, "", "nf lo"), pom = path(h, "", "");
    items.push({ c: P(x, y, TZ + 6), r: 7, rest, hl: [cone], draw: (v) => {
      const z = TZ + v * 9, tip = P(x, y, z + 14), at = (k) => disc(x, y, 5 * (1 - k), 24);
      cone.setAttribute("d", poly(hull([...ringAt(P, at(0), z), tip])));
      band.setAttribute("d", [0.3, 0.6].map((k) => open(ringAt(P, at(k).filter((q) => q.nu + q.nv > -0.1).sort((a, b) => a.nu - a.nv - b.nu + b.nv), z + 14 * k))).join(""));
      pom.setAttribute("d", ball(tip, 2.8));
    } });
  };
  hat(T - 18, T + 15, 0);
  hat(T + 15, T - 18, 0.4);

  // the cake: each tier stands on a pillar that shows as it rises; a tier carries those above it
  cyl(g, T, T, 21, TZ, TZ + 2, 1.2);
  const gaps = [0, 0, 0], cake = TIERS.map(([r, h], k) => {
    const pil = k ? solid(g) : null, s = solid(g), drip = path(g, "", "nf lo");
    return { r, h, pil, s, drip };
  });
  const candles = [0, 1, 2].map(() => ({ s: solid(g), f: path(g, "", "") }));
  function stack() {
    let z = TZ + 2;
    cake.forEach((t, k) => {
      const z0 = z + gaps[k];
      if (t.pil) put(t.pil, prism(P, front, disc(T, T, 3), null, z, z0 + 0.1));
      put(t.s, prism(P, front, disc(T, T, t.r, 48), disc(T, T, t.r - 1.4, 48), z0, z0 + t.h));
      const d = [];
      for (let i = 0; i <= 80; i++) { const a = (-45 + i * 2.25) * Math.PI / 180; d.push(P(T + t.r * Math.cos(a), T + t.r * Math.sin(a), z0 + t.h - 2.6 - 1.7 * Math.sin((i / 80) * (9 - 2 * k) * 2 * Math.PI))); }
      t.drip.setAttribute("d", open(d));
      z = z0 + t.h;
    });
    candles.forEach((c, i) => {
      const x = T + [-3.4, 3.4, 2.4][i], y = T + [3.4, -3.4, 2.4][i], [fx, fy] = P(x, y, z + 8);
      put(c.s, prism(P, front, disc(x, y, 0.9, 12), null, z, z + 6));
      c.f.setAttribute("d", poly(fillet([[fx, fy - 5], [fx + 2.4, fy + 0.6], [fx, fy + 3], [fx - 2.4, fy + 0.6]], [0.5, 1.4, 1, 1.4])));
    });
  }
  let zr = TZ + 2;
  cake.forEach((t, k) => {
    const rest = [0, 0.3, 0.55][k];
    zr += rest * GAP;
    items.push({ c: P(T, T, zr + t.h * 0.6), r: 13 - k, rest, hl: [t.s.sil], tier: k, draw: (v) => { gaps[k] = v * (k ? GAP : 3); stack(); } });
    zr += t.h;
  });
  gift(GIFTS[2], 0.1);

  const set = answering({ stage, read, bag, items, fav: items.findIndex((it) => it.tier === 2), say: (it) => (it.tier === undefined ? "+10 cm" : "+" + [3, 9, 18][it.tier] + " cm") }, value);
  bag.add(() => svg.replaceChildren());
  return { set, destroy: bag.dispose };
}

hairline({
  name: "birthdayparty",
  means: "A birthday table with a tiered cake, gifts, hats and balloons: what the pointer touches lifts, and the rest follows by distance.",
  rules: [2, 3, 5, 6],
  range: [0, 45, 90],
  tour: [[200, 130], [100, 165], [200, 50], null],
  mount,
});
