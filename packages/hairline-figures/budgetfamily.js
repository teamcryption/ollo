/**
 * Family budget: a gabled house with a chimney, a door and windows, a porch
 * across its front with a step, and four glass jars standing on the porch,
 * each holding savings to a different level. The pointer picks a jar by
 * where it is along the porch: that jar fills near the top and the others
 * give some of theirs up, staggered from it. At rest the jars sit unevenly
 * filled and one is bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the jar
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fillet, fit, hull, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HX = 44, HY = 30, WZ = 28, RZ = 45, OV = 3, PY = 46, PZ = 4, JY = 38, JR = 4.6, JH = 20;
const JX = [3.4, 12.6, 31.4, 40.6], REST = [0.3, 0.78, 0.15, 0.5], TOPF = [0.9, 0.95, 0.8, 0.85], FAV = 1;
const disc = (cx, cy, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.15);
  fit(C, [[-5, -5, -4], [HX + 5, PY + 6, -4], [HX + 5, -5, -4], [-5, PY + 6, -4], [33, 6, 51], [-OV, HY / 2, RZ], [3.4, JY, PZ + JH + 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(-5, -5, HX + 5, PY + 6, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, -4, 0));
  // the house: walls, then the door and windows on its front, a window on its end
  const [hr, hi] = rings(0, 0, HX, HY, 1.5, 1);
  const walls = solid(g);
  put(walls, prism(P, front, hr, hi, 0, WZ));
  const fy = (x, z) => P(x, HY, z), fx = (y, z) => P(HX, y, z);
  const box = (f, a0, a1, z0, z1, r) => poly(fillet([f(a0, z0), f(a1, z0), f(a1, z1), f(a0, z1)], [r, r, r, r], 3));
  mk("path", { d: box(fy, 18, 26, PZ, 21, 1) }, walls.g);
  mk("path", { class: "nf lo", d: seg(fy(24, 12), fy(24, 13.5)) }, walls.g);
  for (const [a, f] of [[5, fy], [31, fy], [11, fx]]) {
    mk("path", { d: box(f, a, a + 8, 12, 22, 1) }, walls.g);
    mk("path", { class: "nf lo", d: seg(f(a + 4, 12), f(a + 4, 22)) + seg(f(a, 17), f(a + 8, 17)) }, walls.g);
  }
  // the chimney behind the ridge, then the gable roof over it
  const [cr, ci] = rings(30, 4, 36, 9, 1, 0.6);
  put(solid(g), prism(P, front, cr, ci, 34, 51));
  const eave = [[-OV, -OV], [HX + OV, -OV], [HX + OV, HY + OV], [-OV, HY + OV]].map(([x, y]) => P(x, y, WZ));
  const ridge = [P(-OV, HY / 2, RZ), P(HX + OV, HY / 2, RZ)];
  const roof = hull(eave.concat(ridge));
  const rs = solid(g);
  rs.sil.setAttribute("d", poly(fillet(roof, roof.map(() => 1.2), 3)));
  rs.cr.setAttribute("d", seg(ridge[0], ridge[1]) + seg(ridge[1], eave[2]) + seg(P(-OV + 1, HY + OV, WZ + 1.2), P(HX + OV - 1, HY + OV, WZ + 1.2)));
  // the porch and its step
  const [pr, pi] = rings(-2, HY, HX + 2, PY, 1.5, 1);
  put(solid(g), prism(P, front, pr, pi, 0, PZ));
  const [sr, si] = rings(17, PY, 27, PY + 4, 1, 0.6);
  put(solid(g), prism(P, front, sr, si, 0, PZ / 2));

  // the jars: the glass, then what it holds seen through it, then the lid
  const jars = JX.map((x, k) => {
    const glass = solid(g), fill = solid(g), lid = solid(g);
    put(glass, prism(P, front, disc(x, JY, JR), disc(x, JY, JR - 1), PZ, PZ + JH));
    return { k, x, fill, glass, lid, f: tween(REST[k]), l: tween(0), last: "" };
  });

  function draw(j, f, l) {
    const q = Math.round(f * 400) / 400, key = q + "," + l.toFixed(2);
    if (key === j.last) return;
    j.last = key;
    put(j.lid, prism(P, front, disc(j.x, JY, JR - 1.4), disc(j.x, JY, JR - 2.2), PZ + JH + l, PZ + JH + 2.6 + l));
    put(j.fill, prism(P, front, disc(j.x, JY, JR - 0.9), disc(j.x, JY, JR - 1.8), PZ + 0.6, PZ + 0.6 + Math.max(0.04, q) * (JH - 1.6)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const j of jars) { draw(j, tval(j.f, now), tval(j.l, now)); if (!tdone(j.f, now) || !tdone(j.l, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: nearest resting jar middle along screen x, within the jars' band
  const mids = jars.map((j) => P(j.x, JY, PZ + JH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 18 && Math.abs(mids[best][1] - sy) < 28 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    jars.forEach((j, k) => {
      const f = a < 0 ? REST[k] : k === a ? TOPF[k] : REST[k] * (0.25 + 0.15 * Math.abs(k - a));
      tset(j.f, f, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      tset(j.l, k === a ? 7 : 0, now, 0);
      j.glass.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : Math.round(TOPF[a] * 100) + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "budgetfamily",
  means: "A house with four savings jars on its porch: the jar under the pointer fills up, the others give some of theirs.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 100],
  tour: [[160, 220], [210, 240], [250, 260], null],
  mount,
});
