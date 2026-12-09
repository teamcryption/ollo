/**
 * Pad printer: a benchtop machine with a column, an arm, and a soft dome pad
 * hung on a vertical slide from a carriage on the arm, over an inked cliché
 * plate and a part to print. The pointer is where the pad should go: the
 * carriage slides along the arm to it, and the nearer the pointer to the
 * arm's line, the further the pad presses down, both on springs. At rest the
 * pad waits over the cliché, which is bright. The slider is the full stroke.
 *
 * The pattern: a continuous aim and press (spring), hit on the ground plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AY = 28, AZ = 72, UPZ = 40, PR = 9, PH = 11, CX0 = 56, CX1 = 90;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let full = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[0, 0, 0], [110, 56, 0], [110, 0, 0], [0, 56, 0], [6, 16, 94], [100, AY, AZ + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return put(solid(par), prism(P, front, o, i, z0, z1)); };
  box(0, 0, 110, 56, 6, 2, 0, 6);
  box(6, 16, 24, 40, 4, 1.5, 6, 94);
  // the cliché plate with its etched image, the ink cup, the part to print
  const cliche = solid(g), [kr, ki] = rings(34, 16, 70, 40, 2, 0.8);
  put(cliche, prism(P, front, kr, ki, 6, 8));
  mk("path", { d: poly(ringAt(P, rrect(52, 22, 66, 34, 2, 4), 8)), class: "nf lo" }, g);
  put(solid(g), prism(P, front, disc(41, AY, 4.5), disc(41, AY, 3), 8, 13));
  put(solid(g), prism(P, front, disc(88, AY, 8), disc(88, AY, 6), 6, 10));
  // the moving head: rod, mount, pad dome
  const rod = solid(g), mnt = solid(g), pad = mk("path", { class: "sil" }, g);
  // the arm and the carriage riding it
  box(24, AY - 5, 100, AY + 5, 3, 1, AZ, AZ + 10);
  const car = solid(g);

  const cx = spring(60), pz = spring(UPZ - 6);
  let lastKey = "";
  function draw() {
    const key = cx.x.toFixed(2) + "," + pz.x.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    const x = cx.x, zb = pz.x, zt = zb + PH, pts = [];
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); pts.push(...ringAt(P, disc(x, AY, Math.max(0.3, PR * Math.sin(a)), 24), zb + PH * (1 - Math.cos(a)))); }
    pad.setAttribute("d", poly(hull(pts)));
    const [mr, mi] = rings(x - 5, AY - 5, x + 5, AY + 5, 2, 0.8);
    put(mnt, prism(P, front, mr, mi, zt, zt + 4));
    put(rod, prism(P, front, disc(x, AY, 1.8, 16), disc(x, AY, 1, 16), zt + 4, AZ));
    const [cr, ci] = rings(x - 7, AY - 7, x + 7, AY + 7, 2.5, 1);
    put(car, prism(P, front, cr, ci, AZ - 2, AZ + 12));
  }

  const Bk = register(stage, (dt) => { const a = stepS(cx, dt), b = stepS(pz, dt); draw(); return a || b; });
  bag.add(Bk.unregister);

  let over = null;
  function retarget() {
    const press = over ? over[1] * full : 0;
    const surf = over && Math.abs(over[0] - 88) < 8 ? 10 : 8;
    cx.t = over ? over[0] : 60;
    pz.t = over ? lerp(UPZ, surf + 0.5, press) : UPZ - 6;
    cliche.sil.classList.toggle("hi", !over);
    pad.classList.toggle("hi", !!over);
    read.textContent = over ? Math.round(press * 100) + "%" : "rest";
    Bk.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      const inside = x > -10 && x < 125 && y > -15 && y < 70;
      over = inside ? [clamp(x, CX0, CX1), clamp(1 - Math.abs(y - AY) / 30, 0, 1)] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { full = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "padprinter",
  means: "A benchtop pad printer: the pad slides along its arm to the pointer and presses down onto the cliché or the part.",
  rules: [1, 3, 5, 6, 8],
  range: [0.4, 0.9, 1],
  tour: [[201, 235], [243, 256], [272, 270], null],
  mount,
});
