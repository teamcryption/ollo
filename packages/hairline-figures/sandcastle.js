/**
 * Sandcastle: a sand mound with a moat dug round it and four towers in a
 * row, each moulded under an upturned bucket. The pointer picks a tower by
 * where it stands: its bucket lifts off to show the cast tower, and the
 * buckets beside it lift a little, staggered from it. At rest one bucket is
 * raised, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle).
 */
const {
  Cam, circ, fit, facing, hull, open, poly, proj, rings, ringAt, run, prism, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, STEP = 30, BR = 12, LIFT = 24, FAV = 1, CZ = 5, TH = 15, BH = 22;
const X1 = (N - 1) * STEP + 2 * BR;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-16, -16, 0], [X1 + 16, 2 * BR + 16, 0], [X1 + 16, -16, 0], [-16, 2 * BR + 16, 0], [BR, BR, CZ + BH + LIFT], [X1 - BR, BR, CZ + BH + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const frustum = (el, x, y, r0, r1, z0, z1) => {
    const foot = disc(x, y, r0), top = disc(x, y, r1), inner = disc(x, y, r1 - 1.4);
    el.sil.setAttribute("d", poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))));
    el.cr.setAttribute("d", open(ringAt(P, run(inner, front), z1)));
  };

  // the mound and the moat dug round the towers
  const [mr, mi] = rings(-16, -16, X1 + 16, 2 * BR + 16, 16, 2);
  put(solid(g), prism(P, front, mr, mi, 0, CZ));
  const [m1] = rings(-9, -9, X1 + 9, 2 * BR + 9, 14, 1), [m2] = rings(-4, -4, X1 + 4, 2 * BR + 4, 10, 1);
  mk("path", { class: "nf lo", d: poly(ringAt(P, m1, CZ)) + poly(ringAt(P, m2, CZ)) }, g);

  const items = [];
  for (let k = 0; k < N; k++) {
    const x = BR + k * STEP, y = BR, grp = mk("g", {}, g);
    const base = solid(grp), top = solid(grp);
    frustum(base, x, y, 9.5, 8, CZ, CZ + TH * 0.6);
    frustum(top, x, y, 6.5, 5.5, CZ + TH * 0.6, CZ + TH);
    const bucket = solid(grp), handle = mk("path", { class: "nf lo" }, grp);
    items.push({ k, x, y, bucket, handle, z: tween(k === FAV ? LIFT * 0.7 : 0), last: NaN });
  }

  function draw(it, lift) {
    if (lift === it.last) return;
    it.last = lift;
    const z0 = CZ + lift;
    frustum(it.bucket, it.x, it.y, BR, BR - 3.5, z0, z0 + BH);
    const h = [];
    for (let i = 0; i <= 12; i++) { const t = (i / 12) * Math.PI; h.push(P(it.x + (BR - 0.6) * Math.cos(t), it.y + BR * 0.15, z0 + 9 - 7 * Math.sin(t))); }
    it.handle.setAttribute("d", open(h));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.z, now)); if (!tdone(it.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x, it.y, CZ + BH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 34 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), z = a < 0 ? (k === FAV ? LIFT * 0.7 : 0) : dd === 0 ? LIFT : dd === 1 ? 6 : 0;
      tset(it.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.bucket.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "tower " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "sandcastle",
  means: "Four sand towers in a moat, each under an upturned bucket: the bucket under the pointer lifts off, its neighbours a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[150, 150], [200, 170], [250, 190], null],
  mount,
});
