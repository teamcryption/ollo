/**
 * Digital twin city: a street of five buildings on one block, towers with
 * rooftop plant and gabled houses with doors, windows on both faces, and
 * above each a dashed wireframe copy, its digital twin, drifting at its own
 * height. The pointer picks a building by where it stands: its twin lowers
 * onto it and locks, and the twins beside it come down part way, staggered
 * from it. At rest one twin has nearly landed, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the pick is the building whose
 * resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = [[0, 13], [16, 28], [31, 45], [48, 60], [63, 76]], HT = [34, 22, 44, 26, 30], ROOF = [0, 1, 0, 1, 0];
const Y0 = 0, Y1 = 18, X1 = 76, UP = [16, 22, 4, 18, 12], FAV = 2, MAXG = 24, MAXZ = 74;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-6, -6, -4], [X1 + 6, Y1 + 9, -4], [X1 + 6, -6, -4], [-6, Y1 + 9, -4], [0, 0, MAXZ], [X1, 0, MAXZ], [X1, Y1, MAXZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-6, -6, X1 + 6, Y1 + 9, 3, 1.5);
  put(solid(g), prism(P, front, sr, si, -4, 0));
  mk("path", { class: "nf lo", d: seg(P(-3, Y1 + 4, 0), P(X1 + 3, Y1 + 4, 0)) }, g);

  // one building's parts at height z0: walls, then a gable roof or rooftop plant
  function shapes(k, z0) {
    const [x0, x1] = BX[k], h = HT[k], wall = ROOF[k] ? h - 9 : h, out = [];
    const [r, i] = rings(x0, Y0, x1, Y1, 1.6, 0.8);
    out.push(prism(P, front, r, i, z0, z0 + wall));
    if (ROOF[k]) {
      const m = Y1 / 2, foot = rrect(x0 - 0.6, Y0 - 0.6, x1 + 0.6, Y1 + 0.6, 1.6, 4);
      const top = rrect(x0, m - 1.2, x1, m + 1.2, 1, 4), inner = rrect(x0 + 0.6, m - 0.6, x1 - 0.6, m + 0.6, 0.5, 4);
      out.push({ sil: poly(hull(ringAt(P, foot, z0 + wall).concat(ringAt(P, top, z0 + h)))), crease: open(ringAt(P, run(inner, front), z0 + h)) });
    } else {
      const [r2, i2] = rings(x0 + 2, Y0 + 3, x0 + 7, Y0 + 9, 1.2, 0.5);
      out.push(prism(P, front, r2, i2, z0 + h, z0 + h + 5));
    }
    return out;
  }
  const rect = (pts) => poly(pts.map((p) => P(...p)));
  function windows(k) {
    const [x0, x1] = BX[k], wall = ROOF[k] ? HT[k] - 9 : HT[k];
    let d = "";
    for (let z = ROOF[k] ? 10 : 5; z + 5 < wall; z += 7) {
      for (let u = x0 + 2; u + 2.5 <= x1 - 1.5; u += 4.5) if (!(ROOF[k] && z < 9)) d += rect([[u, Y1, z], [u + 2.5, Y1, z], [u + 2.5, Y1, z + 3.5], [u, Y1, z + 3.5]]);
      for (let v = Y0 + 2; v + 2.5 <= Y1 - 1.5; v += 4.5) d += rect([[x1, v, z], [x1, v + 2.5, z], [x1, v + 2.5, z + 3.5], [x1, v, z + 3.5]]);
    }
    if (ROOF[k]) { const c = (x0 + x1) / 2; d += rect([[c - 2, Y1, 0], [c + 2, Y1, 0], [c + 2, Y1, 7], [c - 2, Y1, 7]]); }
    return d;
  }

  const blds = BX.map((_, k) => {
    const parts = shapes(k, 0).map((s) => { const el = solid(g); put(el, s); return el; });
    mk("path", { class: "nf lo", d: windows(k) }, parts[0].g);
    return { k, parts };
  });
  const twins = BX.map((_, k) => {
    const grp = mk("g", {}, g);
    return { k, sil: mk("path", { class: "nf dash" }, grp), cr: mk("path", { class: "nf lo" }, grp), gap: tween(UP[k]), last: NaN };
  });
  function draw(t, gp) {
    if (gp === t.last) return;
    t.last = gp;
    const s = shapes(t.k, gp);
    t.sil.setAttribute("d", s.map((p) => p.sil).join(""));
    t.cr.setAttribute("d", s.map((p) => p.crease).join(""));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    twins.forEach((t) => { draw(t, tval(t.gap, now)); if (!tdone(t.gap, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const mids = BX.map(([x0, x1], k) => P((x0 + x1) / 2, Y1, HT[k] / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 26 && Math.abs(mids[best][1] - sy) < 90 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    twins.forEach((t, k) => {
      const d = Math.abs(k - a);
      tset(t.gap, a < 0 ? UP[k] : d === 0 ? 0 : Math.min(MAXG, 6 + 7 * d), now, from < 0 ? 0 : Math.abs(k - from) * stag);
      blds[k].parts.forEach((p) => p.sil.classList.toggle("hi", k === (a < 0 ? FAV : a)));
    });
    read.textContent = a < 0 ? "rest" : UP[a] + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "digitaltwincity",
  means: "A city street and its wireframe twin above: the twin of the building under the pointer lowers onto it, its neighbours follow.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[147, 134], [230, 192], [258, 198], null],
  mount,
});
