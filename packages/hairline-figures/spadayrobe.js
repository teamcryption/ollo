/**
 * Spa day: a wooden lounge deck with four padded recliners in a row, a
 * rolled towel at each foot, and a tea station at the end with a teapot and
 * two cups. The pointer picks a recliner by where it is along the row: its
 * backrest tilts back nearly flat, and the backrests beside it ease down a
 * little, staggered from it. At rest the backrests stand at different
 * angles, one bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), hit by each recliner's
 * rest centre on screen.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, STEP = 34, HW = 11, HY = 18, HZ = 10, BL = 30, TH = 3.5, FAV = 2, FLAT = 5;
const REST = [42, 58, 72, 50];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.55);
  fit(C, [[-18, -28, -4], [170, -28, -4], [-18, 68, -4], [170, 68, -4], [0, -10, 44], [102, -10, 44]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const deck = solid(g);
  put(deck, prism(P, front, ...rings(-18, -28, 170, 68, 7, 2.2), -4, 0));
  const planks = [];
  for (let y = -14; y < 64; y += 14) planks.push(poly([P(-12, y, 0), P(164, y, 0)]).replace("Z", ""));
  mk("path", { class: "nf lo", d: planks.join("") }, deck.g);

  const loungers = [];
  for (let k = 0; k < N; k++) {
    const x = k * STEP, grp = mk("g", {}, g);
    for (const [lx, ly] of [[x - HW + 2, -10], [x + HW - 2, -10]]) put(solid(grp), prism(P, front, ...rings(lx - 1.4, ly - 1.4, lx + 1.4, ly + 1.4, 0.8, 0.4), 0, 6));
    for (const [lx, ly] of [[x - HW + 2, 56], [x + HW - 2, 56]]) put(solid(grp), prism(P, front, ...rings(lx - 1.4, ly - 1.4, lx + 1.4, ly + 1.4, 0.8, 0.4), 0, 6));
    put(solid(grp), prism(P, front, ...rings(x - HW, -12, x + HW, 58, 2.5, 1.2), 6, HZ));
    const back = solid(grp);
    const cush = solid(grp);
    put(cush, prism(P, front, ...rings(x - HW + 0.5, HY + 0.5, x + HW - 0.5, 57, 3, 1.4), HZ, HZ + 4));
    put(solid(grp), prism(P, front, ...rings(x - HW + 2, 46, x + HW - 2, 54, 3.5, 1.2), HZ + 4, HZ + 9));
    loungers.push({ k, x, back, a: tween(REST[k]), last: NaN });
  }

  // the tea station: a round table, a teapot, two cups
  const tx = 152, ty = 22;
  put(solid(g), prism(P, front, disc(tx, ty, 6), disc(tx, ty, 5), 0, 1.5));
  put(solid(g), prism(P, front, disc(tx, ty, 1.6, 12), null, 1.5, 24));
  put(solid(g), prism(P, front, disc(tx, ty, 13, 40), disc(tx, ty, 11.6, 40), 24, 26));
  const pot = [];
  for (const [r, z] of [[4, 26], [6, 29], [5.5, 33], [3, 35.5]]) pot.push(...ringAt(P, disc(tx - 3, ty - 3, r, 20), z));
  mk("path", { class: "sil", d: poly(hull(pot)) + poly(hull(ringAt(P, disc(tx + 3, ty - 3, 1.6, 10), 28).concat(ringAt(P, disc(tx + 7, ty - 3, 0.8, 10), 34)))) }, g);
  put(solid(g), prism(P, front, disc(tx + 4, ty + 5, 2.6, 16), disc(tx + 4, ty + 5, 2, 16), 26, 29.5));
  put(solid(g), prism(P, front, disc(tx - 5, ty + 7, 2.6, 16), disc(tx - 5, ty + 7, 2, 16), 26, 29.5));

  // a backrest: a padded plate hinged at the head of the seat, tilted by a
  const plate = (x, a, off, inset) => {
    const c = Math.cos(a), s = Math.sin(a);
    return rrect(inset, -HW + 0.5 + inset, BL - inset, HW - 0.5 - inset, 3 - inset, 4).map((q) => P(x + q.v, HY - q.u * c + off * s, HZ + q.u * s + off * c));
  };
  function draw(l, deg) {
    if (deg === l.last) return;
    l.last = deg;
    const a = (deg * Math.PI) / 180;
    l.back.sil.setAttribute("d", poly(hull(plate(l.x, a, 0, 0).concat(plate(l.x, a, TH, 0)))));
    l.back.cr.setAttribute("d", poly(plate(l.x, a, TH, 1.4)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const l of loungers) { draw(l, tval(l.a, now)); if (!tdone(l.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = loungers.map((l) => P(l.x, 22, HZ));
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
    loungers.forEach((l, k) => {
      const dd = Math.abs(k - a), deg = a < 0 ? REST[k] : dd === 0 ? FLAT : dd === 1 ? 16 : dd === 2 ? Math.min(REST[k], 36) : REST[k];
      tset(l.a, deg, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      l.back.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + " · " + FLAT + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "spadayrobe",
  means: "A spa lounge deck with four recliners and a tea station: the recliner under the pointer tilts back flat, its neighbours a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[115, 124], [152, 142], [226, 180], null],
  mount,
});
