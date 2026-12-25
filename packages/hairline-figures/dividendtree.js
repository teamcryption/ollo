/**
 * Dividend tree: a potted tree on a board, its branches ending in coins
 * instead of leaves, and a shallow tray in front already holding a few.
 * The pointer picks a coin: it falls from its branch into the tray, and the
 * coins beside it swell, staggered from it, ripening. At rest the coins hang
 * at uneven sizes and one is bright. The slider is the stagger.
 *
 * The pattern: one of many at different heights; the pick is the coin whose
 * resting place on screen is nearest the pointer.
 */
const {
  Cam, circ, facing, fit, lerp, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOPZ = 38, TX = 18, TY = 18;
const TIPS = [[4, 14, 48], [12, 4, 56], [26, 6, 52], [6, 28, 42], [20, 18, 62], [32, 18, 46], [18, 32, 50]];
const RR = [4.4, 5.2, 4.6, 5.4, 4.2, 5.6, 4.8], FAV = 5, SWELL = 6.6;
const LAND = [[52, 36], [56, 40], [48, 41], [52, 45], [57, 34], [47, 35], [55, 45]];
const disc = (cx, cy, r) => circ(r, 20).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-4, -4, -4], [64, 52, -4], [64, -4, -4], [-4, 52, -4], [20, 18, 64], [12, 4, 58]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(-4, -4, 64, 52, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, -4, 0));
  // the pot: a body and a rim, then the trunk, then the branches out to the coins
  put(solid(g), prism(P, front, disc(TX, TY, 9), disc(TX, TY, 7.8), 0, 16));
  put(solid(g), prism(P, front, disc(TX, TY, 10.4), disc(TX, TY, 9), 16, 20));
  put(solid(g), prism(P, front, disc(TX, TY, 2.8), disc(TX, TY, 2), 20, TOPZ));
  const fork = [[TX, TY, TOPZ], [TX - 4, TY + 2, TOPZ + 6], [TX + 3, TY - 3, TOPZ + 8]];
  let bd = seg(P(...fork[0]), P(...fork[1])) + seg(P(...fork[0]), P(...fork[2]));
  TIPS.forEach((t, k) => { const f = fork[k % 3 === 0 ? 1 : k % 3 === 1 ? 2 : 0]; bd += seg(P(...f), P(t[0], t[1], t[2])); });
  mk("path", { class: "nf", d: bd }, g);

  // the tray, with three coins already in it
  const [tr, ti] = rings(40, 28, 61, 50, 4, 1.2);
  put(solid(g), prism(P, front, tr, ti, 0, 3));
  [[46, 46, 3], [50, 47, 3], [48, 46.5, 4.4]].forEach(([x, y, z]) => put(solid(g), prism(P, front, disc(x, y, 3.6), disc(x, y, 2.8), z, z + 1.4)));

  const coins = TIPS.map((t, k) => ({ k, t, el: solid(g), u: tween(0), r: tween(RR[k]), last: "" }));

  function pos(c, u) {
    const [x, y] = LAND[c.k], e = u * u;
    return [lerp(c.t[0], x, u), lerp(c.t[1], y, u), lerp(c.t[2], 4.4 + 1.4, e)];
  }
  function draw(c, u, r) {
    const key = u.toFixed(3) + "," + r.toFixed(2);
    if (key === c.last) return;
    c.last = key;
    const [x, y, z] = pos(c, u);
    put(c.el, prism(P, front, disc(x, y, r), disc(x, y, Math.max(0.6, r - 0.9)), z, z + 1.4));
  }

  let painted = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of coins) { draw(c, tval(c.u, now), tval(c.r, now)); if (!tdone(c.u, now) || !tdone(c.r, now)) moving = true; }
    // a falling coin passes in front of the tray's rim: paint coins far to near
    const order = coins.slice().sort((a, b) => { const p = pos(a, tval(a.u, now)), q = pos(b, tval(b.u, now)); return p[0] + p[1] - q[0] - q[1]; });
    const key = order.map((c) => c.k).join();
    if (key !== painted) { painted = key; for (const c of order) g.appendChild(c.el.g); }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the coin whose resting place on screen is nearest the pointer
  const rest = TIPS.map((t) => P(t[0], t[1], t[2]));
  function hit([sx, sy]) {
    let best = -1, bd2 = Infinity;
    rest.forEach((m, k) => { const d = Math.hypot(m[0] - sx, m[1] - sy); if (d < bd2) { bd2 = d; best = k; } });
    return bd2 < 22 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    const sa = a >= 0 ? rest[a] : null;
    coins.forEach((c, k) => {
      const d = sa ? Math.hypot(rest[k][0] - sa[0], rest[k][1] - sa[1]) : 0;
      const delay = sa ? Math.min(d, 120) / 40 * stag : 0;
      tset(c.u, k === a ? 1 : 0, now, 0);
      tset(c.r, a < 0 || k === a ? RR[k] : d < 70 ? SWELL : RR[k] + 0.6, now, delay);
      c.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "coin " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "dividendtree",
  means: "A potted tree with coins for leaves: the coin under the pointer drops into the tray, the coins near it swell.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[160, 80], [230, 100], [200, 70], null],
  mount,
});
