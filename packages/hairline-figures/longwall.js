/**
 * Longwall: a row of nine hydraulic roof-support shields, each a base, two
 * legs and a canopy, with a shearer riding the face conveyor in front of
 * them, a cutting drum on an arm at each end. The pointer picks a shield by
 * where it stands: the shearer travels along the face to it and its drums
 * lower to cut, and the canopies dip in turn, staggered from it. At rest the
 * shearer sits at shield 3, leading drum high, that canopy bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row (bookshelf); the pick is the
 * shield whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 9, SW = 9, GAP = 1.2, CZ = 24, FAV = 2, DR = 6.5;
const xs = Array.from({ length: N }, (_, k) => k * (SW + GAP));
const X1 = xs[N - 1] + SW;
const WOB = [0.4, -0.5, -1.6, 0.2, 0.6, -0.3, 0.3, -0.4, 0.5];
const REST_D = [8, 17], ACT_D = [7.5, 9];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-20, -4, 0], [X1 + 20, 42, 0], [X1 + 8, -4, 0], [-20, 42, 0], [0, -4, CZ + 3], [X1, -4, CZ + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the shields, far to near along x: base, legs, canopy
  const shields = xs.map((x, k) => {
    const [br, bi] = rings(x, 0, x + SW, 12, 1.5, 0.7);
    put(solid(g), prism(P, front, br, bi, 0, 5));
    const legs = mk("path", { class: "nf" }, g), can = solid(g);
    return { k, x, legs, can, z: tween(CZ + WOB[k]), last: NaN };
  });
  // the face conveyor, then the shearer on it
  { const [r, i] = rings(-8, 26, X1 + 8, 34, 1.5, 0.7); put(solid(g), prism(P, front, r, i, 0, 4)); }
  const body = solid(g), arms = mk("path", { class: "nf" }, g);
  const drums = [0, 1].map(() => ({ sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) }));
  const mid = (k) => xs[k] + SW / 2;
  const sx = tween(mid(FAV)), dz = REST_D.map((z) => tween(z));
  let shLast = "";

  function drawShield(s, z) {
    if (z === s.last) return;
    s.last = z;
    const [r, i] = rings(s.x - 0.2, -4, s.x + SW + 0.2, 24, 1.5, 0.7);
    put(s.can, prism(P, front, r, i, z, z + 2.5));
    s.legs.setAttribute("d", seg(P(s.x + 2.5, 5, 5), P(s.x + 2.5, 8, z)) + seg(P(s.x + SW - 2.5, 5, 5), P(s.x + SW - 2.5, 8, z))
      + seg(P(s.x + SW / 2, -4, z), P(s.x + SW / 2, 0, 4)));
  }
  function drum(d, cx, cz) {
    const ring = (y) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return P(cx + DR * Math.cos(a), y, cz + DR * Math.sin(a)); });
    const near = ring(41);
    d.sil.setAttribute("d", poly(hull(ring(35).concat(near))));
    d.cr.setAttribute("d", poly(near));
  }
  function drawShearer(x, z0, z1) {
    const key = x.toFixed(2) + "," + z0.toFixed(2) + "," + z1.toFixed(2);
    if (key === shLast) return;
    shLast = key;
    const [r, i] = rings(x - 11, 26, x + 11, 33, 2, 0.8);
    put(body, prism(P, front, r, i, 4, 12));
    arms.setAttribute("d", seg(P(x - 10, 33, 9), P(x - 15, 36, z0)) + seg(P(x + 10, 33, 9), P(x + 15, 36, z1)));
    drum(drums[0], x - 15, z0); drum(drums[1], x + 15, z1);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of shields) { drawShield(s, tval(s.z, now)); if (!tdone(s.z, now)) moving = true; }
    drawShearer(tval(sx, now), tval(dz[0], now), tval(dz[1], now));
    return moving || !tdone(sx, now) || dz.some((d) => !tdone(d, now));
  });
  bag.add(B.unregister);

  /** The shield whose resting middle is nearest the pointer's x on screen; -1 off the face. */
  const mids = xs.map((x) => P(x + SW / 2, 14, 12));
  function hit([sx0, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx0); if (d < bd) { bd = d; best = k; } });
    return bd < 16 && Math.abs(mids[best][1] - sy) < 75 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    shields.forEach((s, k) => {
      const d = Math.abs(k - a);
      const z = a < 0 ? CZ + WOB[k] : CZ - (d === 0 ? 3 : d === 1 ? 1.6 : d === 2 ? 0.6 : 0);
      tset(s.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.can.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    tset(sx, mid(a < 0 ? FAV : a), now, 0);
    (a < 0 ? REST_D : ACT_D).forEach((z, j) => tset(dz[j], z, now, 0));
    read.textContent = a < 0 ? "rest" : "shield " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "longwall",
  means: "A longwall face: the shearer travels to the shield under the pointer and lowers its drums, the canopies dip in turn.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[170, 133], [217, 157], [265, 181], null],
  mount,
});
