/**
 * Clamp meter: a current clamp stood upright, a rounded body with a display
 * window and a range dial on its face, and the two C-shaped jaws on top. The
 * pointer is the conductor coming to be measured: the moving jaw swings open
 * on its hinge the nearer the pointer comes. At rest the jaws sit just parted,
 * the moving jaw bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous opening (a spring on an angle); the hit is the
 * screen distance to the jaws' rest centre, which never moves.
 */
const {
  Cam, fit, facing, poly, prism, proj, rrect, spring, stepS, clamp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PHI = -0.35, H = 64, ZC = H + 22, RJ = 16, HW = 5, TH = 1.8, MAX = 0.75, REST = 0.08;
const cu = Math.cos(PHI), su = Math.sin(PHI);
/** A point in the clamp's own plane: u across, n through, z up. */
const W = (u, n, z) => [u * cu - n * su, u * su + n * cu, z];
const turn = (ring) => ring.map((q) => ({ u: q.u * cu - q.v * su, v: q.u * su + q.v * cu, nu: q.nu * cu - q.nv * su, nv: q.nu * su + q.nv * cu }));
function band(pts, h) {
  const L = [], R = [], ang = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    ang.push(t);
    L.push([p[0] - Math.sin(t) * h, p[1] + Math.cos(t) * h]);
    R.push([p[0] + Math.sin(t) * h, p[1] - Math.cos(t) * h]);
  });
  const cap = (p, a0) => Array.from({ length: 7 }, (_, i) => [p[0] + h * Math.cos(a0 - (Math.PI * (i + 1)) / 8), p[1] + h * Math.sin(a0 - (Math.PI * (i + 1)) / 8)]);
  const n = pts.length - 1;
  return L.concat(cap(pts[n], ang[n] + Math.PI / 2), R.reverse(), cap(pts[0], ang[0] - Math.PI / 2));
}
const arc = (a0, a1) => Array.from({ length: 17 }, (_, i) => { const t = a0 + ((a1 - a0) * i) / 16; return [RJ * Math.cos(t), ZC + RJ * Math.sin(t)]; });
// the fixed jaw is the right half; the moving jaw the left, hinged at its foot
const FIXED = band(arc(-Math.PI / 2 + 0.12, Math.PI / 2 - 0.06), HW);
const MOVE = band(arc(Math.PI / 2 + 0.06, Math.PI * 1.5 - 0.12), HW);
const HX = -4, HZ = ZC - RJ;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  const ext = [W(-24, -10, 0), W(24, 10, 0), W(-24, 10, 0), W(24, -10, 0), W(RJ + HW, 0, ZC + RJ + HW), W(-RJ - HW, 0, ZC + RJ + HW)];
  ext.push(W(HX - Math.sin(MAX) * 2 * RJ - HW - 6, 0, HZ + Math.cos(MAX) * 2 * RJ + HW));
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C), Q = (u, n, z) => P(...W(u, n, z));
  const g = mk("g", {}, svg);
  const plate = (pts, n, rot) => poly(pts.map(([u, z]) => {
    if (rot) { const c = Math.cos(rot), s = Math.sin(rot), du = u - HX, dz = z - HZ; u = HX + du * c - dz * s; z = HZ + du * s + dz * c; }
    return Q(u, n, z);
  }));
  // the jaws' far halves first, then the body, then their near halves
  const backM = mk("path", { class: "sil" }, g), backF = mk("path", { class: "sil", d: plate(FIXED, -TH) }, g);
  put(solid(g), prism(P, front, turn(rrect(-24, -10, 24, 10, 8, 4)), turn(rrect(-22.2, -8.2, 22.2, 8.2, 6.2, 4)), 0, H));
  const face = (u0, z0, u1, z1, r) => poly(rrect(u0, z0, u1, z1, r, 4).map((q) => Q(q.u, 10.05, q.v)));
  mk("path", { class: "nf lo", d: face(-15, 40, 15, 56, 3) }, g);
  mk("path", { class: "nf lo", d: poly(Array.from({ length: 32 }, (_, i) => Q(8 * Math.cos((i / 32) * 6.283), 10.05, 22 + 8 * Math.sin((i / 32) * 6.283)))) }, g);
  mk("path", { class: "nf lo", d: poly([Q(-1, 10.05, 22), Q(1, 10.05, 22), Q(1, 10.05, 29), Q(-1, 10.05, 29)]) }, g);
  const frontF = mk("path", { class: "sil", d: plate(FIXED, TH) }, g), frontM = mk("path", { class: "sil" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    backM.setAttribute("d", plate(MOVE, -TH, a));
    frontM.setAttribute("d", plate(MOVE, TH, a));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const O = Q(0, 0, ZC);
  let over = null;
  function retarget() {
    sp.t = over === null ? REST : REST + over * (MAX - REST);
    frontM.classList.add("hi");
    backM.classList.add("hi");
    read.textContent = over === null ? "rest" : Math.round(over * 400) + " A";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const d = Math.hypot(p[0] - O[0], p[1] - O[1]);
      over = d > 190 ? null : clamp(1 - (d - 24) / 150, 0.02, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "clampmeter",
  means: "A clamp meter: the moving jaw swings open on its hinge the nearer the pointer comes, and the read-out gives the current.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[320, 260], [191, 68], [110, 140], null],
  mount,
});
