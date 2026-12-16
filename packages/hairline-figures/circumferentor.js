/**
 * Circumferentor: a surveyor's compass on a tripod. A long sighting bar turns
 * on the head, a tall slit vane standing at each end and the round compass box
 * in its middle, its dial turning with it. The pointer is the mark being
 * sighted: the bar and vanes swing on a spring to face it, while the needle in
 * the box holds north. At rest the bar stands askew and the needle's north
 * tip is bright. The slider is how quickly the bar follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit is
 * on the bar's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 22, BT = 3, HALF = 46, VH = 34, RB = 17, BOXH = 7, REST = -0.55;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  const ext = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([HALF * Math.cos(a), HALF * Math.sin(a), BZ + VH + 3]); }
  ext.push([0, 0, -44], [-36, 0, -44], [36, 0, -44], [0, 36, -44], [0, -36, -44]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the tripod: three legs from the head to the ground, then the hub and column
  const feet = [90, 210, 330].map((d) => [34 * Math.cos((d * Math.PI) / 180), 34 * Math.sin((d * Math.PI) / 180)]);
  mk("path", { class: "nf sil", d: feet.map(([x, y]) => seg(P(x * 0.12, y * 0.12, 12), P(x, y, -44))).join("") }, g);
  put(solid(g), prism(P, front, circ(8, 32), circ(6.8, 32), 10, 16));
  put(solid(g), prism(P, front, circ(3, 20), null, 16, BZ));

  const BAR = rings(-HALF, -3.5, HALF, 3.5, 1.6, 0.8), VANE = rings(-1.4, -4.5, 1.4, 4.5, 0.9, 0.5);
  const bar = solid(g), farV = mk("g", {}, g), box = mk("g", {}, g), nearV = mk("g", {}, g);
  const vanes = [solid(farV), solid(nearV)];
  const slits = [mk("path", { class: "nf lo" }, farV), mk("path", { class: "nf lo" }, nearV)];
  const boxS = solid(box);
  put(boxS, prism(P, front, circ(RB, 48), circ(RB - 1.6, 48), BZ + BT, BZ + BT + BOXH));
  const dial = mk("path", { class: "nf lo" }, box);
  const TZ = BZ + BT + BOXH + 0.2;
  // the needle: holds north (-y) whatever the bar does; the north tip is the rest mark
  const needle = mk("path", { class: "nf sil", d: poly([P(2, 0, TZ), P(0, 13, TZ), P(-2, 0, TZ)]) }, box);
  const north = mk("path", { class: "nf hi", d: poly([P(-2, 0, TZ), P(0, -13, TZ), P(2, 0, TZ)]) }, box);
  mk("circle", { class: "dot", r: 1.4, cx: P(0, 0, TZ)[0], cy: P(0, 0, TZ)[1] }, box);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const c = Math.cos(a), s = Math.sin(a);
    put(bar, prism(P, front, turn(BAR[0], a), turn(BAR[1], a), BZ, BZ + BT));
    // the end nearer the viewer (larger x + y) is painted last
    const ends = [-1, 1].sort((p, q) => p * (c + s) - q * (c + s));
    ends.forEach((e, i) => {
      const ox = e * (HALF - 3) * c, oy = e * (HALF - 3) * s;
      const ring = turn(VANE[0], a).map((q) => ({ ...q, u: q.u + ox, v: q.v + oy }));
      const inner = turn(VANE[1], a).map((q) => ({ ...q, u: q.u + ox, v: q.v + oy }));
      put(vanes[i], prism(P, front, ring, inner, BZ + BT, BZ + BT + VH));
      slits[i].setAttribute("d", seg(P(ox, oy, BZ + 9), P(ox, oy, BZ + VH - 3)));
    });
    const ticks = [];
    for (let k = 0; k < 16; k++) {
      const t = a + (k / 16) * Math.PI * 2, r0 = k % 4 ? 13.5 : 11.5;
      ticks.push(seg(P(r0 * Math.cos(t), r0 * Math.sin(t), TZ), P(15 * Math.cos(t), 15 * Math.sin(t), TZ)));
    }
    dial.setAttribute("d", ticks.join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const aim = over ? Math.atan2(over[1], over[0]) : REST;
    // a bar sights both ways: turn the shorter way to either end
    let d = wrap(aim - sp.t);
    if (over && Math.abs(d) > Math.PI / 2) d = wrap(d + Math.PI);
    sp.t = sp.t + d;
    vanes.forEach((v) => v.sil.classList.toggle("hi", !!over));
    bar.sil.classList.toggle("hi", !!over);
    north.classList.toggle("hi", !over);
    north.classList.toggle("sil", !!over);
    const brg = over ? Math.round(((Math.atan2(over[0], -over[1]) * 180) / Math.PI + 360) % 360) : 0;
    read.textContent = over ? brg + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BZ), r = Math.hypot(x, y);
      over = r > HALF + 46 || r < 4 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "circumferentor",
  means: "A surveyor's compass on a tripod: the sight vanes swing to face the pointer while the needle holds north.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[284, 169], [110, 135], [300, 210], null],
  mount,
});
