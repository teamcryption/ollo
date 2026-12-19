/**
 * Crash attenuator: a road-works truck with the folding cushion on its tail,
 * a long box of crush cells hinged at the back of the bed, and a beacon on
 * the cab. The pointer nearing the tail folds the cushion down behind the
 * truck, on a spring, from standing stowed to lying out flat, the nearer the
 * further; the read-out gives its angle. At rest the cushion stands stowed,
 * leaning back a little, bright. The slider is how far it may unfold.
 *
 * The pattern: a continuous reach with a falloff (spring on an angle); the
 * hit is the pointer's distance to a fixed point behind the truck, on the
 * ground plane.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, poly, prism, proj, rad, rings, circ, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 30, ZH = 18, CL = 44, CT = 14, REST = 12;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-CL - 2, -2, 0], [102, W + 2, 0], [102, -2, 0], [-CL - 2, W + 2, 0], [-CT, 0, ZH + CL + 1], [-4, W, ZH + CL + 1], [86, W / 2, 48]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cushion = mk("path", { class: "sil" }, g), face = mk("path", { class: "nf lo" }, g);
  // the truck: a low bed, the cab at the front, a beacon on its roof, the near wheels
  const [bR, bI] = rings(0, 0, 72, W, 4, 1.4);
  put(solid(g), prism(P, front, bR, bI, 8, 18));
  const [cR, cI] = rings(72, 1, 100, W - 1, 6, 1.8);
  put(solid(g), prism(P, front, cR, cI, 8, 44));
  put(solid(g), prism(P, front, disc(88, W / 2, 2.6), disc(88, W / 2, 1.6), 44, 47.5));
  const screen = [[100, 6, 30], [100, W - 6, 30], [100, W - 6, 40], [100, 6, 40]].map((q) => P(...q));
  mk("path", { d: poly(fillet(screen, [2, 2, 2, 2])), class: "nf lo" }, g);
  for (const cx of [16, 86]) {
    const pts = [];
    for (let k = 0; k < 24; k++) { const t = (k / 24) * Math.PI * 2; pts.push(P(cx + 6.5 * Math.cos(t), W, 6.5 + 6.5 * Math.sin(t))); }
    mk("path", { d: poly(pts), class: "sil" }, g);
  }

  const a = spring(REST);
  let last = NaN;
  function prof(th, i0) {
    const s = Math.sin(rad(th)), c = Math.cos(rad(th));
    const at = (u, t) => [-u * s - t * c, ZH + u * c - t * s];
    return fillet([at(i0, i0), at(CL - i0, i0), at(CL - i0, CT - i0), at(i0, CT - i0)], [2, 2, 2, 2]);
  }
  function draw() {
    if (a.x === last) return;
    last = a.x;
    const out = prof(a.x, 0), side = (y) => out.map(([x, z]) => P(x, y, z));
    cushion.setAttribute("d", poly(hull(side(2).concat(side(W - 2)))));
    const s = Math.sin(rad(a.x)), c = Math.cos(rad(a.x));
    let d = poly(prof(a.x, 1.6).map(([x, z]) => P(x, W - 2, z)));
    for (const u of [CL / 3, (2 * CL) / 3]) d += seg(P(-u * s - 1.6 * c, W - 2, ZH + u * c - 1.6 * s), P(-u * s - (CT - 1.6) * c, W - 2, ZH + u * c - (CT - 1.6) * s));
    face.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);
  draw();
  cushion.classList.add("hi");

  let f = null;
  function retarget() {
    a.t = f === null ? REST : clamp(REST + (maxA - REST) * f, REST, 90);
    read.textContent = f === null ? "rest" : Math.round(a.t) + "°";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZH), r = Math.hypot(x + 22, y - W / 2);
    f = r > 120 || x > 108 ? null : r < 34 ? 1 : r < 64 ? 0.55 : 0.2;
    retarget();
  }
  retarget();
  bag.add(pointer(stage, { move, leave: () => { f = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "attenuator",
  means: "A crash attenuator truck: the cushion of crush cells on its tail folds down behind it as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [45, 90, 90],
  tour: [[148, 80], [121, 141], [200, 200], null],
  mount,
});
