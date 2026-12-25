/**
 * Dental check-up: a dental chair on its pedestal, seat, leg rest and a
 * hinged backrest with a headrest, the operating lamp on a pole behind it,
 * and the instrument tray on a swing arm beside it, all on one floor plate.
 * The pointer's bearing from the tray post swings the tray arm to it on a
 * spring; as the tray comes over the patient the backrest lies back. At rest
 * the tray stands beside the chair, bright, the back half up. The slider is
 * how far the chair may recline.
 *
 * The pattern: a continuous aim (officechairs' spring, on one angle); the hit
 * is on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, rings, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 34, PY = 24, ARM = 27, SZ = 19, A0 = 60, PHI0 = 0.35;
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let span = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-32, -24, -3], [64, -24, -3], [64, 34, -3], [-32, 34, -3], [-30, -20, 66], [16, 0, 66], [PX, PY + ARM, 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blk = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6, par = g) => {
    const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(par);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  /** A slab tilted in the x–z plane: a rounded section (u along d, n across) run from y0 to y1. */
  function slab(s, px, pz, th, u0, u1, n0, n1, y0, y1) {
    const d = [Math.cos(th), Math.sin(th)], nn = [-Math.sin(th), Math.cos(th)];
    const map = (ring, y) => ring.map((q) => P(px + q.u * d[0] + q.v * nn[0], y, pz + q.u * d[1] + q.v * nn[1]));
    const ring = rrect(u0, n0, u1, n1, 1.6, 4), inner = rrect(u0 + 0.8, n0 + 0.8, u1 - 0.8, n1 - 0.8, 0.8, 4);
    put(s, { sil: poly(hull(map(ring, y0).concat(map(ring, y1)))), crease: poly(map(inner, y1)) });
  }

  blk(-32, -24, 64, 34, -3, 0, 6, 2);
  put(solid(g), prism(P, front, at(circ(2.2, 16), -26, -18), null, 0, 64));
  blk(10, -8, 30, 8, 0, 3, 2, 0.8);
  blk(14, -5, 26, 5, 3, SZ - 5, 2, 0.8);
  const back = solid(g), head = solid(g);
  blk(8, -10, 36, 10, SZ - 5, SZ, 3, 1);
  slab(solid(g), 36, SZ - 1, rad(-24), 0, 26, -5, 0, -10, 10);
  put(solid(g), prism(P, front, at(circ(2.4, 16), PX, PY), null, 0, 36));
  const arm = solid(g), tray = solid(g), tools = mk("path", { class: "nf lo" }, g);
  blk(-27, -19.5, 15, -16.5, 60, 63, 1, 0.5);
  blk(12, -16.5, 15, 0, 60, 63, 1, 0.5);
  blk(6, -7, 20, 7, 52, 59, 3.5, 1.2);
  tray.sil.classList.add("hi");

  let on = false;
  const sp = spring(PHI0);
  let drawn = NaN;
  function draw(phi) {
    if (Math.abs(phi - drawn) < 1e-4) return;
    drawn = phi;
    const t = clamp(1 - Math.abs(phi + Math.PI / 2) / (Math.PI / 2), 0, 1), a = rad(lerp(A0, A0 - 40 * span, t));
    slab(back, 8, SZ - 1, Math.PI - a, 0, 30, 0, 5, -10, 10);
    slab(head, 8, SZ - 1, Math.PI - a, 31, 40, 0.5, 4.5, -6, 6);
    const ex = PX + ARM * Math.cos(phi), ey = PY + ARM * Math.sin(phi), c = Math.cos(phi), s = Math.sin(phi);
    const band = (w, l, z0, z1) => {
      const q = [[0, -w], [l, -w], [l, w], [0, w]].map(([u, v]) => [PX + u * c - v * s, PY + u * s + v * c]);
      const pts = []; for (const z of [z0, z1]) for (const [x, y] of q) pts.push(P(x, y, z));
      return { sil: poly(hull(pts)), crease: "" };
    };
    put(arm, band(1.4, ARM, 34, 36.5));
    const [r, i] = rings(-8, -5.5, 8, 5.5, 2, 0.8);
    const turn = (ring) => ring.map((q) => ({ u: ex + q.u * c - q.v * s, v: ey + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    put(tray, prism(P, front, turn(r), turn(i), 36.5, 38.5));
    let d = "";
    for (const k of [-3, 0, 3]) d += open([P(ex - 5 * c - k * s, ey - 5 * s + k * c, 38.6), P(ex + 5 * c - k * s, ey + 5 * s + k * c, 38.6)]);
    tools.setAttribute("d", d);
    read.textContent = on ? `${Math.round(90 - lerp(A0, A0 - 40 * span, clamp(1 - Math.abs(sp.t + Math.PI / 2) / (Math.PI / 2), 0, 1)))}°` : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function set(p) {
    on = p !== null;
    sp.t = on ? clamp(Math.atan2(p[1] - PY, p[0] - PX), rad(-170), rad(70)) : PHI0;
    drawn = NaN;
    B.wake();
  }
  /** The pointer on the floor plane, read as a bearing from the tray post. */
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    return x > -40 && x < 76 && y > -32 && y < 60 && Math.hypot(x - PX, y - PY) > 6 ? [x, y] : null;
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { span = v; drawn = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "dentistvisit",
  means: "A dental check-up: the tray arm swings to the pointer, and as the tray comes over the patient the chair's back lies down.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.7, 1],
  tour: [[300, 205], [248, 227], [160, 230], null],
  mount,
});
