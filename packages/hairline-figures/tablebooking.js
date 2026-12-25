/**
 * Table booking: a restaurant floor with six round pedestal tables in two
 * rows, two chairs at each, and a host's lectern at the front corner. The
 * pointer books the table under it: a reserved tent card stands up on its
 * top and its chairs pull out for the guests, and the chairs of the tables
 * round it ease out a little, staggered by distance. At rest one table is
 * booked, bright. The slider is the stagger.
 *
 * The pattern: one of many on a grid (terrain's pick on a plane through the
 * table tops, which all stand at one height).
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const COLS = 3, ROWS = 2, SX = 50, SY = 56, TR = 12, TZ = 27, PULL = 12, FAV = 4;
const REST = [1, 3, 0, 2, PULL, 1];
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-40, -32, 0], [126, -32, 0], [-40, 86, 0], [126, 86, 0], [0, -30, 32], [100, -30, 32], [-22, 64, 46]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-40, -32, 126, 86, 8, 2.2), -4, 0));

  const tables = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = tables.length, x = c * SX, y = r * SY, grp = mk("g", {}, g);
    const far = mk("g", {}, grp), mid = mk("g", {}, grp), near = mk("g", {}, grp);
    put(solid(mid), prism(P, front, disc(x, y, 6), disc(x, y, 5), 0, 1.5));
    put(solid(mid), prism(P, front, disc(x, y, 1.6, 14), null, 1.5, TZ));
    const top = solid(mid);
    put(top, prism(P, front, disc(x, y, TR, 40), disc(x, y, TR - 1.4, 40), TZ, TZ + 2));
    const tent = solid(mid);
    tables.push({ i, r, c, x, y, far, near, top, tent, p: tween(REST[i]), h: tween(i === FAV ? 7 : 0), last: "" });
  }

  // the host's lectern: a tapered stand under a sloping lid
  const lx = -22, ly = 64;
  const foot = rrect(lx - 6, ly - 5, lx + 6, ly + 5, 2, 6), topR = rrect(lx - 8, ly - 7, lx + 8, ly + 7, 2.5, 6);
  const stand = solid(g);
  stand.sil.setAttribute("d", poly(hull(ringAt(P, foot, 0).concat(ringAt(P, topR, 38)))));
  stand.cr.setAttribute("d", poly(ringAt(P, rrect(lx - 9, ly - 6, lx + 9, ly + 6, 2, 6), 1.5)));
  const lid = (z) => rrect(lx - 9, ly - 8, lx + 9, ly + 8, 2, 6).map((q) => P(lx + q.u - lx, q.v, z + (ly - q.v) * 0.35));
  const lidS = solid(g);
  lidS.sil.setAttribute("d", poly(hull(lid(39).concat(lid(41)))));
  lidS.cr.setAttribute("d", poly(lid(41).map((p, k, a) => p)) + seg(P(lx, ly - 7, 41 + 7 * 0.35), P(lx, ly + 7, 41 - 7 * 0.35)));

  function chair(parent, x, y, side, d) {
    const cy = y + side * d, b0 = cy + side * 5, b1 = cy + side * 6.6;
    const post = () => put(solid(parent), prism(P, front, disc(x, cy, 1.2, 12), null, 0, 13));
    const seat = () => put(solid(parent), prism(P, front, ...rings(x - 5.5, cy - 5, x + 5.5, cy + 5, 2, 1), 13, 15.5));
    const back = () => put(solid(parent), prism(P, front, ...rings(x - 5.5, Math.min(b0, b1), x + 5.5, Math.max(b0, b1), 0.8, 0.4), 15.5, 30));
    if (side < 0) { back(); post(); seat(); } else { post(); seat(); back(); }
  }
  function draw(t, p, h) {
    const key = p.toFixed(3) + "|" + h.toFixed(3);
    if (key === t.last) return;
    t.last = key;
    t.far.replaceChildren(); t.near.replaceChildren();
    chair(t.far, t.x, t.y, -1, 17 + p);
    chair(t.near, t.x, t.y, 1, 17 + p);
    if (h < 0.4) { t.tent.sil.setAttribute("d", ""); t.tent.cr.setAttribute("d", ""); return; }
    const z = TZ + 2, pts = [];
    for (const dx of [-4, 4]) pts.push(P(t.x + dx, t.y - 3, z), P(t.x + dx, t.y + 3, z), P(t.x + dx, t.y, z + h));
    t.tent.sil.setAttribute("d", poly(hull(pts)));
    t.tent.cr.setAttribute("d", seg(P(t.x - 4, t.y, z + h), P(t.x + 4, t.y, z + h)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of tables) { draw(t, tval(t.p, now), tval(t.h, now)); if (!tdone(t.p, now) || !tdone(t.h, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, fr = tables[from];
    act = a;
    const sel = a < 0 ? FAV : a;
    for (const t of tables) {
      const dd = a < 0 ? 0 : Math.hypot(t.r - tables[a].r, t.c - tables[a].c);
      const p = a < 0 ? REST[t.i] : dd === 0 ? PULL : dd < 1.5 ? 4 : 0;
      const delay = fr ? Math.hypot(t.r - fr.r, t.c - fr.c) * stag : 0;
      tset(t.p, p, now, delay);
      tset(t.h, t.i === sel ? 7 : 0, now, delay);
      t.top.sil.classList.toggle("hi", t.i === sel);
      t.tent.sil.classList.toggle("hi", t.i === sel);
    }
    read.textContent = a < 0 ? "rest" : "table " + (a + 1);
    B.wake();
  }
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ);
    let best = -1, bd = 24;
    for (const t of tables) { const d = Math.hypot(x - t.x, y - t.y); if (d < bd) { bd = d; best = t.i; } }
    return best;
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "tablebooking",
  means: "A restaurant floor with a host's lectern: the table under the pointer is booked, its card stands up and its chairs pull out.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[124, 131], [236, 127], [230, 184], null],
  mount,
});
