/**
 * Tank wagon: a rail tank car, one long cylinder with domed heads lying on
 * an underframe over two bogies, a filling dome on top closed by a hinged
 * lid. The pointer nearing the wagon swings the lid open and the liquid
 * line on the barrel climbs, both on springs, more the nearer it comes; the
 * read-out gives how full it is. At rest the lid stands ajar, bright, and
 * the barrel is a third full. The slider is how far the lid may open.
 *
 * The pattern: a continuous reach with a falloff (springs); the hit is the
 * pointer's distance to the wagon's footprint on the ground plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 120, R = 17, ZF = 13, ZC = ZF + R + 1, DX = L / 2, DR = 7, LR = 7.5, REST = [22, 0.34];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.0);
  const topZ = ZC + R + 6;
  fit(C, [[-8, -12, 0], [L + 8, 12, 0], [L + 8, -12, 0], [-8, 12, 0], [DX - DR - 1, 0, topZ + 2 * LR + 2], [0, 0, ZC + R], [L, 0, ZC + R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (const x0 of [6, L - 34]) {
    const [r, i] = rings(x0, -9, x0 + 28, 9, 3, 1);
    put(solid(g), prism(P, front, r, i, 1, ZF - 4));
  }
  const [fr, fi] = rings(-8, -10, L + 8, 10, 3, 1.2);
  put(solid(g), prism(P, front, fr, fi, ZF - 4, ZF));
  // the barrel: rings across x, the heads a little smaller, hulled into one silhouette
  const xring = (x, r) => Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * Math.PI * 2; return P(x, r * Math.cos(t), ZC + r * Math.sin(t)); });
  const barrel = mk("path", { d: poly(hull([...xring(0, R - 4), ...xring(4, R), ...xring(L - 4, R), ...xring(L, R - 4)])), class: "sil" }, g);
  const seam = open(xring(L - 4, R - 1.2).filter((_, i) => i < 10 || i > 27));
  mk("path", { d: seam, class: "nf lo" }, g);
  const level = mk("path", { class: "nf lo" }, g);
  // the dome, and its lid hinged on the dome's far edge
  put(solid(g), prism(P, front, disc(DX, 0, DR), disc(DX, 0, DR - 1.4), ZC + R - 3, topZ));
  const lid = mk("path", { class: "sil" }, g);
  void barrel;

  const a = spring(REST[0]), lv = spring(REST[1]);
  let lastA = NaN, lastL = NaN;
  function draw() {
    if (a.x !== lastA) {
      lastA = a.x;
      const c = Math.cos(rad(a.x)), s = Math.sin(rad(a.x)), hx = DX - LR, pts = [];
      for (const q of circ(LR, 28)) {
        const u = q.u + LR;
        for (const h of [0, 1.4]) pts.push(P(hx + u * c - h * s, q.v, topZ + u * s + h * c));
      }
      lid.setAttribute("d", poly(hull(pts)));
    }
    if (lv.x !== lastL) {
      lastL = lv.x;
      const z = ZC - R + 2 * R * lv.x, y = Math.sqrt(Math.max(0, R * R - (z - ZC) ** 2));
      level.setAttribute("d", open([P(6, y, z), P(L - 6, y, z)]));
    }
  }
  const B = register(stage, (dt) => { const m1 = stepS(a, dt), m2 = stepS(lv, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);
  draw();
  lid.classList.add("hi");

  let f = null;
  function retarget() {
    a.t = f === null ? REST[0] : clamp(REST[0] + (maxA - REST[0]) * f, 0, 110);
    lv.t = f === null ? REST[1] : clamp(REST[1] + 0.56 * f, 0.1, 0.9);
    read.textContent = f === null ? "rest" : Math.round(lv.t * 100) + "%";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZC);
    const dx = Math.max(0, -x, x - L), dy = Math.max(0, Math.abs(y) - R), r = Math.hypot(dx, dy);
    f = r > 70 ? null : r < 22 ? 1 : r < 45 ? 0.55 : 0.2;
    retarget();
  }
  retarget();
  bag.add(pointer(stage, { move, leave: () => { f = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "tankwagon",
  means: "A rail tank wagon: as the pointer nears, the lid on its filling dome swings open and the liquid line on the barrel climbs.",
  rules: [1, 3, 5, 8],
  range: [50, 105, 110],
  tour: [[200, 109], [150, 150], [260, 240], null],
  mount,
});
