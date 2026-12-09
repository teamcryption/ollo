/**
 * Fulling stocks: a trough of folded cloth, a beam on two posts behind it,
 * and three heavy wooden hammers hung from the beam on long arms. The pointer
 * picks a hammer by where it stands along the trough: it rises high on its
 * arm, the ones beside it rise a little, staggered from it. At rest the
 * middle hammer is raised to fall, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by screen x.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, rad, rings, run, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, STEP = 30, X0 = 16, PY = -42, PZ = 60, L = 60, A0 = -25, UP = 30, FAV = 1;
const REST = [0.12, 0.75, 0];
function rbox(P, front, map, u0, v0, u1, v1, w0, w1, r, b) {
  const [ring, inner] = rings(u0, v0, u1, v1, r, b), pts = [];
  for (const q of ring) pts.push(P(...map(q.u, q.v, w0)), P(...map(q.u, q.v, w1)));
  return { sil: poly(hull(pts)), crease: open(run(inner, front).map((q) => P(...map(q.u, q.v, w1)))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-8, -46, 0], [98, 22, 0], [98, -46, 0], [-8, 22, 0], [-8, -46, 66], [98, 26, 68]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };
  put(solid(g), box(-8, -47, 0, -37, 0, PZ - 4, 2.5, 1));
  put(solid(g), box(-10, -47, 100, -37, PZ - 5, PZ + 4, 3, 1.4));
  put(solid(g), box(90, -47, 98, -37, 0, PZ - 5, 2.5, 1));
  put(solid(g), box(-4, -10, 94, 22, 0, 14, 4, 1.8));
  // the cloth: folds lying along the trough
  const folds = [];
  for (const y of [-3, 6, 15]) { const f = []; for (let i = 0; i <= 18; i++) f.push(P(1 + i * 5, y + 2 * Math.sin(i * 1.3 + y), 14.4)); folds.push(open(f)); }
  mk("path", { class: "nf lo", d: folds.join("") }, g);

  const items = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    items.push({ k, x: X0 + k * STEP, arm: solid(grp), head: solid(grp), z: tween(REST[k]), last: NaN });
  }
  function draw(it, l) {
    if (l === it.last) return;
    it.last = l;
    const a = rad(A0 + UP * l), cs = Math.cos(a), sn = Math.sin(a);
    const map = (u, v, w) => [it.x + v, PY + u * cs - w * sn, PZ + u * sn + w * cs];
    put(it.arm, rbox(P, front, map, 5, -2.2, L - 4, 2.2, -2.2, 2.2, 1.6, 0.6));
    put(it.head, rbox(P, front, map, L - 14, -9, L + 4, 9, -17, 2, 3, 1.4));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const it of items) { draw(it, tval(it.z, now)); if (!tdone(it.z, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x, 4, 24));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 30 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), l = a < 0 ? REST[k] : dd === 0 ? 1 : dd === 1 ? 0.3 : 0;
      tset(it.z, l, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.head.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "stock " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "fullingstocks",
  means: "Fulling stocks: the wooden hammer under the pointer rises high on its arm over the cloth, and its neighbours rise a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[144, 172], [219, 209], [181, 190], null],
  mount,
});
