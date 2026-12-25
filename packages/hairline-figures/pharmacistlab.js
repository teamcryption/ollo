/**
 * Pharmacist lab: a compounding bench, a cabinet under its top, a powder jar,
 * a capsule filler with a row of capsules and a small scale with a weighed
 * mound. The pointer picks a capsule along the filler: it rises full, the
 * ones beside it rise less, staggered from it. At rest the capsules stand at
 * uneven heights, one bright. The slider is the stagger.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, STEP = 9, X0 = 34, CY = 20, R = 3.2, H = 13, LIFT = 18, FAV = 3, BZ = 16, FZ = 9;
const REST = [3, 1, 5, 8, 2, 4], TOPZ = BZ + FZ;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[0, 0, 0], [100, 40, 0], [100, 0, 0], [0, 40, 0], [X0, CY, TOPZ + H + LIFT + 2], [X0 + 45, CY, TOPZ + H + LIFT + 2]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const cyl = (par, x, y, r, z0, z1) => { const s = solid(par); put(s, prism(P, front, disc(x, y, r, 28), disc(x, y, r - 1, 28), z0, z1)); return s; };

  // the bench: a cabinet with two doors under a thick top
  const cab = box(g, 3, 3, 97, 37, 0, BZ - 3, 3, 1.4);
  mk("path", { class: "nf lo", d: seg(P(50, 37, 3), P(50, 37, BZ - 6)) + seg(P(46, 37, 7), P(46, 37, 10)) + seg(P(54, 37, 7), P(54, 37, 10)) }, cab.g);
  box(g, 0, 0, 100, 40, BZ - 3, BZ, 3, 1.5);
  // the powder jar with its lid
  cyl(g, 14, 14, 6, BZ, BZ + 13); cyl(g, 14, 14, 6.8, BZ + 13, BZ + 16);
  // the capsule filler: a block with a hole per capsule
  const fb = box(g, X0 - 7, CY - 7, X0 + (N - 1) * STEP + 7, CY + 7, BZ, TOPZ, 3, 1.4);
  mk("path", { class: "nf lo", d: Array.from({ length: N }, (_, k) => poly(ringAt(P, disc(X0 + k * STEP, CY, R + 0.8, 16), TOPZ))).join("") }, fb.g);

  const items = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    items.push({ k, x: X0 + k * STEP, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), z: tween(REST[k]), last: NaN });
  }
  // the scale: a base, a post and a pan with a mound of powder
  box(g, 82, 24, 96, 36, BZ, BZ + 4, 2, 1);
  cyl(g, 89, 30, 1.6, BZ + 4, BZ + 8);
  cyl(g, 89, 30, 6.5, BZ + 8, BZ + 9.5);
  const mound = [];
  for (const [r, z] of [[4.5, 0], [3, 1.6], [1, 2.6]]) mound.push(...ringAt(P, disc(89, 30, r, 16), BZ + 9.5 + z));
  mk("path", { d: poly(hull(mound)), class: "nf" }, g);

  function draw(it, lift) {
    if (lift === it.last) return;
    it.last = lift;
    const z0 = TOPZ - 3 + lift, pts = ringAt(P, disc(it.x, CY, R), z0);
    for (let i = 0; i <= 4; i++) { const t = (i / 4) * (Math.PI / 2); pts.push(...ringAt(P, disc(it.x, CY, R * Math.cos(t) + 0.01), z0 + H - R + R * Math.sin(t))); }
    it.sil.setAttribute("d", poly(hull(pts)));
    it.cr.setAttribute("d", open(ringAt(P, run(disc(it.x, CY, R), front), z0 + H * 0.55)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.z, now)); if (!tdone(it.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x, CY, TOPZ + 6));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 14 && Math.abs(mids[best][1] - sy) < 45 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const d = Math.abs(k - a), z = a < 0 ? REST[k] : d === 0 ? LIFT : Math.max(0, 13 - d * 4);
      tset(it.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "caps " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "pharmacistlab",
  means: "A compounding bench with a capsule filler and scale: the capsule under the pointer rises full, its neighbours rise less.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[171, 106], [220, 122], [253, 116], null],
  mount,
});
