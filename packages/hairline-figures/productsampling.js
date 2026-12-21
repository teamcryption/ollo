/**
 * Sampling stand: a small promo counter with a panel on its front, a parasol
 * on a pole behind it, and a row of tasting cups along its top. The pointer
 * is a passer-by: the cup nearest it slides forward to the counter's edge,
 * its neighbours come part of the way, staggered from it. At rest one cup is
 * already offered, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (cloches), picked by screen x of
 * each cup's rest centre.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, CW = 72, CD = 22, CH = 34, STEP = 13.5, X0 = 9, FAV = 3;
const Y_REST = 6, Y_ON = 18, Y_NEAR = 12, Y_FAV = 15;
const PX = CW / 2, PY = -8, RIM = 80, APEX = 98, PR = 42;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-3, -3, 0], [CW + 3, CD + 3, 0], [CW + 3, -3, 0], [-3, CD + 3, 0], [PX - PR, PY, RIM], [PX + PR, PY, RIM], [PX, PY - PR, RIM], [PX, PY + PR, RIM], [PX, PY, APEX]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // pole behind the counter
  put(solid(g), prism(P, front, disc(PX, PY, 1.3, 12), null, 0, APEX - 4));
  put(solid(g), prism(P, front, disc(PX, PY, 6), disc(PX, PY, 5), 0, 1.4));
  // counter body, its front panel, plinth line, then the overhanging top
  const [br, bi] = rings(0, 0, CW, CD, 3, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, CH));
  const face = (x0, x1, z0, z1) => [P(x0, CD, z0), P(x1, CD, z0), P(x1, CD, z1), P(x0, CD, z1)];
  mk("path", { class: "lo", d: poly(face(8, CW - 8, 9, 27)) }, g);
  mk("path", { class: "nf lo", d: seg(P(3, CD, 4), P(CW - 3, CD, 4)) }, g);
  const [tr, ti] = rings(-3, -3, CW + 3, CD + 3, 4, 1.4);
  put(solid(g), prism(P, front, tr, ti, CH, CH + 3));
  const TOP = CH + 3;

  const items = [];
  for (let k = 0; k < N; k++) {
    const x = X0 + k * STEP, grp = mk("g", {}, g);
    const body = mk("path", { class: "sil" }, grp), rim = mk("path", { class: "nf lo" }, grp), drink = mk("path", { class: "nf lo" }, grp);
    items.push({ k, x, body, rim, drink, y: tween(k === FAV ? Y_FAV : Y_REST), last: NaN });
  }

  function draw(it, y) {
    if (y === it.last) return;
    it.last = y;
    const foot = ringAt(P, disc(it.x, y, 3.3), TOP), top = ringAt(P, disc(it.x, y, 4.6), TOP + 10);
    it.body.setAttribute("d", poly(hull(foot.concat(top))));
    it.rim.setAttribute("d", poly(top));
    it.drink.setAttribute("d", open(ringAt(P, run(disc(it.x, y, 4.1), front), TOP + 7.5)));
  }

  // the parasol: canopy over everything, its front ribs and scalloped edge
  const ring = disc(PX, PY, PR, 16), apex = P(PX, PY, APEX);
  const rim = ringAt(P, ring, RIM);
  mk("path", { class: "sil", d: poly(hull(rim.concat([apex]))) }, g);
  const ribs = ring.filter(front).map((q) => seg(apex, P(q.u, q.v, RIM))).join("");
  mk("path", { class: "nf lo", d: ribs }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(disc(PX, PY, PR - 2, 16), front), RIM + 1.2)) }, g);
  put(solid(g), prism(P, front, disc(PX, PY, 1.8, 12), null, APEX - 1, APEX + 3));

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.y, now)); if (!tdone(it.y, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x, Y_REST, TOP + 5));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 24 && Math.abs(mids[best][1] - sy) < 50 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), y = a < 0 ? (k === FAV ? Y_FAV : Y_REST) : dd === 0 ? Y_ON : dd === 1 ? Y_NEAR : Y_REST;
      tset(it.y, y, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.body.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "cup " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "productsampling",
  means: "A sampling stand under a parasol: the cup nearest the pointer slides forward to the edge, its neighbours part of the way.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[165, 136], [202, 154], [230, 170], null],
  mount,
});
