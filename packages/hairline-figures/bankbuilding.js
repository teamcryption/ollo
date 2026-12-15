/**
 * Bank building: a temple-fronted bank, three steps all round, six round
 * columns across the porch, the hall with its door behind them, and a gabled
 * roof with a pediment. The pointer picks a column by its resting place: the
 * roof goes up, and every column as far as that one rises to carry it, one
 * after another, while the rest sink into the porch and show the door. At
 * rest all six stand under the roof, one bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle).
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, STEP = 15.6, CX = 7, CY = 47, R = 4.1, FLOOR = 12, H = 36, UP = 15, LOW = 3, FAV = 3;
const RX0 = -1, RX1 = 93, RY0 = -1, RY1 = 54, MID = 46, RISE = 19, ENT = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.98);
  fit(C, [[-10, -8, 0], [102, 68, 0], [102, -8, 0], [-10, 68, 0], [MID, RY0, FLOOR + H + UP + ENT + RISE], [RX0, RY0, FLOOR + H + UP + ENT]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1.4) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(par);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const pane = (y, x0, z0, x1, z1) => poly(fillet([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [0.8, 0.8, 0.8, 0.8], 3).map(([x, z]) => P(x, y, z)));
  const disc = (x, r) => circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + CY }));

  // three steps, then the hall with its double door and two tall windows
  box(g, -10, -8, 102, 68, 0, 4);
  box(g, -6, -5, 98, 62, 4, 8);
  box(g, -2, -2, 94, 56, 8, FLOOR);
  const hall = box(g, 4, 2, 88, 34, FLOOR, FLOOR + H);
  mk("path", { class: "nf lo", d: pane(34, 36, FLOOR, 56, FLOOR + 27) + seg(P(46, 34, FLOOR), P(46, 34, FLOOR + 27)) + pane(34, 12, FLOOR + 9, 25, FLOOR + 27) + pane(34, 67, FLOOR + 9, 80, FLOOR + 27) }, hall.g);
  mk("path", { class: "nf lo", d: [8, 20].map((y) => poly(fillet([[y, 21], [y + 7, 21], [y + 7, 40], [y, 40]], [0.8, 0.8, 0.8, 0.8], 3).map(([v, z]) => P(88, v, z)))).join("") }, hall.g);

  // a column: a plinth, a shaft with two flutes, a capital that rides on top
  const cols = [];
  for (let k = 0; k < N; k++) {
    const x = CX + k * STEP, grp = mk("g", {}, g);
    put(solid(grp), prism(P, front, disc(x, R + 1.5), disc(x, R + 0.6), FLOOR, FLOOR + 1.6));
    cols.push({
      k, x, shaft: mk("path", { class: "sil" }, grp), fl: mk("path", { class: "nf lo" }, grp),
      cap: mk("path", { class: "sil" }, grp), ring: mk("path", { class: "nf lo" }, grp), z: tween(H), last: NaN,
    });
  }
  function drawCol(c, h) {
    if (h === c.last) return;
    c.last = h;
    const lo = FLOOR + 1.6, hi = FLOOR + h;
    c.shaft.setAttribute("d", poly(hull(ringAt(P, disc(c.x, R), lo).concat(ringAt(P, disc(c.x, R - 0.5), hi - 1)))));
    const flute = (a) => seg(P(c.x + R * Math.cos(a), CY + R * Math.sin(a), lo + 1), P(c.x + (R - 0.5) * Math.cos(a), CY + (R - 0.5) * Math.sin(a), hi - 2));
    c.fl.setAttribute("d", h > 10 ? flute(0.35) + flute(1.2) : "");
    c.cap.setAttribute("d", poly(hull(ringAt(P, disc(c.x, R), hi - 3).concat(ringAt(P, disc(c.x, R + 1.5), hi - 1.4), ringAt(P, disc(c.x, R + 1.5), hi)))));
    c.ring.setAttribute("d", poly(ringAt(P, disc(c.x, R + 0.4), hi)));
  }

  // the roof: the beam the columns carry, the gable on it, the pediment's panel
  const roof = mk("g", {}, g), beam = solid(roof), gable = solid(roof), lift = tween(H);
  let roofLast = NaN;
  function drawRoof(h) {
    if (h === roofLast) return;
    roofLast = h;
    const z = FLOOR + h, e = z + ENT, [o, i] = rings(RX0, RY0, RX1, RY1, 1.6, 1);
    put(beam, prism(P, front, o, i, z, e));
    const tri = (y, m) => fillet([[RX0 - 2 + m * 2.9, e + m * 0.55], [RX1 + 2 - m * 2.9, e + m * 0.55], [MID, e + RISE - m * 1.2]], [1, 1, 1.6], 4).map(([x, zz]) => P(x, y, zz));
    put(gable, {
      sil: poly(hull(tri(RY0 - 2, 0).concat(tri(RY1 + 2, 0)))),
      crease: poly(tri(RY1 + 2, 3)) + open([P(RX1 + 1, RY1 + 2, e + 0.8), P(MID, RY1 + 2, e + RISE - 0.6), P(MID, RY0 - 2, e + RISE - 0.6)]),
    });
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(lift, now);
    for (const c of cols) { drawCol(c, tval(c.z, now)); if (!tdone(c.z, now)) moving = true; }
    drawRoof(tval(lift, now));
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the resting column nearest the pointer's screen x
  const mids = cols.map((c) => P(c.x, CY, FLOOR + H / 2));
  function hit([sx, sy]) {
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m[0] - sx) < Math.abs(mids[best][0] - sx)) best = k; });
    return Math.abs(mids[best][0] - sx) < 60 && Math.abs(mids[best][1] - sy) < 110 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cols.forEach((c, k) => {
      tset(c.z, a < 0 ? H : k <= a ? H + UP : LOW + 2, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      const on = k === (a < 0 ? FAV : a);
      c.shaft.classList.toggle("hi", on);
      c.cap.classList.toggle("hi", on);
    });
    tset(lift, a < 0 ? H : H + UP, now, 0);
    read.textContent = a < 0 ? "rest" : a + 1 + " of " + N;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bankbuilding",
  means: "A bank with steps, columns and a pediment: columns rise in turn as far as the pointer to carry the lifted roof.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[120, 150], [180, 185], [225, 205], null],
  mount,
});
