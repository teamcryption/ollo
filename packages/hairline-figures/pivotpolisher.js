/**
 * Pivot polisher: an optician's polishing machine, a cabinet with a round lap
 * on its top and a post at the back corner carrying a long overarm. The arm
 * swings on the post, its spindle riding over the lap. The pointer is where
 * the spindle should press: the arm sweeps round toward it on a spring, and
 * the read-out gives the arm's angle. At rest the arm lies part-way across,
 * bright. The slider is how quickly the arm follows.
 *
 * The pattern: a continuous aim (spotlights); the hit is on the lap's plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOPZ = 40, LAPZ = 47, PX = -36, PY = -30, POSTZ = 62, L = 68, AW = 5, REST = 32, A0 = 12, A1 = 78;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const deg = (r) => (r * 180) / Math.PI;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-46, -42, 0], [46, 42, 0], [46, -42, 0], [-46, 42, 0], [PX, PY, 80], [40, 30, 80]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const cyl = (x, y, r, z0, z1, b = 1.2) => put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));

  box(-46, -42, 46, 42, 0, TOPZ, 6, 2);
  // a drain groove on the cabinet top and a door seam on its front
  mk("path", { d: poly(ringAt(P, disc(6, 6, 36, 48), TOPZ)), class: "nf lo" }, g);
  box(PX - 7, PY - 7, PX + 7, PY + 7, TOPZ, POSTZ, 4, 1.5);
  cyl(6, 6, 30, TOPZ, LAPZ - 2, 2);
  cyl(6, 6, 24, LAPZ - 2, LAPZ, 1.5);
  const spindle = solid(g), arm = solid(g), cap = solid(g), knob = solid(g);
  arm.sil.classList.add("hi");
  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function rot(ring, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return ring.map((q) => ({ u: PX + q.u * c - q.v * s, v: PY + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  }
  function draw() {
    if (th.x === last) return;
    last = th.x;
    const a = (th.x * Math.PI) / 180, ex = PX + (L - 6) * Math.cos(a), ey = PY + (L - 6) * Math.sin(a);
    put(spindle, prism(P, front, disc(ex, ey, 4.5, 24), disc(ex, ey, 3.3, 24), LAPZ, POSTZ));
    put(arm, prism(P, front, rot(rrect(-6, -AW, L, AW, AW, 10), a), rot(rrect(-4.8, -AW + 1.2, L - 1.2, AW - 1.2, AW - 1.2, 10), a), POSTZ, POSTZ + 6));
    put(cap, prism(P, front, disc(PX, PY, 4, 24), disc(PX, PY, 2.8, 24), POSTZ + 6, POSTZ + 10));
    put(knob, prism(P, front, disc(ex, ey, 3, 20), disc(ex, ey, 2, 20), POSTZ + 6, POSTZ + 14));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { over = false; th.t = REST; read.textContent = "rest"; B.wake(); return; }
    const [x, y] = unproj(C, p[0], p[1], LAPZ), r = Math.hypot(x - 6, y - 6);
    if (r > 60) return aim(null);
    over = true;
    th.t = clamp(deg(Math.atan2(y - PY, x - PX)), A0, A1);
    read.textContent = Math.round(th.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "pivotpolisher",
  means: "An optician's pivot polisher: the overarm swings on its post so the spindle sweeps across the lap toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[143, 160], [210, 172], [285, 160], null],
  mount,
});
