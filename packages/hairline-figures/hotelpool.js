/**
 * Hotel pool terrace: a deck with a rounded pool and its ladder in front,
 * and along the back a row of four sun loungers, each with a parasol on a
 * weighted foot. The pointer picks a parasol by where it stands: its canopy
 * opens wide, the parasols beside it open half way, staggered from it, the
 * rest stay furled. At rest one parasol is open, bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a single row (riffle).
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rad, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, STEP = 38, X0 = 10, PY = 6, PZ = 40, L = 19, FAV = 2, SHUT = 8, OPENA = 76;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-8, -16, -4], [162, -16, -4], [-8, 112, -4], [162, 112, -4], [X0 + 28, PY, PZ + 2], [X0 + 3 * STEP + 28, PY, PZ + 2], [X0 + 28 - L, PY - L, PZ]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };

  box(-8, -16, 162, 112, -4, 0, 8, 2);
  // the pool: a rim, the water line below it, a ladder at its far edge
  mk("path", { d: poly(ringAt(P, rrect(14, 56, 148, 104, 14, 10), 0)), class: "nf" }, g);
  mk("path", { d: poly(ringAt(P, rrect(18, 60, 144, 100, 11, 10), 0)) + poly(ringAt(P, rrect(18, 60, 144, 100, 11, 10), -3)), class: "nf lo" }, g);
  for (const x of [112, 120]) mk("path", { d: open([P(x, 60, -3), P(x, 60, 6), P(x, 54, 9), P(x, 51, 6), P(x, 51, 0)]), class: "nf" }, g);
  mk("path", { d: seg(P(112, 60, 0), P(120, 60, 0)) + seg(P(112, 60, -2), P(120, 60, -2)), class: "nf lo" }, g);

  const items = [];
  for (let k = 0; k < N; k++) {
    const x = X0 + k * STEP, px = x + 28;
    const pg = mk("g", {}, g);
    { const [a, i] = rings(px - 4, PY - 4, px + 4, PY + 4, 4, 1.5); put(solid(pg), prism(P, front, a, i, 0, 2.5)); }
    { const [a, i] = rings(px - 0.8, PY - 0.8, px + 0.8, PY + 0.8, 0.8, 0.3); put(solid(pg), prism(P, front, a, i, 2.5, PZ + 2)); }
    const can = mk("path", { class: "sil" }, pg), ribs = mk("path", { class: "nf lo" }, pg);
    // the lounger: a low frame, a cushion, a raised back
    box(x, 14, x + 16, 48, 0, 6, 2, 1);
    box(x + 1, 22, x + 15, 47, 6, 8, 2, 1);
    mk("path", { d: poly(hull([P(x + 1, 22, 6), P(x + 15, 22, 6), P(x + 15, 14, 20), P(x + 1, 14, 20), P(x + 1, 17, 6), P(x + 15, 17, 6), P(x + 15, 12, 19), P(x + 1, 12, 19)])) }, g);
    mk("path", { d: seg(P(x + 3, 21, 8.5), P(x + 13, 21, 8.5)), class: "nf lo" }, g);
    items.push({ k, px, can, ribs, a: tween(k === FAV ? OPENA : SHUT), last: NaN });
  }

  function draw(it, ang) {
    if (ang === it.last) return;
    it.last = ang;
    const r = L * Math.sin(rad(ang)), h = L * Math.cos(rad(ang)), ring = disc(it.px, PY, Math.max(r, 0.9), 24);
    const apex = P(it.px, PY, PZ + 2), edge = ringAt(P, ring, PZ + 2 - h);
    it.can.setAttribute("d", poly(hull(edge.concat([apex]))));
    let d = "";
    for (let j = 0; j < 24; j += 4) if (front(ring[j]) || h > 10) d += seg(apex, edge[j]);
    it.ribs.setAttribute("d", d);
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.a, now)); if (!tdone(it.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.px, PY, PZ - 6));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 26 && Math.abs(mids[best][1] - sy) < 60 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), ang = a < 0 ? (k === FAV ? OPENA : SHUT) : dd === 0 ? OPENA : dd === 1 ? 40 : SHUT;
      tset(it.a, ang, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.can.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : (a + 1) + " · " + clamp(OPENA, 0, 90) + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelpool",
  means: "A hotel pool terrace with loungers: the parasol under the pointer opens wide and its neighbours open half way.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[253, 102], [303, 127], [353, 152], null],
  mount,
});
