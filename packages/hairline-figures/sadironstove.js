/**
 * Sad iron stove: a squat laundry stove on a plinth, its sides sloping in to
 * a flat top with a flue pipe, a fire door on the end, and four flat irons
 * lying heel-down on the near slope above a ledge. The pointer picks an iron
 * by where it is along the stove: that iron lifts off toward it, the ones
 * beside it lift a little, staggered from it. At rest one iron is lifted,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by rest screen x.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, XS = [15, 37, 59, 81], LIFT = 22, REST = [0, 0, 11, 0], FAV = 2, SK = 18.5, SC = 1.25;
const L = Math.hypot(22, 30), EU = [0, -22 / L, 30 / L], EN = [0, 30 / L, 22 / L];
const SOLE = fillet([[-6, -9.5], [6, -9.5], [5.5, 1], [0, 9.5], [-5.5, 1]], [1.5, 1.5, 3, 2, 3], 4);
const TOPO = SOLE.map(([s, t]) => [s * 0.78, -1 + (t + 1) * 0.8]);
const GRIP = [[-5, 4.5], [-5.5, 9], [-4, 11], [3, 11], [4.5, 9], [4, 4.5]];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.35);
  const at = (k, s0, t0, n0, lift) => {
    const s = s0 * SC, t = t0 * SC, n = n0 * SC;
    const b = [XS[k], 50 - 22 * (SK / L), 4 + 30 * (SK / L)];
    return [b[0] + s, b[1] + t * EU[1] + n * EN[1] + 0.6 * lift, b[2] + t * EU[2] + n * EN[2] + 0.9 * lift];
  };
  fit(C, [[-3, -3, 0], [99, 53, 0], [99, -3, 0], [-3, 53, 0], [48, 20, 67], at(0, -6, 9, 11, LIFT), at(3, 6, -9, 11, LIFT)], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the plinth, the sloped body, the flue and its cap
  const [pr, pi] = rings(-3, -3, 99, 53, 4, 1.5);
  put(solid(g), prism(P, front, pr, pi, 0, 4));
  const foot = rrect(0, 0, 96, 50, 4, 8), top = rrect(8, 12, 88, 28, 3, 8), inner = rrect(9.4, 13.4, 86.6, 26.6, 1.6, 8);
  const body = solid(g);
  body.sil.setAttribute("d", poly(hull(ringAt(P, foot, 4).concat(ringAt(P, top, 34)))));
  body.cr.setAttribute("d", poly(ringAt(P, inner, 34)));
  // the fire door on the end facing us
  const fx = (z) => 96 - (8 * (z - 4)) / 30;
  const door = fillet([[10, 16], [10, 34], [24, 34], [24, 16]], [1.5, 1.5, 1.5, 1.5], 3).map(([z, y]) => P(fx(z), y, z));
  mk("path", { class: "nf lo", d: poly(door) }, body.g);
  put(solid(g), prism(P, front, disc(48, 20, 5), disc(48, 20, 3.8), 34, 64));
  put(solid(g), prism(P, front, disc(48, 20, 7), disc(48, 20, 5.6), 64, 67));
  // the ledge the irons' heels stand on
  const [lr, li] = rings(2, 46, 94, 52, 1.5, 0.6);
  put(solid(g), prism(P, front, lr, li, 4, 8));

  const irons = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    irons.push({ k, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), grip: mk("path", { class: "nf" }, grp), z: tween(REST[k]), last: NaN });
  }
  function draw(it, lift) {
    if (lift === it.last) return;
    it.last = lift;
    const sole = SOLE.map(([s, t]) => P(...at(it.k, s, t, 0, lift))), up = TOPO.map(([s, t]) => P(...at(it.k, s, t, 4.5, lift)));
    it.sil.setAttribute("d", poly(hull(sole.concat(up))));
    it.cr.setAttribute("d", poly(up));
    it.grip.setAttribute("d", open(GRIP.map(([t, n]) => P(...at(it.k, 0, t, n, lift)))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of irons) { draw(it, tval(it.z, now)); if (!tdone(it.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: nearest iron by its rest centre's screen x
  const mids = irons.map((it) => P(...at(it.k, 0, 0, 3, 0)));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 26 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    irons.forEach((it, k) => {
      const d = Math.abs(k - a), z = a < 0 ? REST[k] : d === 0 ? LIFT : d === 1 ? 6 : 0;
      tset(it.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "iron " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "sadironstove",
  means: "A laundry stove with sloped sides: the flat iron under the pointer lifts off toward it, its neighbours a little after.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[150, 167], [187, 186], [223, 204], null],
  mount,
});
