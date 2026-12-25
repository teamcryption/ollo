/**
 * Cruise deck: a liner's hull with a pointed bow and portholes, a pool sunk
 * in its deck, the bridge house with a banded funnel, and a row of loungers
 * along the rail. The pointer picks a lounger by where it stands along the
 * deck: its backrest unfolds upright, the loungers beside it rise a little,
 * later. At rest the backs sit at uneven angles and one is bright. The slider
 * is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is the nearest
 * lounger's rest centre on screen, which never moves.
 */
const {
  Cam, circ, fillet, fit, facing, hull, poly, prism, proj, rad, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZD = 14, N = 4, LX = [8, 24, 40, 56], REST = [12, 48, 0, 24], FAV = 1, L = 13, HY = 35;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const oval = (x, y, a, b, n = 32) => { const o = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; o.push({ u: x + a * Math.cos(t), v: y + b * Math.sin(t), nu: Math.cos(t) / a, nv: Math.sin(t) / b }); } return o; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[0, 0, 0], [138, 25, 0], [0, 50, 0], [100, 50, 0], [100, 0, 0], [92, 25, 52]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const deck = fillet([[0, 2], [96, 0], [138, 25], [96, 50], [0, 48]], [12, 40, 5, 40, 12], 6);
  const foot = fillet([[8, 9], [96, 7], [126, 25], [96, 43], [8, 41]], [9, 30, 5, 30, 9], 6);
  const inset = fillet([[3, 5], [95, 3.2], [132, 25], [95, 46.8], [3, 45]], [10, 36, 4, 36, 10], 6);
  const W = (pts, z) => pts.map(([x, y]) => P(x, y, z));
  mk("path", { class: "sil", d: poly(hull(W(foot, 0).concat(W(deck, ZD)))) }, g);
  mk("path", { class: "nf lo", d: poly(W(inset, ZD)) }, g);
  // portholes along the near side
  let ports = "";
  for (let x = 14; x < 96; x += 10) { const o = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; o.push(P(x + 1.6 * Math.cos(a), 47, 8 + 1.6 * Math.sin(a))); } ports += poly(o); }
  mk("path", { class: "nf lo", d: ports }, g);
  // the pool, sunk in the deck, and its ladder
  const [po, pi] = rings(14, 8, 50, 28, 4, 2);
  mk("path", { d: poly(ringAt(P, po, ZD)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, pi, ZD - 0.01)) + seg(P(20, 28, ZD - 2), P(20, 28, ZD)) + seg(P(24, 28, ZD - 2), P(24, 28, ZD)) }, g);
  // the bridge house and its funnel
  box(72, 8, 112, 42, ZD, ZD + 11, 4, 1.4);
  let wins = "";
  for (let y = 12; y < 40; y += 6) wins += seg(P(112, y, ZD + 7), P(112, y + 3, ZD + 7));
  mk("path", { class: "nf lo", d: wins }, g);
  put(solid(g), prism(P, front, oval(90, 25, 9, 6), oval(90, 25, 8, 5), ZD + 11, ZD + 38));
  mk("path", { class: "nf lo", d: poly(ringAt(P, oval(90, 25, 9, 6), ZD + 31).filter((_, i) => i < 17)) }, g);

  const items = LX.map((x, k) => {
    const grp = mk("g", {}, g), back = mk("path", { class: "sil" }, grp);
    const bs = solid(grp), [o, i] = rings(x, HY, x + 11, HY + 11, 1.6, 0.9);
    put(bs, prism(P, front, o, i, ZD, ZD + 3));
    return { k, x, back, a: tween(REST[k]), last: NaN };
  });

  function draw(it, deg) {
    if (deg === it.last) return;
    it.last = deg;
    const c = Math.cos(rad(deg)) * L, s = Math.sin(rad(deg)) * L, z = ZD + 3;
    const pts = [[it.x, HY + 0.5, z], [it.x + 11, HY + 0.5, z], [it.x + 11, HY + 0.5 - c, z + s + 1.2], [it.x, HY + 0.5 - c, z + s + 1.2]];
    it.back.setAttribute("d", poly(fillet(pts.map((p) => P(...p)), [0.5, 0.5, 1.5, 1.5])));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.a, now)); if (!tdone(it.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x + 5.5, HY + 5, ZD + 3));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 22 && Math.abs(mids[best][1] - sy) < 40 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), v = a < 0 ? REST[k] : dd === 0 ? 72 : dd === 1 ? 30 : 0;
      tset(it.a, v, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.back.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "chair " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cruisedeck",
  means: "A cruise ship's deck with a pool and funnel: the lounger under the pointer unfolds its back, its neighbours rise a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[88, 104], [149, 135], [180, 150], null],
  mount,
});
