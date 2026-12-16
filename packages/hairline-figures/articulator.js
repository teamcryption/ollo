/**
 * Dental articulator: a lower frame with an incisal table at its front, two
 * posts at the back carrying the hinge axle, and an upper frame on that axle
 * with an incisal pin hanging from its front. The pointer's height over the
 * front is how far the upper frame should open: it swings up on its hinge
 * like a jaw, on a spring, and the read-out gives the opening at the pin in
 * millimetres. At rest it stands a little open, the upper frame bright. The
 * slider is the widest opening.
 *
 * The pattern: a hinged lid (a rotated slab), mapped from a fixed screen line.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HX = 6, HZ = 37, FL = 66, FT = 5, PIN = 60, REST = 12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amax = value;
  const C = Cam(45, 0.5, 2.6);
  const tip = (a, w) => [HX + FL * Math.cos(a * Math.PI / 180), w, HZ + FL * Math.sin(a * Math.PI / 180) + 2];
  fit(C, [[-2, -18, 0], [74, 18, 0], [74, -18, 0], [-2, 18, 0], [HX, -18, HZ + 3], tip(42, 16), tip(42, -16), tip(0, 16)], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [lr, li] = rings(-2, -18, 74, 18, 10, 2);
  put(solid(g), prism(P, front, lr, li, 0, 5));
  const tbl = rings(PIN - 1 + HX - 6, -6, PIN + HX + 5, 6, 5, 1.4);
  put(solid(g), prism(P, front, tbl[0], tbl[1], 5, 7));
  for (const y of [-14, 14]) { const [pr, pi] = rings(1, y - 3, 11, y + 3, 2.5, 1); put(solid(g), prism(P, front, pr, pi, 5, HZ - FT)); }
  const ax = (y) => Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return P(HX + 2.6 * Math.cos(t), y, HZ - 2.5 + 2.6 * Math.sin(t)); });
  mk("path", { d: poly(hull(ax(-19).concat(ax(19)))), class: "sil" }, g);
  const pin = mk("path", { class: "sil" }, g), frame = solid(g);
  frame.sil.classList.add("hi");
  const [ur, ui] = rings(-6, -17, FL, 17, 9, 2);
  const sp = spring(REST, { k: 100, c: 18 });
  let last = NaN;

  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const r = sp.x * Math.PI / 180, ca = Math.cos(r), sa = Math.sin(r);
    const M = (u, v, w) => [HX + u * ca - w * sa, v, HZ + u * sa + w * ca];
    const sil = ur.map((q) => P(...M(q.u, q.v, 0))).concat(ur.map((q) => P(...M(q.u, q.v, -FT))));
    const tilt = ui.map((q) => ({ ...q, nu: q.nu * ca }));
    put(frame, { sil: poly(hull(sil)), crease: open(run(tilt, front).map((q) => P(...M(q.u, q.v, 0)))) });
    const top = M(PIN, 0, -FT), bot = M(PIN + (HZ - FT - 7) * sa, 0, -FT - (HZ - FT - 7) * ca);
    const disc = (c, z) => Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * Math.PI * 2; return P(c[0] + 2 * Math.cos(t), c[1] + 2 * Math.sin(t), z); });
    pin.setAttribute("d", poly(hull(disc(top, top[2]).concat(disc(bot, bot[2])))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const ref = P(HX + FL, 0, HZ), zs = ref[1] - P(HX + FL, 0, HZ + 1)[1];
  function aim(p) {
    let over = false;
    if (p && Math.abs(p[0] - ref[0]) < 140) {
      over = true;
      const dz = (ref[1] - p[1]) / zs;
      sp.t = clamp(Math.asin(clamp(dz / FL, 0, 1)) * 180 / Math.PI, 0, amax);
    }
    if (!over) sp.t = REST;
    read.textContent = over ? `${Math.round(PIN * Math.sin(sp.t * Math.PI / 180))} mm` : "rest";
    B.wake();
  }
  let lastP = null;
  bag.add(pointer(stage, { move: (p) => { lastP = p; aim(p); }, leave: () => { lastP = null; aim(null); } }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { amax = v; aim(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "articulator",
  means: "A dental articulator: its upper frame opens on the rear hinge like a jaw as the pointer rises, and reads the opening.",
  rules: [1, 3, 5, 8],
  range: [18, 30, 40],
  tour: [[266, 170], [266, 107], [266, 140], null],
  mount,
});
