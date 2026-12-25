/**
 * Car boot sale: a hatchback on a pitch with its tailgate raised and boxes in
 * the boot, and a folding table set up beside it with things for sale on it:
 * a lamp, a stack of books, a vase, a radio. The pointer picks a thing along
 * the table: it is lifted up for a look, its neighbours rise a little,
 * staggered from it. At rest the lamp is half lifted, bright. The slider is
 * the stagger.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z = 2, TZ = Z + 16, TY = 45, LIFT = 13, FAV = 0, REST = [5, 0, 1, 0];
// each thing: parts [half width, half depth, top half width, top half depth, radius, z0, z1]
const THINGS = [
  [[3, 3, 3, 3, 3, 0, 1.5], [0.8, 0.8, 0.8, 0.8, 0.8, 1.5, 9], [5, 5, 2.6, 2.6, 5, 9, 15]],
  [[5, 4, 5, 4, 1, 0, 3], [4.4, 3.4, 4.4, 3.4, 1, 3, 5.6], [5, 3.8, 5, 3.8, 1, 5.6, 8.4]],
  [[2.6, 2.6, 4, 4, 4, 0, 8], [2.4, 2.4, 3, 3, 3, 8, 12.5]],
  [[5.5, 3, 5.5, 3, 2, 0, 8], [3.5, 0.5, 3.5, 0.5, 0.5, 8, 11]],
];
const XS = [48, 58, 68, 78];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-6, -6, 0], [90, 60, 0], [90, -6, 0], [-6, 60, 0], [44, 4, 52], [80, 45, TZ + 15 + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const s = solid(par); const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const taperD = (foot, top, inner, z0, z1) => ({ sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(inner, front), z1)) });
  box(g, -6, -6, 90, 60, 0, Z, 6, 2);
  // the car: body, near wheels, cabin, boxes in the boot, the raised tailgate
  box(g, 0, 0, 64, 30, Z + 4, Z + 18, 7, 1.6);
  for (const wx of [14, 50]) {
    const pts = [];
    for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; for (const y of [27, 31.5]) pts.push(P(wx + 5.5 * Math.cos(t), y, Z + 5.5 + 5.5 * Math.sin(t))); }
    const w = solid(g);
    put(w, { sil: poly(hull(pts)), crease: "" });
    const hub = [];
    for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; hub.push(P(wx + 2.4 * Math.cos(t), 31.5, Z + 5.5 + 2.4 * Math.sin(t))); }
    mk("path", { class: "nf lo", d: poly(hub) }, w.g);
  }
  put(solid(g), taperD(rrect(8, 2, 46, 28, 5, 6), rrect(15, 4, 41, 26, 4, 6), rrect(16.2, 5.2, 39.8, 24.8, 3, 6), Z + 18, Z + 30));
  mk("path", { class: "nf lo", d: seg(P(28, 28, Z + 19), P(28, 25.6, Z + 29)) }, g);
  box(g, 48, 4, 59, 14, Z + 18, Z + 24, 1.2, 0.6);
  box(g, 51, 16, 62, 26, Z + 18, Z + 26, 1.2, 0.6);
  const lid = solid(g), L0 = [42, Z + 30], L1 = [49, Z + 48];
  const lp = [];
  for (const y of [4.5, 25.5]) for (const [x, z] of [L0, L1]) for (const t of [0, 1.2]) lp.push(P(x + t, y, z));
  put(lid, { sil: poly(hull(lp)), crease: poly([P(44.6, 7.5, Z + 36.5), P(48.1, 7.5, Z + 45.5), P(48.1, 22.5, Z + 45.5), P(44.6, 22.5, Z + 36.5)]) });
  // the folding table: crossed legs at each end, then the top
  let legs = "";
  for (const x of [41, 85]) legs += seg(P(x, 39, Z), P(x, 51, TZ)) + seg(P(x, 51, Z), P(x, 39, TZ));
  mk("path", { class: "nf lo", d: legs }, g);
  box(g, 38, 38, 88, 52, TZ - 1.6, TZ, 2, 0.7);

  const items = THINGS.map((parts, k) => {
    const grp = mk("g", {}, g);
    return { k, x: XS[k], parts, sols: parts.map(() => solid(grp)), z: tween(REST[k]), last: NaN };
  });
  function draw(it, lift) {
    if (lift === it.last) return;
    it.last = lift;
    it.parts.forEach(([hw, hd, tw, td, r, z0, z1], i) => {
      const x = it.x, b = Math.min(0.8, tw * 0.3, td * 0.3);
      put(it.sols[i], taperD(rrect(x - hw, TY - hd, x + hw, TY + hd, r, 6), rrect(x - tw, TY - td, x + tw, TY + td, r, 6), rrect(x - tw + b, TY - td + b, x + tw - b, TY + td - b, Math.max(0.2, r - b), 6), TZ + lift + z0, TZ + lift + z1));
    });
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.z, now)); if (!tdone(it.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x, TY, TZ + 6));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 16 && Math.abs(mids[best][1] - sy) < 32 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), z = a < 0 ? REST[k] : dd === 0 ? LIFT : dd === 1 ? 4 : 0;
      tset(it.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.sols.forEach((s) => s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a)));
    });
    read.textContent = a < 0 ? "rest" : "item " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "carbootsale",
  means: "A car boot sale: tailgate up, a folding table beside it; the thing on the table under the pointer is lifted for a look.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[178, 156], [214, 174], [232, 183], null],
  mount,
});
