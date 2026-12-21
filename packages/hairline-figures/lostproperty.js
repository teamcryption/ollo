/**
 * Lost property: a shelf unit standing on a counter, a suitcase and a box
 * stored underneath, and a row of tagged lost things along the shelf: a
 * furled umbrella, a hat, a bag, a bottle, a lunchbox, each with a little
 * tag on a string. The pointer picks a thing along the shelf: it is lifted
 * down onto the counter, its neighbours shuffle forward a little, staggered
 * from it. At rest the bag is already down on the counter, bright. The
 * slider is the stagger.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CZ = 24, BZ = 46, YS = 9, DY = 21, FAV = 2, REST = [0, 0, 1, 0, 0], XS = [13, 28, 44, 60, 74], K = 1.4;
// each thing: parts [half width, half depth, top half width, top half depth, radius, z0, z1]
const THINGS = [
  [[0.8, 0.8, 2.8, 2.8, 2.8, 0, 13], [0.7, 0.7, 0.7, 0.7, 0.7, 13, 17]],
  [[6, 6, 6, 6, 6, 0, 1], [3.8, 3.8, 3.2, 3.2, 3.2, 1, 7.5]],
  [[5.5, 3.2, 4.6, 2.6, 1.6, 0, 10]],
  [[2.6, 2.6, 2.6, 2.6, 2.6, 0, 9], [2.4, 2.4, 1, 1, 1, 9, 13.5], [1.1, 1.1, 1.1, 1.1, 1.1, 13.5, 15.5]],
  [[5.5, 4, 5.5, 4, 1.6, 0, 4.5], [5.7, 4.2, 5.7, 4.2, 1.7, 4.5, 6.5]],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[0, 0, 0], [90, 42, 0], [90, 0, 0], [0, 42, 0], [2, 0, 76], [88, 0, 76]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const s = solid(par); const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const taperD = (foot, top, inner, z0, z1) => ({ sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(inner, front), z1)) });
  box(g, 0, 0, 90, 42, 0, CZ, 3, 1.2);
  mk("path", { class: "nf lo", d: seg(P(90, 6, 4), P(90, 38, 4)) }, g);
  box(g, 2, 0, 88, 2, CZ, 74, 1, 0.5);
  box(g, 2, 0, 4.5, 17, CZ, 74, 1, 0.5);
  const suit = box(g, 9, 3, 31, 13, CZ, CZ + 15, 2.5, 1);
  mk("path", { class: "nf lo", d: open([P(16, 13, CZ + 12), P(16, 13, CZ + 13.5), P(24, 13, CZ + 13.5), P(24, 13, CZ + 12)]) }, suit.g);
  box(g, 60, 4, 76, 15, CZ, CZ + 10, 1.5, 0.8);
  box(g, 2, 2, 88, 17, BZ - 2, BZ, 1, 0.5);

  const items = THINGS.map((parts, k) => {
    const grp = mk("g", {}, g);
    const it = { k, x: XS[k], parts, grp, sols: parts.map(() => solid(grp)), tag: mk("path", { class: "nf lo" }, grp), t: tween(REST[k]), last: NaN };
    return it;
  });
  box(g, 85.5, 0, 88, 17, CZ, 74, 1, 0.5);
  box(g, 1, 0, 89, 18, 74, 76, 1.5, 0.6);

  function draw(it, t) {
    if (t === it.last) return;
    it.last = t;
    const x = it.x, y = YS + DY * t, z = BZ - (BZ - CZ) * clamp((t - 0.2) / 0.8, 0, 1);
    let top = 0, dep = 0;
    it.parts.forEach((q, i) => {
      const [hw, hd, tw, td, r, z0, z1] = q.map((v) => v * K);
      const b = Math.min(0.8, tw * 0.3, td * 0.3);
      top = Math.max(top, z1); dep = Math.max(dep, hd, td);
      put(it.sols[i], taperD(rrect(x - hw, y - hd, x + hw, y + hd, r, 6), rrect(x - tw, y - td, x + tw, y + td, r, 6), rrect(x - tw + b, y - td + b, x + tw - b, y + td - b, Math.max(0.2, r - b), 6), z + z0, z + z1));
    });
    // the tag: a small card on a string, hanging off the front
    const fy = y + dep + 0.6, tz = z + Math.min(top, 6);
    it.tag.setAttribute("d", seg(P(x, fy - 0.5, tz + 1.5), P(x + 2, fy, tz - 1)) + poly([P(x + 1.2, fy, tz - 1), P(x + 5, fy, tz - 1), P(x + 5, fy, tz - 4), P(x + 1.2, fy, tz - 4)]));
  }

  let order = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    const vals = items.map((it) => { const v = tval(it.t, now); draw(it, v); if (!tdone(it.t, now)) moving = true; return v; });
    const sorted = items.slice().sort((a, b) => a.x + 30 * vals[a.k] - (b.x + 30 * vals[b.k]));
    const key = sorted.map((it) => it.k).join();
    if (key !== order) { order = key; const ref = items[0].grp.parentNode; sorted.forEach((it) => ref.insertBefore(it.grp, ref.children[ref.children.length - 2])); }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: each thing's slot on the shelf, nearest along the screen's x
  const mids = items.map((it) => P(it.x, YS, BZ + 8));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 20 && sy > mids[best][1] - 40 && sy < mids[best][1] + 60 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), t = a < 0 ? REST[k] : dd === 0 ? 1 : dd === 1 ? 0.12 : 0;
      tset(it.t, t, now, from < 0 ? 0 : Math.abs(k - from) * stag);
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
  name: "lostproperty",
  means: "A lost property shelf of tagged things: the one under the pointer is lifted down onto the counter, its neighbours shuffle forward.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[191, 105], [248, 133], [273, 146], null],
  mount,
});
