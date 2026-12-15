/**
 * Dormer window: a gabled dormer standing on a tiled slope, its ridge running
 * back into the roof, with a pair of casements in its front. The pointer opens
 * them: the nearer it comes to the window the wider they swing, and the leaf
 * on the pointer's side leads and is bright. At rest one leaf is ajar. The
 * slider is how far they may open.
 *
 * The pattern: a continuous answer (a spring per leaf); the hit is read on the
 * dormer's front plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, proj, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 78, Y0 = 62, EAVE = 11, K = 1.1, RIDGE = EAVE + K * Y0;
const X0 = 12, X1 = 66, XM = 39, YF = 49, ZE = 55, ZP = 73;
const WX0 = 17, WX1 = 61, WZ0 = 28, WZ1 = 53, LW = (WX1 - WX0) / 2, T = 1.8;
const REST = [14, 5];
const slopeZ = (y) => EAVE + K * (Y0 - y), slopeY = (z) => Y0 - (z - EAVE) / K;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[0, 0, RIDGE], [0, Y0 + 4, 8], [W, Y0, 0], [W, -10, 0], [WX0 - 10, YF + 18, WZ0], [0, Y0, 0]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  const rd = (pts, r) => fillet(pts, pts.map(() => r), 4);
  const face = (pts, cls, r = 1.6, to = g) => mk("path", { d: poly(rd(pts.map((q) => P(...q)), r)), class: cls }, to);
  const line = (d, cls, to = g) => mk("path", { d, class: "nf " + cls }, to);

  // the attic storey: its gable end, its eaves wall, then the tiled slope over both
  face([[W - 2, Y0 - 3, 0], [W - 2, Y0 - 3, EAVE], [W - 2, 0, RIDGE - 3], [W - 2, -10, RIDGE - 14], [W - 2, -10, 0]], "sil");
  face([[2, Y0 - 3, 0], [W - 2, Y0 - 3, 0], [W - 2, Y0 - 3, EAVE], [2, Y0 - 3, EAVE]], "sil");
  face([[W, Y0 + 2, EAVE - 5.5], [W, 0, RIDGE - 3.5], [W, -11, RIDGE - 15], [W, -11, RIDGE - 11.5], [W, 0, RIDGE], [W, Y0 + 2, EAVE - 2]], "sil", 0.8);
  face([[0, Y0 + 2, EAVE - 5.5], [W, Y0 + 2, EAVE - 5.5], [W, Y0 + 2, EAVE - 2], [0, Y0 + 2, EAVE - 2]], "sil", 0.8);
  face([[0, 0, RIDGE], [W, 0, RIDGE], [W, Y0 + 2, EAVE - 2], [0, Y0 + 2, EAVE - 2]], "sil");
  let tiles = "";
  for (let r = 1; r <= 6; r++) {
    const y = (r * (Y0 + 2)) / 6, yb = ((r - 1) * (Y0 + 2)) / 6;
    if (r < 6) tiles += seg(P(1, y, slopeZ(y)), P(W - 1, y, slopeZ(y)));
    for (let x = r % 2 ? 9.75 : 19.5; x < W - 1; x += 19.5) tiles += seg(P(x, yb + 0.8, slopeZ(yb + 0.8)), P(x, y, slopeZ(y)));
  }
  line(tiles, "lo");

  // the dormer: left roof plane, cheek, front, right roof plane with its barge
  const O = 3.5, YO = YF + 4, zo = ZE - (O * (ZP - ZE)) / (XM - X0);
  face([[X0 - O, YO, zo], [XM, YO, ZP], [XM, slopeY(ZP), ZP], [X0 - O, slopeY(zo), zo]], "sil", 1);
  face([[X1, YF, slopeZ(YF)], [X1, YF, ZE], [X1, slopeY(ZE), ZE]], "sil", 1);
  face([[X0, YF, slopeZ(YF)], [X1, YF, slopeZ(YF)], [X1, YF, ZE], [XM, YF, ZP - 1], [X0, YF, ZE]], "sil", 1);
  // the opening: its frame, then the jamb and the sill seen through it
  face([[WX0 - 1.8, YF, WZ0 - 1.8], [WX1 + 1.8, YF, WZ0 - 1.8], [WX1 + 1.8, YF, WZ1 + 1.2], [WX0 - 1.8, YF, WZ1 + 1.2]], "lo", 1);
  face([[WX0, YF, WZ0], [WX1, YF, WZ0], [WX1, YF, WZ1], [WX0, YF, WZ1]], "", 0.8);
  line(seg(P(WX0 + 0.3, YF - 6, WZ1 - 4.9), P(WX0 + 0.3, YF - 6, WZ0)) + seg(P(WX0, YF - 6, WZ0), P(WX1 - 6, YF - 6, WZ0)) + seg(P(WX0, YF, WZ0), P(WX0, YF - 6, WZ0)), "lo");
  const leaves = [1, -1].map((s, i) => {
    const el = solid(g);
    return { s, hx: s > 0 ? WX0 : WX1, el, sp: spring(REST[i]), drawn: NaN };
  });
  face([[X1 + O, YO, zo - 2.6], [XM, YO, ZP - 2.8], [X0 - O, YO, zo - 2.6], [X0 - O, YO, zo], [XM, YO, ZP], [X1 + O, YO, zo]], "sil", 0.6);
  face([[X1 + O, YO, zo], [XM, YO, ZP], [XM, slopeY(ZP), ZP], [X1 + O, slopeY(zo), zo]], "sil", 1);
  let dt = "";
  for (let r = 1; r < 3; r++) {
    const f = r / 3, x = XM + f * (X1 + O - XM), z = ZP + f * (zo - ZP);
    dt += seg(P(x, YO - 0.6, z), P(x, slopeY(z) + 0.6, z));
  }
  line(dt, "lo");

  function draw(l) {
    const a = (l.sp.x * Math.PI) / 180;
    if (Math.abs(l.sp.x - l.drawn) < 0.02) return;
    l.drawn = l.sp.x;
    const dx = l.s * Math.cos(a), dy = Math.sin(a), nx = -l.s * Math.sin(a), ny = Math.cos(a);
    const L = (u, z, o) => P(l.hx + dx * u + nx * o, YF + dy * u + ny * o, z);
    const pts = [];
    for (const u of [0, LW]) for (const z of [WZ0, WZ1]) for (const o of [0, T]) pts.push(L(u, z, o));
    const o = nx + ny > 0 ? T : 0, u0 = 2.6, u1 = LW - 2.6, z0 = WZ0 + 2.6, z1 = WZ1 - 2.6, zm = (z0 + z1) / 2;
    put(l.el, {
      sil: poly(rd(hull(pts), 1)),
      crease: poly([[u0, z0], [u1, z0], [u1, z1], [u0, z1]].map(([u, z]) => L(u, z, o))) + seg(L(u0, zm, o), L(u1, zm, o)) + seg(L((u0 + u1) / 2, z0, o), L((u0 + u1) / 2, z1, o)),
    });
  }

  const B = register(stage, (d) => {
    let m = false;
    for (const l of leaves) { if (stepS(l.sp, d)) m = true; draw(l); }
    return m;
  });
  bag.add(B.unregister);

  let at = null;
  function retarget() {
    let lead = 0;
    if (at) {
      lead = at[0] < XM ? 0 : 1;
      const f = clamp(1.25 - Math.hypot(at[0] - XM, at[1] - 44) / 62, 0.15, 1);
      leaves.forEach((l, i) => { l.sp.t = max * f * (i === lead ? 1 : 0.82); });
    } else leaves.forEach((l, i) => { l.sp.t = REST[i]; });
    leaves.forEach((l, i) => l.el.sil.classList.toggle("hi", i === lead));
    read.textContent = at ? Math.round(leaves[lead].sp.t) + "°" : "rest";
    B.wake();
  }
  // the pointer on the dormer's front plane, y = YF
  const onFront = ([sx, sy]) => {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const x = ((sx - C.ox) / C.S + YF * s) / c, Y = x * s + YF * c;
    return [x, (Y * C.k - (sy - C.oy) / C.S) / zf];
  };
  bag.add(pointer(stage, { move: (p) => { at = onFront(p); retarget(); }, leave: () => { at = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "dormer",
  means: "A gabled dormer on a tiled roof: its two casements swing open as the pointer nears the window.",
  rules: [1, 3, 5, 8],
  range: [80, 118, 130],
  tour: [[160, 170], [200, 190], [113, 150], null],
  mount,
});
