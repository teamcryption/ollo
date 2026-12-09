/**
 * Wire drawing bench: a long bench with a coil and an upright draw plate at
 * one end and a crank winch at the other. Tongs grip the wire where it leaves
 * the plate and a strap runs from them to the winch drum. The pointer is
 * where the tongs should be: they pull the wire out to it on a spring and the
 * crank turns to match. At rest the wire is half drawn, bright. The slider is
 * how stiffly the tongs follow.
 *
 * The pattern: a continuous slide along one axis, picked on a fixed plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZT = 34, ZW = 44, PX = -48, WX = 58, WZ = 48, RD = 6, T0 = -42, T1 = 26, REST = -12;
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-74, -14, 0], [74, 14, 0], [-74, 14, 0], [74, -14, 0], [-52, -11, 58], [WX + 7, -13, 56], [WX, 24, WZ + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const roundY = (x, y, z, r, n = 28) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t));
  });

  // legs far to near, then the top
  for (const [x, y] of [[-68, -10], [-68, 10], [68, -10], [68, 10]].sort((a, b) => a[0] + a[1] - b[0] - b[1])) {
    const [r, i] = rings(x - 2, y - 2, x + 2, y + 2, 1, 0.5);
    put(solid(g), prism(P, front, r, i, 0, ZT - 4));
  }
  const [tr, ti] = rings(-74, -14, 74, 14, 2, 1);
  put(solid(g), prism(P, front, tr, ti, ZT - 4, ZT));

  // the coil, the wire into the plate, the plate and its hole
  put(solid(g), prism(P, front, at(circ(7, 32), -64, 0), at(circ(4, 32), -64, 0), ZT, ZT + 5));
  mk("path", { d: open([P(-58, 3, ZT + 3), P(-55, 2, ZT + 7), P(-52, 0, ZW)]), class: "nf lo" }, g);
  const [pr, pi] = rings(PX - 4, -11, PX, 11, 1.5, 0.7);
  put(solid(g), prism(P, front, pr, pi, ZT, 58));
  mk("path", { d: poly(Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return P(PX, 1.6 * Math.cos(t), ZW + 1.6 * Math.sin(t)); })), class: "nf lo" }, g);

  // winch: far cheek and drum
  const cheek = (y) => { const [r, i] = rings(WX - 7, y - 1.5, WX + 7, y + 1.5, 1.5, 0.6); put(solid(g), prism(P, front, r, i, ZT, 56)); };
  cheek(-12);
  mk("path", { d: poly(hull(roundY(WX, -10, WZ, RD).concat(roundY(WX, 10, WZ, RD)))), class: "sil" }, g);
  mk("path", { d: poly(roundY(WX, 10, WZ, RD - 1.4)), class: "nf lo" }, g);

  const wire = mk("path", { class: "nf hi" }, g), tongs = mk("path", { class: "nf sil" }, g), strap = mk("path", { class: "nf sil" }, g);
  cheek(12);
  mk("path", { d: seg(P(WX, 13.5, WZ), P(WX, 15, WZ)), class: "nf sil" }, g);
  const crank = mk("path", { class: "nf sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(t) {
    const v = Math.round(t * 20) / 20;
    if (v === last) return;
    last = v;
    wire.setAttribute("d", seg(P(PX, 0, ZW), P(v, 0, ZW)));
    const j = (s) => open([P(v, s * 1.2, ZW), P(v + 7, s * 5, ZW + 0.5), P(v + 20, s * 2, ZW)]);
    tongs.setAttribute("d", j(1) + j(-1) + poly(roundY(v + 23, 0, ZW, 2.6, 14)));
    strap.setAttribute("d", seg(P(v + 25.6, 0, ZW), P(WX - 1, 0, WZ + RD)));
    const a = (v - T0) * 0.16, hx = WX + 11 * Math.cos(a), hz = WZ + 11 * Math.sin(a);
    crank.setAttribute("d", seg(P(WX, 15, WZ), P(hx, 15, hz)) + seg(P(hx, 15, hz), P(hx, 24, hz)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZW);
    if (x < -84 || x > 84 || Math.abs(y) > 36) return null;
    return clamp(x, T0, T1);
  }
  function set(t) {
    sp.t = t ?? REST;
    read.textContent = t == null ? "rest" : ((t - PX) / 40).toFixed(1) + " m";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "wiredraw",
  means: "A wire drawing bench: tongs on a winch strap pull the wire through the draw plate, and it lengthens to the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[142, 103], [219, 142], [236, 150], null],
  mount,
});
