/**
 * Tailor's shop: two walls on one slab. A rack of round pigeonholes holds
 * twelve bolts of cloth on the left wall, two jackets stand on forms by the
 * right one beside a long mirror, and a cutting table with a cut length of
 * cloth and shears is in front. The pointer picks a bolt by its resting end:
 * it slides out of the rack, and the ones round it follow part way,
 * staggered by distance. At rest one is half out, bright. The slider is how
 * far it comes.
 *
 * The pattern: one of many in a grid on a face; the hit is on the fixed
 * plane of the bolts' resting ends.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 112, D = 100, H = 68, T = 4, FX = 18, ROWS = 3, COLS = 4, RB = 7, SY = 19, SZ = 18, Y0 = 18, Z0 = 14, FAV = 6;
const REST = [5, 3, 6, 4, 3, 6, 20, 5, 6, 4, 3, 7];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-T - 2, D + 2, 0], [W + 2, -T - 2, 0], [W + 2, D + 2, -4], [-T, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  // a rounded box, a line, the hull of a warped box, and shapes on the two kinds of upright face
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const slab = (f, u0, u1, v0, v1, d0, d1) => poly(hull([u0, u1].flatMap((u) => [v0, v1].flatMap((v) => [d0, d1].map((d) => f(u, v, d))))));
  const bar = (p, a, b, w = 1) => ln(p, poly(hull([a, b].flatMap(([x, y, z]) => [[-w, -w, -w], [w, -w, -w], [w, w, -w], [-w, w, -w], [-w, -w, w], [w, -w, w], [w, w, w], [-w, w, w]].map(([i, j, k]) => P(x + i, y + j, z + k))))), "sil");
  const onY = (x0, z0, x1, z1, y, r = 1) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const onX = (y0, z0, y1, z1, x, r = 1) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  // a turned thing: its outline from a profile of [radius, height], foot to top
  const turned = (p, x, y, prof) => {
    const arc = ([r, z], a0, a1) => Array.from({ length: 19 }, (_, k) => { const a = rad(a0 + (a1 - a0) * k / 18), q = P(x, y, z); return [q[0] + r * C.S * Math.cos(a), q[1] + r * C.S * C.k * Math.sin(a)]; });
    const e = prof[prof.length - 1], mid = prof.slice(1, -1), side = (s) => ([r, z]) => { const q = P(x, y, z); return [q[0] + s * r * C.S, q[1]]; };
    const s = solid(p); put(s, { sil: poly([...arc(prof[0], 180, 0), ...mid.map(side(1)), ...arc(e, 0, -180), ...mid.slice().reverse().map(side(-1))]), crease: open(arc(e, 0, 180)) }); return s;
  };
  box(g, -T - 2, -T - 2, W + 2, D + 2, -4, 0, 3, 1.4);
  ln(g, poly(fillet([P(-T, D, 0), P(-T, D, H), P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0)], [1, 2, 2, 2, 1, 1, 1, 1], 4)), "sil");
  ln(g, open([P(0, D, 0), P(0, D, H), P(0, 0, H), P(W, 0, H), P(W, 0, 0)]) + seg(P(0, 0, 0), P(0, 0, H)));
  // the long mirror with a rounded head, and a low step before it
  ln(g, onY(86, 6, 107, 60, 0, 9), "sil"); ln(g, onY(88.4, 8.4, 104.6, 57.6, 0, 7) + seg(P(92, 0, 40), P(99, 0, 49)) + seg(P(92, 0, 33), P(101, 0, 45)));
  box(g, 84, 3, 109, 24, 0, 5, 3, 1.3);

  // the rack and its bolts
  box(g, 0, 6, FX, 88, 0, 63, 1.5, 1);
  const ring = (x, y, z, r, n = 28) => Array.from({ length: n }, (_, k) => { const a = k * 2 * Math.PI / n; return P(x, y + r * Math.cos(a), z + r * Math.sin(a)); });
  const bolts = [];
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
    const y = Y0 + c * SY, z = Z0 + r * SZ, grp = mk("g", {}, g);
    ln(grp, poly(ring(FX, y, z, RB + 1.4)));
    const k = r * COLS + c;
    bolts[k] = { k, c, r, y, z, sil: ln(grp, "", "sil"), end: ln(grp, ""), x: tween(REST[k]), last: NaN };
  }
  function draw(b, l) {
    if (l === b.last) return;
    b.last = l;
    const x = FX + l;
    b.sil.setAttribute("d", poly(hull(ring(FX, b.y, b.z, RB).concat(ring(x, b.y, b.z, RB)))));
    // the rolled end: the cloth's spiral round its core; and a woven band when there is room
    const spiral = Array.from({ length: 40 }, (_, i) => { const a = i * 0.36, r = 2.4 + i * 0.085; return P(x, b.y + r * Math.cos(a), b.z + r * Math.sin(a)); });
    const band = (d) => l > d + 2 ? open(Array.from({ length: 13 }, (_, i) => { const a = rad(-28 + i * 12); return P(x - d, b.y + RB * Math.cos(a), b.z + RB * Math.sin(a)); })) : "";
    b.end.setAttribute("d", poly(ring(x, b.y, b.z, RB - 0.1)) + open(spiral) + poly(ring(x, b.y, b.z, 1.6, 14)) + (b.k % 2 ? band(5) + band(7) : band(4) + band(12) + band(20)));
  }

  // two jackets on forms: shoulders, waist and skirt, lapels, buttons and a pocket, on a turned pole
  function suit(x, y, kind) {
    const p = mk("g", {}, g), o = P(x, y, 0), q = (u, z) => [o[0] + u * C.S, P(x, y, z)[1]];
    turned(p, x, y, [[8, 0], [8, 1.6], [2, 4], [1.1, 6], [1.1, 18]]);
    const R = [[3, 56.5], [8, 54.5], [11.6, 51], [14, 33], [13, 30], [10.6, 30.5], [9.4, 43], [8.4, 36], [10.6, 18]];
    const L = R.map(([u, z]) => [-u, z]), all = [...R, [0, 15.5], ...L.reverse()];
    ln(p, poly(fillet(all.map(([u, z]) => q(u, z)), all.map((_, i) => [0, 8, 9, 3, 3, 4, 10, 14, 5, 60, 5, 14, 10, 4, 3, 3, 9, 8][i] ?? 0), 4)), "sil");
    turned(p, x, y, [[3, 55], [2.6, 59], [1.6, 61.5]]);
    const m = kind ? 2.2 : 0, vee = kind ? 36 : 33;
    ln(p, poly([q(-3.2, 56.4), q(-6.6, 47), q(-4.4, 46), q(-5, 44), q(m, vee), q(0.4, 44)]) + poly([q(3.2, 56.4), q(6.6, 47), q(4.4, 46), q(5, 44), q(m, vee), q(-0.2, 44)]), "");
    ln(p, seg(q(m, vee), q(m + 0.6, 16)) + seg(q(-8.6, 25), q(-3.6, 24)) + seg(q(8.6, 25), q(4.6, 24)) + seg(q(-9.4, 43), q(-9, 47)) + seg(q(9.4, 43), q(9, 47)));
    const btn = (u, z) => { const c = q(u, z); return poly(Array.from({ length: 10 }, (_, k) => [c[0] + 1.5 * Math.cos(k * 0.628), c[1] + 1.5 * Math.sin(k * 0.628)])); };
    ln(p, kind ? [31, 26].flatMap((z) => [btn(m - 1.4, z), btn(m - 5.4, z)]).join("") : btn(-1.4, 30) + btn(-1.4, 25), "");
    if (kind) ln(p, open([q(-1.2, 48), q(0, 46), q(0.2, 39)]));
  }
  suit(44, 18, 0);
  suit(72, 20, 1);

  // the cutting table: legs, a thick top, a cloth that hangs over the near edge, shears, chalk and a ruler
  for (const [x, y] of [[56, 60], [102, 60], [56, 88], [102, 88]]) box(g, x - 2, y - 2, x + 2, y + 2, 0, 24, 1, 0.5);
  box(g, 50, 54, 108, 94, 22, 26, 2, 1.2);
  ln(g, poly(fillet([P(66, 55, 26.2), P(96, 55, 26.2), P(96, 94.4, 26.2), P(96, 94.6, 10), P(88, 94.6, 12), P(80, 94.6, 9), P(72, 94.6, 12), P(66, 94.6, 10), P(66, 94.4, 26.2)], [2, 2, 1, 2, 8, 8, 8, 2, 1], 4)), "sil");
  ln(g, seg(P(66.6, 94.4, 26.2), P(95.4, 94.4, 26.2)) + open(fillet([P(72, 60, 26.2), P(80, 64, 26.2), P(78, 78, 26.2), P(88, 90, 26.2)], [0, 14, 14, 0], 6)), "nf dash");
  { const s = (x, y) => P(x, y, 26.4), loop = (x, y) => poly(Array.from({ length: 16 }, (_, k) => s(x + 2.6 * Math.cos(k * Math.PI / 8), y + 3.6 * Math.sin(k * Math.PI / 8))));
    ln(g, loop(84, 82), "sil"); ln(g, loop(91, 82), "sil");
    ln(g, poly([s(84.6, 78.6), s(88, 70), s(90.6, 60), s(89.4, 71)]) + poly([s(90.4, 78.6), s(86.8, 70), s(84.6, 60), s(85.4, 71)]), "sil"); }
  box(g, 54, 58, 57, 90, 26, 26.8, 0.6, 0.4);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bolts) { draw(b, tval(b.x, now)); if (!tdone(b.x, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const rests = bolts.map((b) => P(FX + REST[b.k], b.y, b.z));
  function hit([sx, sy]) {
    let best = -1, bd = 17 * 17;
    rests.forEach((m, k) => { const d = (m[0] - sx) ** 2 + (m[1] - sy) ** 2; if (d < bd) { bd = d; best = k; } });
    return best;
  }
  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const dist = (b, k) => Math.hypot(b.c - bolts[k].c, b.r - bolts[k].r);
    for (const b of bolts) {
      const d = a < 0 ? 0 : dist(b, a);
      tset(b.x, a < 0 ? REST[b.k] : d === 0 ? most : Math.max(3, most * (0.86 - d * 0.18)), now, from < 0 ? 0 : dist(b, from) * 55);
      b.sil.classList.toggle("hi", b.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : `${a + 1} · ${(most / 20).toFixed(1)} m`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "tailorshop",
  means: "A tailor's shop: the bolt of cloth under the pointer slides out of its rack, and the bolts round it follow part way.",
  rules: [1, 2, 3, 5],
  range: [26, 42, 46],
  tour: [[146, 116], [121, 130], [140, 160], null],
  mount,
});
