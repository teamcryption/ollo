/**
 * Food bank shelves: a two-tier shelving unit against a back panel, full
 * crates of food on the low tier and a row of crates on the top tier, each
 * heaped with goods. The pointer picks a crate on the top tier by where it
 * stands along the row: that crate lifts as if being stacked, its
 * neighbours lift a little, staggered from it. At rest one crate is raised,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); pick by screen x.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, STEP = 33, CW = 28, D = 26, Z1 = 32, CH = 14, LIFT = 40, FAV = 2, X1 = 8 + N * STEP;
const disc = (x, y, r, n = 18) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, -3, 0], [X1, D, 0], [X1, -3, 0], [0, D, 0], [0, -3, 76], [X1 / 2, D / 2, Z1 + 4 + CH + LIFT + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };
  // goods heaped on a crate: a loaf, a tin, a box, as one mound above the rim
  function heap(x, y, z, seed) {
    const pts = [];
    for (const [dx, dy, r, h] of [[-6, -3, 6, 5 + seed], [5, 2, 4.5, 8 - seed], [0, 5, 5, 4]]) pts.push(...ringAt(P, disc(x + dx, y + dy, r), z), ...ringAt(P, disc(x + dx, y + dy, r * 0.8), z + h));
    return poly(hull(pts));
  }

  box(g, 0, -3, X1, 0, 1, 0.4, 0, 76);
  box(g, 0, 0, 4, D, 1.2, 0.5, 0, 72);
  box(g, 0, 0, X1, D, 2, 1, 0, 4);
  for (let k = 0; k < N; k++) {
    const x = 8 + k * STEP, s = box(g, x, 3, x + CW, D - 2, 2.5, 1.2, 4, 4 + CH);
    mk("path", { class: "nf", d: heap(x + CW / 2, (D + 1) / 2, 4 + CH - 1, k % 2 ? 2 : 0) }, s.g);
  }
  box(g, 0, 0, X1, D, 2, 1, Z1, Z1 + 4);

  const items = [];
  for (let k = 0; k < N; k++) {
    const x = 8 + k * STEP, grp = mk("g", {}, g);
    items.push({ k, x, s: solid(grp), goods: mk("path", { class: "nf" }, grp), slot: mk("path", { class: "nf lo" }, grp), z: tween(k === FAV ? LIFT * 0.6 : 0), last: NaN });
  }
  box(g, X1 - 4, 0, X1, D, 1.2, 0.5, 0, 72);

  function draw(it, lift) {
    if (lift === it.last) return;
    it.last = lift;
    const z0 = Z1 + 4 + lift, [o, i] = rings(it.x, 3, it.x + CW, D - 2, 2.5, 1.2);
    put(it.s, prism(P, front, o, i, z0, z0 + CH));
    it.goods.setAttribute("d", heap(it.x + CW / 2, (D + 1) / 2, z0 + CH - 1, it.k % 2 ? 0 : 2));
    const hy = D - 2, hz = z0 + CH - 5;
    it.slot.setAttribute("d", poly([P(it.x + 10, hy, hz), P(it.x + CW - 10, hy, hz), P(it.x + CW - 10, hy, hz + 2.5), P(it.x + 10, hy, hz + 2.5)]));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.z, now)); if (!tdone(it.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: rest centres, nearest along screen x, within a band around the top tier
  const mids = items.map((it) => P(it.x + CW / 2, D / 2, Z1 + 4 + CH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 40 && Math.abs(mids[best][1] - sy) < 55 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), z = a < 0 ? (k === FAV ? LIFT * 0.6 : 0) : dd === 0 ? LIFT : dd === 1 ? 15 : 0;
      tset(it.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "crate " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "foodbank",
  means: "Food bank shelves of heaped crates: the crate under the pointer lifts to be stacked, its neighbours lift a little after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[150, 150], [268, 182], [210, 165], null],
  mount,
});
