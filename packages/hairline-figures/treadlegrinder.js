/**
 * Treadle grindstone: a big sandstone wheel turning in a water trough, its
 * axle in two posts on a wooden frame, with a crank on the near end and a rod
 * down to a long treadle hinged at the back. The pointer presses the treadle:
 * the further along it, the faster the stone runs, and the stone, crank, rod
 * and treadle turn together on a spring. At rest the stone is still, bright.
 * The slider is the top speed.
 *
 * The pattern: a continuous press read along one axis of a fixed plane.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const WZ = 46, R = 30, CR = 9, ROD = 36, PVX = -40, PVZ = 5, TIP = 30, A0 = 2.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-44, -20, 0], [44, 32, 0], [-44, 32, 0], [44, -20, 0], [0, 0, WZ + R], [-R, 0, WZ], [R, 0, WZ], [TIP, 36, 30], [-44, 36, 0], [0, 32, WZ + 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const roundY = (x, y, z, r, n = 28) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t));
  });
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.5) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };

  // far side of the frame
  box(-44, -20, 44, -16, 0, 4);
  box(-2, -20, 2, -16, 4, WZ + 4);
  mk("path", { d: seg(P(0, -18, WZ), P(0, -5, WZ)), class: "nf sil" }, g);
  // the stone: rim, face, hub and a notch that shows the turn
  mk("path", { d: poly(hull(roundY(0, -5, WZ, R, 64).concat(roundY(0, 5, WZ, R, 64)))), class: "sil hi" }, g);
  mk("path", { d: poly(roundY(0, 5, WZ, R - 3, 64)) + poly(roundY(0, 5, WZ, 4, 20)), class: "nf lo" }, g);
  const notch = mk("path", { class: "nf lo" }, g);
  // the trough holds the stone's foot in water
  box(-26, -11, 26, 11, 0, 26, 3, 1.2);
  box(-44, 16, 44, 20, 0, 4);
  box(-2, 16, 2, 20, 4, WZ + 4);
  mk("path", { d: seg(P(0, 5, WZ), P(0, 30, WZ)), class: "nf sil" }, g);
  const crank = mk("path", { class: "nf sil" }, g), rod = mk("path", { class: "nf sil" }, g);
  const treadle = mk("path", { class: "sil" }, g), tcr = mk("path", { class: "nf lo" }, g);

  const sp = spring(0);
  let last = NaN;
  function draw(v) {
    const r = Math.round(v * 10) / 10;
    if (r === last) return;
    last = r;
    const a = A0 + r * 0.06;
    const ca = Math.cos(a), sa = Math.sin(a);
    notch.setAttribute("d", seg(P(6 * ca, 5, WZ + 6 * sa), P((R - 6) * ca, 5, WZ + (R - 6) * sa)));
    const px = CR * ca, pz = WZ + CR * sa, az = pz - ROD, s = (az - PVZ) / -PVX;
    crank.setAttribute("d", seg(P(0, 30, WZ), P(px, 30, pz)) + seg(P(px, 30, pz), P(px, 32, pz)));
    rod.setAttribute("d", seg(P(px, 32, pz), P(0, 32, az)));
    const z = (x) => PVZ + s * (x - PVX), pts = [];
    for (const x of [PVX - 4, TIP]) for (const y of [28, 36]) for (const dz of [0, 2]) pts.push(P(x, y, z(x) + dz));
    treadle.setAttribute("d", poly(hull(pts)));
    tcr.setAttribute("d", seg(P(PVX - 3, 35, z(PVX - 3) + 2), P(TIP - 1, 35, z(TIP - 1) + 2)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -70 || x > 70 || y < -50 || y > 70) return -1;
    return clamp((x - PVX) / (TIP - PVX), 0, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? 0 : p * top;
    read.textContent = p < 0 ? "rest" : Math.round(p * top) + " rpm";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "treadlegrinder",
  means: "A treadle grindstone: a sandstone wheel in a water trough turns faster the further along the treadle the pointer presses.",
  rules: [1, 3, 5, 8],
  range: [40, 80, 120],
  tour: [[113, 192], [187, 219], [209, 212], null],
  mount,
});
