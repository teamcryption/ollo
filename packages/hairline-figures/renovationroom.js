/**
 * Room renovation: a bare two-walled room with a taped-up window, a dust sheet,
 * paint pots and a stepladder. The roller on its long pole goes to the pointer
 * on the far wall, and the wall is painted up to it, one roller's width at a
 * time, in fine upright strokes. At rest the first strips are done and the roller,
 * bright, waits at the wet edge. The slider is the stagger between strips.
 *
 * The pattern: a spring for where the roller is, tweens for how far down each
 * strip is painted; the hit is on the wall's own plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, ringAt, seg, spring, stepS,
  tset, tween, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

const LX = 88, LY = 76, WH = 66, N = 7, SW = 12, SX = 2, TOP = 62, LOW = 8, RX = 1.5, RZ = 40;
const REST = [LOW, RZ, TOP, TOP, TOP, TOP, TOP];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.02);
  fit(C, [[-4, -4, WH], [LX, -4, WH], [-4, LY, WH], [LX, LY, -5], [LX, -4, -5], [-4, LY, -5]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.2, b = 1) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, b ? i : null, z0, z1)); return s; };
  const ln = (cls, d, par = g) => mk("path", { class: cls, d }, par);
  const quad = (pts, r) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  box(g, -4, -4, LX, LY, -5, 0, 2, 1.2);
  box(g, -4, -4, LX, 0, 0, WH, 1, 0.8);
  box(g, -4, -4, 0, LY, 0, WH, 1, 0.8);
  ln("nf", open([P(0, LY, 5), P(0, 0, 5), P(LX, 0, 5)]));

  // the window, with tape across its panes
  const wq = (y0, y1, z0, z1, r) => quad([[0, y0, z0], [0, y1, z0], [0, y1, z1], [0, y0, z1]], r);
  ln("sil", wq(20, 60, 20, 56, 1.6)); ln("", wq(23, 38.8, 23, 53, 1)); ln("", wq(41.2, 57, 23, 53, 1));
  for (const y of [23, 41.2]) ln("nf lo", seg(P(0, y + 1, 24), P(0, y + 14.8, 52)) + seg(P(0, y + 14.8, 24), P(0, y + 1, 52)));
  box(g, 0, 18, 3.5, 62, 17, 19.5, 0.8, 0.6);

  // the painted strips: an outline and its fine upright strokes
  const strips = REST.map((z, k) => ({ k, x: SX + k * SW, z: tween(z), drawn: NaN, box: ln("nf", ""), hatch: ln("nf", "") }));
  function paint(s, z) {
    if (Math.abs(z - s.drawn) < 0.05) return;
    s.drawn = z;
    if (TOP - z < 1) { s.box.setAttribute("d", ""); s.hatch.setAttribute("d", ""); return; }
    s.box.setAttribute("d", quad([[s.x + 0.3, 0, z], [s.x + SW - 0.3, 0, z], [s.x + SW - 0.3, 0, TOP], [s.x + 0.3, 0, TOP]], 0.8));
    let d = "";
    for (let q = 1; q < 7; q++) { const x = s.x + q * 1.71, e = z + 1 + ((q * 5 + s.k * 3) % 4) * 0.9; if (e < TOP - 1) d += seg(P(x, 0, TOP - 1), P(x, 0, e)); }
    s.hatch.setAttribute("d", d);
  }

  // the dust sheet, rumpled on the floor
  { const pts = [[10, 22], [30, 18], [52, 21], [74, 17], [82, 34], [79, 52], [83, 68], [60, 72], [38, 69], [16, 72], [12, 54], [7, 38]].map(([x, y]) => P(x, y, 0));
    ln("", poly(fillet(pts, pts.map(() => 9))));
    ln("nf lo", open(fillet([P(18, 28, 0), P(34, 36, 0), P(50, 30, 0), P(72, 26, 0)], [0, 14, 14, 0]).slice(0, 16)) + open([P(14, 60, 0), P(26, 54, 0), P(36, 62, 0)]) + seg(P(70, 64, 0), P(78, 58, 0))); }

  // the roller: a sleeve against the wall, its wire frame, and the pole down to the floor
  const rol = mk("g", {}, g), pole = ln("sil", "", rol), sleeve = ln("sil", "", rol), end = ln("nf", "", rol), wire = ln("nf sil", "", rol);
  const RR = 3.4, HW = 5.6, yz = (x, z, r) => { const o = []; for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; o.push(P(x, 4 + r * Math.cos(a), z + r * Math.sin(a))); } return o; };
  let last = "";
  function roll(x, z) {
    const key = x.toFixed(2) + "," + z.toFixed(2);
    if (key === last) return;
    last = key;
    sleeve.setAttribute("d", poly(hull(yz(x - HW, z, RR).concat(yz(x + HW, z, RR)))));
    end.setAttribute("d", poly(yz(x + HW, z, RR - 1)));
    const hz = z * 0.8 - 2;
    wire.setAttribute("d", open(fillet([P(x + HW, 4, z), P(x + HW + 2.4, 4, z), P(x + HW + 2.4, 11, hz), P(x, 11, hz), P(x, 4 + 7.4, hz - 3)], [0, 2, 3, 3, 0]).slice(0, -1)));
    const a = P(x, 11, hz), b = P(x, 30, 1), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * 1.5, ny = (dx / l) * 1.5;
    pole.setAttribute("d", poly(fillet([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], [1.4, 1.4, 1.4, 1.4])));
  }
  for (const e of [pole, sleeve, wire]) e.classList.add("hi");

  // a pot: a tin, its rim, and the lid or the paint inside
  const at = (x, y, r) => circ(r, 48).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const pot = (x, y, r, z0, h, lid) => {
    put(solid(g), prism(P, front, at(x, y, r), null, z0, z0 + h));
    put(solid(g), prism(P, front, at(x, y, r + 0.6), at(x, y, r - 1.4), z0 + h, z0 + h + 1.2));
    ln(lid ? "nf lo" : "nf", poly(ringAt(P, at(x, y, r - 1.4), z0 + h + 1.2)));
  };
  pot(16, 42, 6, 0, 11, true); pot(16, 42, 5.4, 12.2, 9, true); pot(27, 62, 7, 0, 12, false);

  // the stepladder: back legs, treads, front legs, cap
  const lean = (x0, y, x1, z1) => ln("sil", poly(hull(ringAt(P, rrect(x0 - 1.2, y - 1.1, x0 + 1.2, y + 1.1, 0.5, 3), 0).concat(ringAt(P, rrect(x1 - 1.2, y - 1.1, x1 + 1.2, y + 1.1, 0.5, 3), z1)))));
  const Y0 = 44, Y1 = 62, HZ = 42;
  lean(44, Y0 + 1, 57, HZ); lean(44, Y1 - 1, 57, HZ); ln("nf", seg(P(48, Y0 + 2, 13), P(48, Y1 - 2, 13)));
  lean(78, Y0, 63, HZ);
  for (let k = 1; k <= 4; k++) { const z = k * 8.2, x = 78 - (15 * z) / HZ; box(g, x - 4, Y0 + 1, x + 2.4, Y1 - 1, z, z + 1.8, 0.6, 0.6); }
  lean(78, Y1, 63, HZ);
  box(g, 54, Y0 - 2, 66, Y1 + 2, HZ, HZ + 2.6, 1.2, 1);

  const px = spring(SX + (RX) * SW), pz = spring(RZ);
  const B = register(stage, (dt, now) => {
    const a = stepS(px, dt), b = stepS(pz, dt);
    let m = a || b;
    roll(px.x, pz.x);
    for (const s of strips) { paint(s, tval(s.z, now)); if (!tdone(s.z, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  const o = P(0, 0, 0), ux = P(1, 0, 0), uz = P(0, 0, 1);
  function aim(p) {
    const now = performance.now();
    let k = 1, z = RZ;
    if (p) { const x = (p[0] - o[0]) / (ux[0] - o[0]); z = clamp((p[1] - o[1] - x * (ux[1] - o[1])) / (uz[1] - o[1]), LOW, TOP - 4); k = clamp(Math.floor((x - SX) / SW), 0, N - 1); }
    // everything to the left of the roller is done, its own strip down to it, the rest still bare
    let area = 0;
    for (const s of strips) { const t = s.k < k ? LOW : s.k === k ? z : TOP; area += TOP - t; tset(s.z, t, now, p ? Math.abs(s.k - k) * stag : 0); }
    px.t = SX + (k + 0.5) * SW; pz.t = z;
    read.textContent = p ? ((area * SW) / 320).toFixed(1) + " m²" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "renovationroom",
  means: "A room being done up: the roller goes to the pointer on the wall, and the wall is painted strip by strip as far as it.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[290, 130], [240, 110], [215, 90], null],
  mount,
});
