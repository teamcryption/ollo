/**
 * Wall pulley: a weight stack of ten plates between two guide rods on a
 * footplate, a top beam with a pulley block under its front, and a cable down
 * to a D-handle. The pointer picks the pinned plate by its height: that plate
 * and every plate above it rise, staggered from the pin, the handle swings
 * out on its cable, and the read-out gives the load. At rest four plates are
 * a little lifted, the pinned one bright. The slider is the stagger.
 *
 * The pattern: one of many in a column (riffle); the pick is the plate whose
 * resting band holds the pointer on the stack's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 10, HP = 5.2, GP = 0.6, Z0 = 6, LIFT = 16, YF = 19, ZH = 62, ZT = 122, FAV = 3;
const zOf = (i) => Z0 + (N - 1 - i) * (HP + GP); // plate i counts from the top

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-20, -12, 0], [20, 26, 0], [20, -12, 0], [-20, 26, 0], [0, -5, ZT + 5], [0, YF + 44, ZH], [18, 22, ZT + 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-20, -12, 20, 26, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  const rod = (x) => put(solid(g), prism(P, front, circ(1.4, 16).map((q) => ({ ...q, u: q.u + x })), null, 4, ZT));
  rod(-13);
  const [pr, pi] = rings(-10, -7, 10, 7, 2.4, 1);
  const plates = [];
  for (let i = N - 1; i >= 0; i--) {
    const el = solid(g), hole = mk("path", { class: "nf lo" }, el.g);
    plates[i] = { i, el, hole, tw: tween(i <= FAV ? 5 : 0), drawn: NaN };
  }
  const cableUp = mk("path", { class: "nf" }, g);
  rod(13);
  const [tr, ti] = rings(-18, -5, 18, 22, 3, 1.2);
  put(solid(g), prism(P, front, tr, ti, ZT, ZT + 5));
  put(solid(g), prism(P, front, circ(3, 24).map((q) => ({ ...q, v: q.v + YF })), null, ZT - 8, ZT));
  const cable = mk("path", { class: "nf" }, g), grip = mk("path", { class: "nf sil" }, g), handle = solid(g);
  const pull = tween(14);
  let lastPull = NaN;

  function drawPlate(p, lift) {
    if (Math.abs(lift - p.drawn) < 0.01) return;
    p.drawn = lift;
    const z = zOf(p.i) + lift;
    put(p.el, prism(P, front, pr, pi, z, z + HP));
    p.hole.setAttribute("d", seg(P(0, 7, z + HP * 0.5), P(0, 7, z + HP * 0.5)) + seg(P(-2, 7, z + HP * 0.5), P(2, 7, z + HP * 0.5)));
  }
  function drawHandle(d) {
    if (Math.abs(d - lastPull) < 0.01) return;
    lastPull = d;
    const y = YF + d, [hr, hi] = rings(-9, y - 1.4, 9, y + 1.4, 1.2, 0.5);
    put(handle, prism(P, front, hr, hi, ZH - 3, ZH));
    grip.setAttribute("d", seg(P(-8, y, ZH), P(0, y, ZH + 8)) + seg(P(8, y, ZH), P(0, y, ZH + 8)));
    cable.setAttribute("d", seg(P(0, YF, ZT - 8), P(0, y, ZH + 8)));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const p of plates) { drawPlate(p, tval(p.tw, now)); if (!tdone(p.tw, now)) m = true; }
    const top = zOf(0) + tval(plates[0].tw, now) + HP;
    cableUp.setAttribute("d", seg(P(0, 0, top), P(0, 0, ZT)));
    drawHandle(tval(pull, now));
    return m || !tdone(pull, now);
  });
  bag.add(B.unregister);

  const o = P(0, 0, 0), ax = P(1, 0, 0), az = P(0, 0, 1);
  const a1 = ax[0] - o[0], a2 = ax[1] - o[1], b1 = az[0] - o[0], b2 = az[1] - o[1], det = a1 * b2 - a2 * b1;
  const onPlane = (sx, sy) => { const dx = sx - o[0], dy = sy - o[1]; return [(dx * b2 - dy * b1) / det, (a1 * dy - a2 * dx) / det]; };
  function hit(p) {
    const [x, z] = onPlane(p[0], p[1]);
    if (Math.abs(x) > 34 || z < 0 || z > ZT) return -1;
    return clamp(N - 1 - Math.floor((z - Z0) / (HP + GP)), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now(), pin = a < 0 ? FAV : a;
    for (const p of plates) tset(p.tw, p.i <= pin ? (a < 0 ? 5 : LIFT) : 0, now, Math.abs(p.i - pin) * stag);
    tset(pull, a < 0 ? 14 : 40, now, 0);
    plates.forEach((p) => p.el.sil.classList.toggle("hi", p.i === pin));
    read.textContent = a < 0 ? "rest" : (a + 1) * 5 + " kg";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "wallpulley",
  means: "A wall pulley: the pointer pins a plate, it and the plates above it rise, and the handle swings out on its cable.",
  rules: [1, 2, 5, 8],
  range: [0, 30, 60],
  tour: [[224, 200], [224, 150], [224, 240], null],
  mount,
});
