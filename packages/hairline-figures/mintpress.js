/**
 * Mint press: a gang press for pressed mints, a base with a die strip, a row
 * of mint pellets on it, a head held on two posts and a punch over each
 * pellet. The pointer picks a punch by where it is along the row: that
 * punch comes down and flattens its mint, the punches beside it dip a
 * little, staggered from it. At rest one punch is half way down, bright.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the
 * nearest punch's resting centre on screen.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, STEP = 14, X0 = 10, YC = 14, MR = 4.6, PR = 3.4, BZ = 8, DZ = 10, MT = 13.5, HZ = 40, UP = 31, FAV = 2;
const X1 = X0 * 2 + (N - 1) * STEP;
const REST = [UP, UP - 1, 22, UP - 0.5, UP];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-10, 0, 0], [X1 + 10, 28, 0], [X1 + 10, 0, 0], [-10, 28, 0], [-8, 8, HZ + 9], [X1 + 8, 20, HZ + 9]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // base, the far post, the die strip; then mints and punches; the head and near post last
  block(-10, 0, X1 + 10, 28, 5, 1.6, 0, BZ);
  block(-8, 9, -2, 19, 2.5, 1, BZ, HZ);
  block(3, 7, X1 - 3, 21, 3, 1.2, BZ, DZ);
  const items = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g), x = X0 + k * STEP;
    items.push({ k, x, grp, mint: solid(grp), punch: solid(grp), z: tween(REST[k]), last: NaN });
  }
  block(-8, 6, X1 + 8, 22, 4, 1.4, HZ, HZ + 9);
  block(X1 + 2, 9, X1 + 8, 19, 2.5, 1, BZ, HZ);

  function draw(it, pb) {
    if (pb === it.last) return;
    it.last = pb;
    const top = Math.min(MT, pb), r = MR + (MT - top) * 0.5;
    put(it.mint, prism(P, front, disc(it.x, YC, r), disc(it.x, YC, r - 1.2), DZ, top));
    put(it.punch, prism(P, front, disc(it.x, YC, PR), disc(it.x, YC, PR - 0.9), pb, HZ));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.z, now)); if (!tdone(it.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x, YC, (MT + HZ) / 2));
  const gap = (P(X0 + STEP, YC, 0)[0] - P(X0, YC, 0)[0]) * 0.6;
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < gap && Math.abs(mids[best][1] - sy) < 55 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), z = a < 0 ? REST[k] : dd === 0 ? MT - 2.5 : dd === 1 ? MT + 7 : UP - 4;
      tset(it.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.punch.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + "/" + N;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "mintpress",
  means: "A gang press over a row of mints: the punch under the pointer comes down and flattens its mint, its neighbours dip a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[146, 132], [200, 158], [254, 184], null],
  mount,
});
