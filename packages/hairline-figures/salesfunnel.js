/**
 * Sales funnel: four conical rings nested into one funnel over a round base,
 * wide at the top and narrow at the spout, with the few beads that came
 * through lying under it. The pointer picks a ring by its height: the rings
 * spread apart, widest round the one picked, staggered from it. At rest the
 * funnel is nearly closed, its second ring bright. The slider is the stagger.
 *
 * The pattern: one of many in a stack, on tweens. The hit is read on fixed
 * bands of height, which never move.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const BASE = 5, SPOUT = 16, HR = 17, FAV = 2;
// from the spout up: the radius at the foot and at the rim, and the share that reaches it
const RINGS = [[8, 18, 12], [19, 32, 34], [33, 47, 62], [48, 63, 100]];
const REST = [0, 4, 11, 15];
// how far each ring stands above its nested place, for each choice
const POSE = [[0, 22, 33, 42], [0, 18, 38, 47], [0, 11, 31, 49], [0, 9, 20, 46]];
const N = 72, disc = (r, n = N) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.72);
  const top = SPOUT + 4 * HR + 49, ext = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; ext.push([46 * Math.cos(a), 46 * Math.sin(a), 0], [63 * Math.cos(a), 63 * Math.sin(a), top]); }
  fit(C, ext, 200, 163);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), prism(P, front, disc(46), disc(44), 0, BASE));
  mk("path", { d: poly(ringAt(P, disc(30), BASE)), class: "nf lo" }, g);
  for (const [x, y] of [[0, 4], [9, -3], [-7, 10], [13, 9], [4, 17]]) place(flatDot(g, C, 2, "dot m"), P(x, y, BASE));
  // the axis the rings stand on, behind every ring
  const axis = mk("path", { class: "nf dash" }, g);

  const items = RINGS.map(([r0, r1], k) => {
    const grp = mk("g", {}, g), el = solid(grp);
    return { k, r0, r1, el, rim: mk("path", { class: "nf" }, grp), hole: mk("path", { class: "nf lo" }, grp), z: tween(REST[k]), last: NaN };
  });

  function draw(it, up) {
    if (up === it.last) return;
    it.last = up;
    const z0 = SPOUT + it.k * HR + up, z1 = z0 + HR;
    const rim = ringAt(P, disc(it.r1 - 3), z1), foot = disc(it.r0 - 2);
    it.el.sil.setAttribute("d", poly(hull(ringAt(P, disc(it.r0), z0).concat(ringAt(P, disc(it.r1), z1)))));
    it.rim.setAttribute("d", poly(rim));
    // the part of the foot's opening seen through the rim
    const c = P(0, 0, z1), R = (it.r1 - 3) * C.S, f = P(0, 0, z0);
    const seen = (q) => ((q[0] - c[0]) / R) ** 2 + ((q[1] - c[1]) / (R * C.k)) ** 2 < 0.985;
    const pts = ringAt(P, foot, z0).filter(seen).sort((a, b) => a[0] - b[0]);
    const far = pts.filter((q) => q[1] <= f[1]), near = pts.filter((q) => q[1] > f[1]).reverse();
    it.hole.setAttribute("d", near.length > 1 && pts.length === N ? poly(far.concat(near)) : far.length > 1 ? open(far) : "");
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.z, now)); if (!tdone(it.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);
  axis.setAttribute("d", seg(P(0, 0, BASE), P(0, 0, SPOUT + 2)));

  const yLow = P(0, 0, SPOUT)[1], yTop = P(0, 0, SPOUT + 4 * HR + 14)[1], mx = P(0, 0, 0)[0];
  const rimTop = P(0, 0, top)[1] - 63 * C.S * C.k, foot = P(0, 0, 0)[1] + 46 * C.S * C.k;
  const hit = ([sx, sy]) => {
    if (Math.abs(sx - mx) > 63 * C.S || sy < rimTop || sy > foot) return -1;
    return clamp(Math.floor(((yLow - sy) / (yLow - yTop)) * 4), 0, 3);
  };

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      tset(it.z, a < 0 ? REST[k] : POSE[a][k], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : RINGS[a][2] + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "salesfunnel",
  means: "A funnel of four conical rings over a few beads: the rings spread apart, widest round the one under the pointer.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[200, 128], [200, 180], [200, 235], null],
  mount,
});
