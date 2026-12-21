/**
 * Watch repair bench: a small bench with two banks of drawers, a lamp on a
 * jointed arm and a loupe, and over a cushion in the middle a pocket watch
 * taken apart: case, back plate, gears, dial and crystal on one axis. The
 * pointer picks a layer by its resting height: the watch opens on both sides
 * of it, wide next to it and less farther off, staggered from it. At rest
 * the layers stand a little apart and the dial is bright. The slider is how
 * wide they open.
 *
 * The pattern: a stack that separates (riffle); the hit is on the layers'
 * resting middles, which never move.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 112, D = 62, TOP = 34, CX = 58, CY = 32, R = 21, N = 5, DIAL = 3, GAP0 = [4, 7, 8, 21], BASE = TOP + 4, TH = [6, 1.6, 2.6, 1.4, 2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[0, D, 0], [W, 0, 0], [W, D, 0], [CX - R, CY - R, TOP + 74]], 200, 166);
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
  // the bench: two banks of drawers, a back panel between them, and the top with its raised rim
  box(g, 34, 4, 78, 8, 6, TOP - 4, 1, 0.8);
  for (const x0 of [3, 76]) {
    box(g, x0, 3, x0 + 33, D - 3, 3, TOP - 4, 2, 1);
    for (const x of [x0 + 3, x0 + 27]) box(g, x, D - 9, x + 3.4, D - 5, 0, 3, 1, 0.5);
    for (let k = 0; k < 3; k++) ln(g, onY(x0 + 3, 5 + k * 8.3, x0 + 30, 12 + k * 8.3, D - 3, 1) + onY(x0 + 13, 8 + k * 8.3, x0 + 20, 9.6 + k * 8.3, D - 3, 0.7));
  }
  ln(g, onX(6, 5, D - 6, TOP - 7, 109, 1.5));
  box(g, 0, 0, W, D, TOP - 4, TOP, 3, 1.4);
  box(g, 1, 1, W - 1, 4, TOP, TOP + 6, 1, 0.6);

  // the lamp at the far left: a round foot, two arms with a joint, and a shade looking down at the watch
  turned(g, 13, 14, [[7, TOP], [7, TOP + 2.4]]);
  bar(g, [13, 14, TOP + 3], [6, 20, TOP + 34], 0.9);
  bar(g, [6, 20, TOP + 34], [20, 24, TOP + 56], 0.9);
  turned(g, 6, 20, [[2, TOP + 32.6], [2, TOP + 35.6]]);
  turned(g, 22, 25, [[10, TOP + 45], [9, TOP + 50], [4, TOP + 56], [2.6, TOP + 59]]);
  // a cloche over spare parts, a loupe, a screwdriver and a pair of tweezers
  turned(g, 96, 14, [[8, TOP], [8, TOP + 1.8]]);
  turned(g, 96, 14, [[6.6, TOP + 1.8], [6.6, TOP + 7], [5, TOP + 11], [1.4, TOP + 13], [1.6, TOP + 15.4]]);
  // the cushion
  turned(g, CX, CY, [[R + 3, TOP], [R + 4, TOP + 2], [R + 2, TOP + 4]]);
  turned(g, 14, 48, [[5, TOP], [5.4, TOP + 3], [3.6, TOP + 9]]);
  bar(g, [92, 36, TOP + 1.2], [92, 45, TOP + 1.2], 1.2); ln(g, seg(P(92, 46, TOP + 1), P(92, 56, TOP + 1)), "nf sil");
  ln(g, open(fillet([P(100, 56, TOP), P(99, 46, TOP), P(101, 36, TOP), P(103, 46, TOP), P(102, 56, TOP)], [0, 8, 1, 8, 0], 4)), "nf sil");

  // the layers, bottom up; each is drawn at height 0 and moved up the axis
  const axis = ln(g, "", "nf dash"), o0 = P(0, 0, 0);
  const at = (x, y, z) => P(CX + x, CY + y, z), ell = (x, y, r, z, n = 40) => poly(Array.from({ length: n }, (_, k) => at(x + r * Math.cos(k * 2 * Math.PI / n), y + r * Math.sin(k * 2 * Math.PI / n), z)));
  const gear = (p, x, y, r, n, z) => {
    const tooth = (zz) => Array.from({ length: n * 4 }, (_, k) => { const a = (k + 0.5) * Math.PI / (n * 2), q = k % 4 < 2 ? r : r - 1.5; return at(x + q * Math.cos(a), y + q * Math.sin(a), zz); });
    ln(p, poly(hull(tooth(z))), "sil"); ln(p, poly(tooth(z + 1.4)), "sil");
    ln(p, ell(x, y, r * 0.62, z + 1.4, 24) + ell(x, y, 1, z + 1.4, 12) + [0, 1, 2].map((k) => { const a = k * 2.094 + x; return seg(at(x + Math.cos(a), y + Math.sin(a), z + 1.4), at(x + r * 0.62 * Math.cos(a), y + r * 0.62 * Math.sin(a), z + 1.4)); }).join(""));
  };
  const items = TH.map((h, k) => ({ k, h, p: mk("g", {}, g), y: tween(0), last: NaN }));
  { // the case, with its crown and bow pointing away to the right
    const p = items[0].p, a = -Math.PI / 4, u = Math.cos(a), v = Math.sin(a);
    const bow = (r) => Array.from({ length: 28 }, (_, i) => { const t = i * Math.PI / 14; return at(u * (R + 9 + r * Math.cos(t)) - v * r * Math.sin(t), v * (R + 9 + r * Math.cos(t)) + u * r * Math.sin(t), 3); });
    ln(p, poly(bow(6)), "sil"); ln(p, poly(bow(4.4)), "sil");
    ln(p, poly(hull([R - 1, R + 4.5].flatMap((d) => [-2.6, 2.6].flatMap((w) => [1.4, 4.6].map((z) => at(u * d - v * w, v * d + u * w, z)))))), "sil");
    turned(p, CX, CY, [[R - 3, 0], [R, 2.4], [R, 6]]);
    ln(p, ell(0, 0, R - 2, 6, 56), "sil");
  }
  turned(items[1].p, CX, CY, [[R - 3, 0], [R - 3, 1.6]]);
  ln(items[1].p, ell(0, 0, 3, 1.6, 20) + ell(-9, 5, 1.6, 1.6, 14) + ell(8, 8, 1.6, 1.6, 14) + ell(4, -11, 1.6, 1.6, 14));
  gear(items[2].p, -7, -6, 9.4, 16, 0); gear(items[2].p, 8, -5, 6.4, 11, 0); gear(items[2].p, 2, 9, 8, 14, 1);
  turned(items[3].p, CX, CY, [[R - 2.4, 0], [R - 2.4, 1.4]]);
  ln(items[3].p, Array.from({ length: 12 }, (_, k) => { const a = k * Math.PI / 6 - Math.PI / 4, r0 = k % 3 ? 14.6 : 12.6; return seg(at(r0 * Math.cos(a), r0 * Math.sin(a), 1.4), at(16.6 * Math.cos(a), 16.6 * Math.sin(a), 1.4)); }).join("") + ell(3.8, 3.8, 3.4, 1.4, 20), "nf");
  ln(items[3].p, seg(at(0, 0, 1.6), at(1.6, -9, 1.6)) + seg(at(0, 0, 1.6), at(-11, -5, 1.6)) + ell(0, 0, 1, 1.6, 12), "nf sil");
  turned(items[4].p, CX, CY, [[R - 1, 0], [R - 1, 2]]);
  ln(items[4].p, ell(0, 0, R - 4, 2, 56) + open(Array.from({ length: 9 }, (_, k) => { const a = rad(200 + k * 6); return at(13 * Math.cos(a), 13 * Math.sin(a), 2); })));

  // where each layer stands for a set of gaps
  const stand = (gaps) => { let z = BASE; return TH.map((h, k) => { const at0 = z; z += h + (gaps[k] ?? 0); return at0; }); };
  const REST = stand(GAP0);
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const l of items) {
      const z = tval(l.y, now);
      if (z !== l.last) { l.last = z; l.p.setAttribute("transform", `translate(0 ${(P(0, 0, z)[1] - o0[1]).toFixed(2)})`); if (l.k === N - 1) axis.setAttribute("d", seg(P(CX, CY, BASE), P(CX, CY, z + 9))); }
      if (!tdone(l.y, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);
  REST.forEach((z, k) => { items[k].y = tween(z); });

  const mids = REST.map((z, k) => P(CX, CY, z + TH[k] / 2 + (k === 0 ? -4 : k === N - 1 ? 3 : 0))[1]), mx = P(CX, CY, 0)[0];
  function hit([sx, sy]) {
    if (Math.abs(sx - mx) > 60 || sy < mids[N - 1] - 45 || sy > mids[0] + 45) return -1;
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m - sy) < Math.abs(mids[best] - sy)) best = k; });
    return best;
  }
  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    // the gap k lies between layers k and k + 1: full beside the picked layer, less farther off
    const z = a < 0 ? REST : stand(GAP0.map((_, k) => { const d = k < a ? a - 1 - k : k - a; return d === 0 ? wide : d === 1 ? wide * 0.62 : wide * 0.4; }));
    items.forEach((l, k) => {
      tset(l.y, z[k], now, from < 0 ? 0 : Math.abs(k - from) * 45);
      l.p.querySelectorAll(".sil").forEach((e) => e.classList.toggle("hi", k === (a < 0 ? DIAL : a)));
    });
    read.textContent = a < 0 ? "rest" : `${a + 1} · ${Math.round(wide)} mm`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "watchrepair",
  means: "A watch repair bench: the pocket watch taken apart over it opens wide around the layer under the pointer.",
  rules: [1, 2, 3, 5],
  range: [12, 18, 19],
  tour: [[202, 142], [202, 102], [202, 176], null],
  mount,
});
