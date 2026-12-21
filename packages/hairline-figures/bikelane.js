/**
 * Bike lane: a street slice on one slab, a road with a parked car and centre
 * dashes, a planter kerb with shrubs, and a bike lane with four riders. The
 * pointer picks a rider by where it is along the lane: that bike rides ahead,
 * the others follow a little less, staggered from it. At rest the riders are
 * spaced unevenly, one bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the pick is the rider whose
 * resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, facing, fit, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 120, X0 = [8, 32, 56, 80], REST = [0, 6, 2, 4], FAV = 1, RIDE = 18, LY = 53, R = 4;
const DIST = ["40 m", "85 m", "130 m", "60 m"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[0, 0, -3], [L, 0, -3], [0, 74, -3], [L, 74, -3], [0, 0, 14], [L, 74, 24]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s;
  };
  box(0, 0, L, 74, -3, 0, 3, 1.2);
  let d = "";
  for (let x = 6; x < L - 6; x += 16) d += seg(P(x, 18, 0), P(x + 8, 18, 0));
  d += seg(P(2, 61, 0), P(L - 2, 61, 0)) + seg(P(2, 47, 0), P(L - 2, 47, 0));
  mk("path", { class: "nf lo", d }, g);
  // a parked car on the road: body and cabin
  box(70, 24, 96, 33, 0, 6, 3, 1); box(76, 25, 90, 32, 6, 10, 2.5, 1);
  // the planter kerb and its shrubs
  box(2, 37, L - 2, 44, 0, 4, 2, 1);
  for (const x of [8, 40, 72, 104]) box(x, 38, x + 8, 43, 4, 9, 2.4, 1);

  const bikes = X0.map((x0, k) => {
    const grp = mk("g", {}, g);
    return { k, x0, grp, frame: mk("path", { class: "sil nf" }, grp), head: mk("path", { class: "sil" }, grp), x: tween(REST[k]), last: NaN };
  });

  function wheel(cx) {
    const pts = [];
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; pts.push(P(cx + R * Math.cos(a), LY, R + R * Math.sin(a))); }
    return poly(pts) + seg(P(cx - R, LY, R), P(cx + R, LY, R));
  }
  function draw(b, off) {
    if (off === b.last) return;
    b.last = off;
    const x = b.x0 + off, q = (dx, z) => P(x + dx, LY, z);
    b.frame.setAttribute("d", wheel(x) + wheel(x + 12) +
      open([q(0, R), q(5, R), q(4, 10), q(0, R)]) + open([q(5, R), q(11, 10), q(12, R)]) + open([q(3, 10.5), q(5.5, 10.5)]) +
      open([q(4, 11), q(7, 18), q(11, 11.5)]) + open([q(4.5, 11), q(7, 7), q(5, R + 1)]));
    const h = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; h.push(q(8 + 2 * Math.cos(a), 20.5 + 2 * Math.sin(a))); }
    b.head.setAttribute("d", poly(h));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bikes) { draw(b, tval(b.x, now)); if (!tdone(b.x, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = bikes.map((b) => P(b.x0 + REST[b.k] + 6, LY, 10));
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
    bikes.forEach((b, k) => {
      const t = a < 0 ? REST[k] : RIDE * Math.max(0.3, 1 - 0.2 * Math.abs(k - a));
      tset(b.x, t, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      const on = k === (a < 0 ? FAV : a);
      b.frame.classList.toggle("hi", on); b.head.classList.toggle("hi", on);
    });
    read.textContent = a < 0 ? "rest" : DIST[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bikelane",
  means: "A street with a planter kerb and a bike lane: the rider under the pointer rides ahead, the others follow in turn.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[102, 129], [147, 151], [215, 185], null],
  mount,
});
