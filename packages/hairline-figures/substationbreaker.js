/**
 * Substation breaker: a live-tank circuit breaker, a mechanism cabinet on a
 * steel stand with a porcelain interrupter column on top, a head with two
 * line pads, an operating rod beside the column and a position flag on the
 * cabinet's face. The pointer trips it: the further along the stand, the
 * further the rod drops and the flag turns from closed to open, on a spring.
 * At rest the breaker is closed, its flag bright. The slider is the rating.
 *
 * The pattern: a continuous press read along one axis of a fixed plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CZ0 = 30, CZ1 = 56, HZ = 108, FX = -5, FZ = 43, FY = 12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-18, -14, 0], [18, 14, 0], [18, -14, 0], [-18, 14, 0], [0, 0, HZ + 12], [-22, 0, HZ + 9], [22, 0, HZ + 9]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.5) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const cyl = (R, z0, z1) => put(solid(g), prism(P, front, circ(R, 32), circ(R - 0.8, 32), z0, z1));

  // the stand: four legs, far to near, then the cabinet on them
  box(-15, -12, -12, -9, 0, CZ0); box(12, -12, 15, -9, 0, CZ0); box(-15, 9, -12, 12, 0, CZ0); box(12, 9, 15, 12, 0, CZ0);
  box(-17, -13, 17, 13, CZ0, CZ1, 2.5, 1);
  mk("path", { d: poly([P(-14, 13, CZ0 + 3), P(4, 13, CZ0 + 3), P(4, 13, CZ1 - 3), P(-14, 13, CZ1 - 3)]), class: "nf lo" }, g);
  mk("path", { d: poly(Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(FX + 5.5 * Math.cos(t), FY + 1, FZ + 5.5 * Math.sin(t)); })), class: "nf lo" }, g);
  const flag = mk("path", { class: "sil hi" }, g);
  // the interrupter column: pedestal, sheds, head with its two line pads
  cyl(6, CZ1, CZ1 + 4);
  for (let k = 0; k < 7; k++) { cyl(4, CZ1 + 4 + k * 7, CZ1 + 9 + k * 7); cyl(8, CZ1 + 9 + k * 7, CZ1 + 11 + k * 7); }
  cyl(4, CZ1 + 53, HZ);
  box(-22, -3, -10, 3, HZ + 3, HZ + 6); box(-10, -6, 10, 6, HZ, HZ + 10, 3, 1.2); box(10, -3, 22, 3, HZ + 3, HZ + 6);
  // the operating rod, out of the cabinet top beside the column
  box(9, 6, 15, 12, CZ1, CZ1 + 4);
  const rod = mk("path", { class: "sil" }, g), crank = mk("path", { class: "nf lo" }, g);

  const sp = spring(0);
  let last = NaN;
  function draw(v) {
    const r = Math.round(v * 1000) / 1000;
    if (r === last) return;
    last = r;
    const dz = r * 12, zt = CZ1 + 26 - dz, pts = [];
    for (const x of [11, 13]) for (const y of [8, 10]) for (const z of [CZ1 + 4, zt]) pts.push(P(x, y, z));
    rod.setAttribute("d", poly(hull(pts)));
    crank.setAttribute("d", seg(P(12, 9, zt), P(5, 4, zt + 3 - dz * 0.4)));
    const a = (r * Math.PI) / 2, ca = Math.cos(a), sa = Math.sin(a);
    const q = (u, w) => P(FX + u * ca - w * sa, FY + 1.3, FZ + u * sa + w * ca);
    flag.setAttribute("d", poly([q(-7, -1.2), q(7, -1.2), q(7, 1.2), q(-7, 1.2)]));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -55 || x > 55 || y < -45 || y > 45) return -1;
    return clamp((x + 20) / 40, 0, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? 0 : p;
    read.textContent = p < 0 ? "rest" : Math.round(p * top) + " kV";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "substationbreaker",
  means: "A substation breaker: the pointer trips it, the operating rod drops and the position flag turns open.",
  rules: [1, 3, 5, 8],
  range: [72, 145, 245],
  tour: [[150, 200], [220, 220], [260, 250], null],
  mount,
});
