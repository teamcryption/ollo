/**
 * Chip spreader: a tapered hopper of stone chips over a long spread bar,
 * with a row of gates along the front of its outlet. The pointer picks a
 * gate by where it is along the bar: that gate swings wide open, its
 * neighbours open less, staggered out from it. At rest the gates hang a
 * little open, unevenly, one bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by rest x.
 */
const {
  Cam, fit, facing, fillet, hull, poly, prism, proj, rings, ringAt, rrect, run, open, rad, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, STEP = 14, L = N * STEP, GZ = 16, GL = 10, YF = 12, MAX = 85;
const REST = [8, 18, 4, 30, 10, 6], FAV = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-6, -8, 0], [L + 6, 22, 0], [L + 6, -8, 0], [-6, 22, 0], [-4, -6, 36], [L + 4, 18, 36]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the spread bar under everything, then the outlet box and the tapered hopper
  const [br, bi] = rings(-6, -6, L + 6, 22, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  const [or, oi] = rings(0, 0, L, YF, 3, 1.2);
  put(solid(g), prism(P, front, or, oi, 5, GZ + 1));
  const foot = rrect(0, 0, L, YF, 3, 4), top = rrect(-4, -6, L + 4, YF + 6, 5, 4), inner = rrect(-2.6, -4.6, L + 2.6, YF + 4.6, 4, 4);
  const hop = solid(g);
  put(hop, { sil: poly(hull(ringAt(P, foot, GZ + 1).concat(ringAt(P, top, 36)))), crease: open(ringAt(P, run(inner, front), 36)) });
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(2, -2, L - 2, YF + 2, 4, 4), 33)) }, hop.g);

  const gates = [];
  for (let k = 0; k < N; k++) {
    const sil = mk("path", { class: "sil" }, g);
    gates.push({ k, x0: k * STEP + 1.2, x1: (k + 1) * STEP - 1.2, sil, a: tween(REST[k]), last: NaN });
  }
  function draw(gt, deg) {
    if (deg === gt.last) return;
    gt.last = deg;
    const t = rad(deg), y = YF + 0.4 + GL * Math.sin(t), z = GZ - GL * Math.cos(t);
    const pts = [[gt.x0, YF + 0.4, GZ], [gt.x1, YF + 0.4, GZ], [gt.x1, y, z], [gt.x0, y, z]].map((p) => P(...p));
    gt.sil.setAttribute("d", poly(fillet(pts, [1, 1, 1.5, 1.5], 4)));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const gt of gates) { draw(gt, tval(gt.a, now)); if (!tdone(gt.a, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  const mids = gates.map((gt) => P((gt.x0 + gt.x1) / 2, YF, GZ - GL / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 20 && Math.abs(mids[best][1] - sy) < 60 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    let sum = 0;
    gates.forEach((gt, k) => {
      const d = Math.abs(k - a), deg = a < 0 ? REST[k] : d === 0 ? MAX : d === 1 ? 45 : d === 2 ? 20 : 6;
      sum += deg;
      tset(gt.a, deg, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      gt.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : Math.round((sum / (N * MAX)) * 100) + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "chipspreader",
  means: "A chip spreader: the gate under the pointer swings wide open over the spread bar, its neighbours open less after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[136, 200], [200, 194], [251, 255], null],
  mount,
});
