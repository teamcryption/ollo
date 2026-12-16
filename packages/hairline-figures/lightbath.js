/**
 * Light bath: an electric light-bath cabinet on a plinth, a head collar on its
 * lid and rows of lamps inside its doorway, closed by two doors. The pointer
 * draws the doors open: each swings out on its own spring, the one nearer the
 * pointer wider, and that one is bright. At rest one door stands ajar, bright.
 * The slider is how quickly the doors follow (a stiffer or softer spring).
 *
 * The pattern: a continuous field (terrain's falloff) over two parts; the hit
 * is on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const FX = 36, DW = 16, Z0 = 10, Z1 = 58, TOP = 64, Y0 = 4, Y1 = 36, MAX = 115;
const REST = [10, 32];
const falloff = (u) => (u <= 0.42 ? 1 - (u / 0.42) * 0.69 : u <= 1 ? 0.31 - ((u - 0.42) / 0.58) * 0.22 : 0.09);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[0, 0, 0], [FX + DW + 2, Y1 + 4, 0], [FX + DW + 2, -4, 0], [0, Y1 + 4, 0], [0, 0, TOP + 3], [FX, Y1 + 4, TOP], [FX + DW, -4, Z1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(2, 2, FX - 2, Y1 + 2, 2, 1);
  put(solid(g), prism(P, front, pr, pi, 0, 4));
  const [cr, ci] = rings(0, 0, FX, Y1 + 4, 4, 1.6);
  put(solid(g), prism(P, front, cr, ci, 4, TOP));
  const col = circ(7, 32).map((q) => ({ ...q, u: q.u + FX / 2, v: q.v + (Y1 + 4) / 2 }));
  const hole = circ(4.5, 32).map((q) => ({ ...q, u: q.u + FX / 2, v: q.v + (Y1 + 4) / 2 }));
  put(solid(g), prism(P, front, col, hole, TOP, TOP + 3));
  const face = (y, z) => P(FX, y, z);
  mk("path", { class: "nf lo", d: poly(fillet([face(Y0, Z0), face(Y1, Z0), face(Y1, Z1), face(Y0, Z1)], [2, 2, 2, 2])) }, g);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) place(mk("circle", { r: 1.3, class: "dot off" }, g), face(Y0 + 7 + c * 9, Z0 + 8 + r * 11));
  const doors = [Y0, Y1].map((yh, k) => ({ k, yh, sgn: k ? -1 : 1, el: mk("path", { class: "sil" }, g), knob: mk("circle", { r: 1.2, class: "dot off" }, g), sp: spring(REST[k], { k: 100 * value, c: 18 * Math.sqrt(value) }), last: NaN }));

  function draw(d) {
    const a = d.sp.x;
    if (Math.abs(a - d.last) < 1e-3) return;
    d.last = a;
    const r = (a * Math.PI) / 180, fx = FX + DW * Math.sin(r), fy = d.yh + d.sgn * DW * Math.cos(r);
    d.el.setAttribute("d", poly(fillet([P(FX, d.yh, Z0), P(fx, fy, Z0), P(fx, fy, Z1), P(FX, d.yh, Z1)], [1.5, 1.5, 1.5, 1.5])));
    place(d.knob, P(FX + (DW - 3) * Math.sin(r), d.yh + d.sgn * (DW - 3) * Math.cos(r), (Z0 + Z1) / 2));
  }
  const B = register(stage, (dt) => { let m = false; for (const d of doors) { if (stepS(d.sp, dt)) m = true; draw(d); } return m; });
  bag.add(B.unregister);

  function aim(p) {
    let on = 1, txt = "rest";
    const q = p && unproj(C, p[0], p[1], 0);
    if (q && q[0] > FX - 20 && Math.hypot(q[0] - FX, q[1] - (Y1 + 4) / 2) < 95) {
      const ds = doors.map((d) => Math.hypot(q[0] - FX - 8, q[1] - (d.yh + d.sgn * 8)));
      on = ds[0] < ds[1] ? 0 : 1;
      doors.forEach((d, k) => { d.sp.t = 12 + (MAX - 12) * falloff(ds[k] / 80); });
      txt = Math.round(doors[on].sp.t) + "°";
    } else doors.forEach((d, k) => { d.sp.t = REST[k]; });
    doors.forEach((d, k) => d.el.classList.toggle("hi", k === on));
    read.textContent = txt;
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { for (const d of doors) { d.sp.k = 100 * v; d.sp.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "lightbath",
  means: "An electric light-bath cabinet: its two doors swing open toward the pointer, the nearer one wider, showing the lamps.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[278, 260], [211, 294], [245, 277], null],
  mount,
});
