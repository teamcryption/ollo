/**
 * Restaurant kitchen line: a range of stoves along the back wall with oven
 * doors, burners, pots and a hood, and before it the pass, a long counter
 * under a gantry of heat lamps with a plate under each lamp. The pointer
 * picks a plate by where it stands: it slides out across the pass toward the
 * dining room, and the plates beside it follow a little, staggered from it.
 * At rest one plate is half out, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by screen x.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const W3 = (pts) => pts.map((q) => P(...q));
  const soft = (pts, r) => fillet(pts, pts.map(() => r), 3);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rod = (p, pts, cls = "nf") => line(p, open(W3(pts)), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (p, x, y, r, z0, z1, b = 0.7) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const s = solid(g), b = 0.9, i = T - b;
  put(s, {
    sil: poly(soft(W3([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]]), 2.4)),
    crease: open(fillet(W3([[W - b, b - T, H], [W - b, i - T, H], [i - T, i - T, H], [i - T, D - b, H], [b - T, D - b, H]]), [0, 2, 2, 2, 0], 3)),
  });
  return { C, P, front, g, W3, line, rod, box, fy, disc, cyl };
}

const W = 130, D = 96, H = 78, N = 5, PZ = 34, PY = 62, OUT = 20, FAV = 2, PR = 8;
const XS = [24, 45, 66, 87, 108], REST = [2, 0, 9, 3, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const { P, front, g, line, rod, box, fy, disc, cyl } = kit(svg, 1.62, W, D, H);

  // the hood on the back wall, the range under it: oven doors, burners, pots
  box(g, 8, 0, 122, 24, 60, 68, 2, 1);
  box(g, 8, 0, 122, 28, 0, 32, 2, 1.2);
  for (const x of [12, 50, 88]) { line(g, fy(28, x, 6, x + 30, 24, 1.4), ""); rod(g, [[x + 4, 28, 22], [x + 26, 28, 22]]); }
  for (const x of [24, 64, 104]) for (const y of [8, 20]) line(g, poly(ringAt(P, disc(x, y, 5), 32)));
  cyl(g, 24, 9, 7, 32, 42); cyl(g, 64, 20, 6, 32, 38); cyl(g, 104, 9, 5.5, 32, 40);
  rod(g, [[64, 26, 37], [64, 33, 37]], "");

  // the pass, then the plates, then the lamp gantry over them
  for (const [x, y] of [[9, 53], [123, 53]]) box(g, x - 1.5, y - 1.5, x + 1.5, y + 1.5, 0, PZ - 3, 0.8, 0.4);
  box(g, 6, 50, 126, 90, 8, 10, 2, 1);
  for (const x of [30, 62, 94]) for (let j = 0; j < 4; j++) cyl(g, x, 72, PR - 0.5, 10 + j * 1.6, 11.4 + j * 1.6, 0);
  for (const [x, y] of [[9, 87], [123, 87]]) box(g, x - 1.5, y - 1.5, x + 1.5, y + 1.5, 0, PZ - 3, 0.8, 0.4);
  box(g, 6, 50, 126, 90, PZ - 3, PZ, 2.4, 1.2);
  const mark = mk("g", {}, g);
  const plates = XS.map((x, k) => {
    const grp = mk("g", {}, g), el = solid(grp), food = line(grp, "", "nf");
    return { k, x, grp, el, food, y: tween(REST[k]), last: NaN };
  });
  for (const x of [8, 124]) box(g, x - 1.5, PY - 1.5, x + 1.5, PY + 1.5, PZ, PZ + 34, 0.8, 0.4);
  box(g, 6, PY - 2.5, 126, PY + 2.5, PZ + 34, PZ + 38, 1.6, 0.8);
  for (const x of XS) {
    rod(g, [[x, PY, PZ + 34], [x, PY, PZ + 29]]);
    const sh = [];
    for (const [r, z] of [[2, 29], [7, 22], [7.5, 21]]) sh.push(...ringAt(P, disc(x, PY, r, 24), PZ + z));
    line(g, poly(hull(sh)), "");
  }

  function draw(p, y) {
    if (y === p.last) return;
    p.last = y;
    const cy = PY + y;
    put(p.el, prism(P, front, disc(p.x, cy, PR), disc(p.x, cy, PR - 2.6), PZ, PZ + 1.4));
    const m = [];
    for (const [r, z] of [[4.5, 0], [3.5, 2], [1.8, 3.6]]) m.push(...ringAt(P, disc(p.x + 0.5, cy - 0.5, r, 18), PZ + 1.4 + z));
    p.food.setAttribute("d", poly(hull(m)));
  }

  // nearer plates paint after farther ones: re-append by y
  let painted = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of plates) { draw(p, tval(p.y, now)); if (!tdone(p.y, now)) moving = true; }
    const order = plates.slice().sort((a, b) => a.x + tval(a.y, now) - (b.x + tval(b.y, now)));
    const key = order.map((p) => p.k).join();
    if (key !== painted) { painted = key; let at = mark; for (const p of order) { at.after(p.grp); at = p.grp; } }
    return moving;
  });
  bag.add(B.unregister);

  const mids = XS.map((x) => P(x, PY, PZ));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 15 && Math.abs(mids[best][1] - sy) < 45 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    plates.forEach((p, k) => {
      const dd = Math.abs(k - a);
      tset(p.y, a < 0 ? REST[k] : dd === 0 ? OUT : dd === 1 ? 6 : dd === 2 ? 2 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      p.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "plate " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "restaurantkitchen",
  means: "A restaurant kitchen line: the plate under the pointer slides out across the pass under its heat lamp; its neighbours follow a little.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[156, 171], [208, 197], [234, 210], null],
  mount,
});
