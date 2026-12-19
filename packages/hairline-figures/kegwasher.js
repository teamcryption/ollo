/**
 * Keg washer: a long rounded bench with a manifold pipe along its front, a
 * row of four cleaning heads on top, and an inverted keg sitting on each head,
 * two rolling bands round its belly. The pointer picks a head by where it is
 * along the row: that keg lifts off its spear and the kegs beside it rise a
 * little, staggered from it. At rest one keg is half lifted, bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row; the pick is the keg whose
 * resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, facing, fit, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, STEP = 25, X0 = 12, YC = 12, R = 10, KH = 30, BASE = 18, SEAT = 23, LIFT = 18;
const X1 = X0 + (N - 1) * STEP + 12;
const REST = [0, 9, 0, 2], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-2, -2, 0], [X1, YC + 14, 0], [X1, -2, 0], [-2, YC + 14, 0], [X0, YC, SEAT + KH + LIFT], [X0 + STEP, YC, SEAT + KH + LIFT]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the bench, with its manifold pipe and drain along the front
  const [br, bi] = rings(-2, -2, X1, YC + 14, 5, 1.4);
  const bench = solid(g);
  put(bench, prism(P, front, br, bi, 0, BASE));
  mk("path", { class: "nf lo", d: seg(P(2, YC + 14, 11), P(X1 - 4, YC + 14, 11)) + seg(P(2, YC + 14, 8), P(X1 - 4, YC + 14, 8)) }, bench.g);

  const kegs = [];
  for (let k = 0; k < N; k++) {
    const cx = X0 + k * STEP;
    const [hr, hi] = rings(cx - 5, YC - 5, cx + 5, YC + 5, 5, 1);
    put(solid(g), prism(P, front, hr, hi, BASE, BASE + 3));
    const [sr] = rings(cx - 1.6, YC - 1.6, cx + 1.6, YC + 1.6, 1.6, 0.5);
    put(solid(g), prism(P, front, sr, null, BASE + 3, SEAT + 5));
    const el = solid(g), bands = mk("path", { class: "nf lo" }, el.g);
    kegs.push({
      k, cx, el, bands, z: tween(REST[k]), last: NaN,
      ring: rrect(cx - R, YC - R, cx + R, YC + R, R, 14), inner: rrect(cx - R + 1.4, YC - R + 1.4, cx + R - 1.4, YC + R - 1.4, R - 1.4, 14),
    });
  }

  function draw(kg, lift) {
    if (lift === kg.last) return;
    kg.last = lift;
    const z0 = SEAT + lift;
    put(kg.el, prism(P, front, kg.ring, kg.inner, z0, z0 + KH));
    const band = (z) => open(ringAt(P, run(kg.ring, front), z));
    kg.bands.setAttribute("d", band(z0 + 9) + band(z0 + 21));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    kegs.forEach((kg) => { draw(kg, tval(kg.z, now)); if (!tdone(kg.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  /** The keg whose resting middle is nearest the pointer's x on screen; -1 off the row. */
  const mids = kegs.map((kg) => P(kg.cx, YC, SEAT + KH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 26 && Math.abs(mids[best][1] - sy) < 60 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    kegs.forEach((kg, k) => {
      const d = Math.abs(k - a);
      const z = a < 0 ? REST[k] : d === 0 ? LIFT : d === 1 ? 3 : 0;
      tset(kg.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      kg.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "keg " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "kegwasher",
  means: "A keg washer: the keg on the cleaning head under the pointer lifts off its spear, its neighbours rise a little after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[141, 114], [263, 175], [181, 134], null],
  mount,
});
