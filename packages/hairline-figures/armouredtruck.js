/**
 * Armoured van: a heavy box van with a short cab, its back two steel vault
 * doors on hinges at either side, stacked bars inside. The pointer near the
 * back swings both doors open, the near one leading; away they settle with
 * one door just ajar. The near door is bright. The slider is how far.
 *
 * The pattern: one part answering where the pointer stands (spring).
 */
const {
  Cam, fit, facing, fillet, hull, open, poly, prism, proj, rings, ringAt, rrect, run, unproj, clamp, lerp, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 46, W = 38, Z0 = 8, ZT = 52, DZ0 = 11, DZ1 = 48, HALF = W / 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-34, 0, 0], [L, W, 0], [L + HALF, 0, 0], [L + HALF, W, 0], [-34, W, 30], [0, 0, ZT], [L, 0, ZT]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (cx, y) => {
    const pts = [];
    for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push(P(cx + 8 * Math.cos(t), y, 8 + 8 * Math.sin(t))); }
    return poly(pts);
  };
  for (const cx of [-20, 32]) mk("path", { d: wheel(cx, 3), class: "lo" }, g);
  const foot = rrect(-34, 2, -2, W - 2, 6, 6), top = rrect(-24, 4, -2, W - 4, 5, 6), inner = rrect(-22.5, 5.5, -3.5, W - 5.5, 3.5, 6);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, Z0).concat(ringAt(P, top, 36)))), crease: open(ringAt(P, run(inner, front), 36)) });
  put(solid(g), prism(P, front, ...rings(0, 0, L, W, 4, 1.6), Z0, ZT));
  // the vault behind the doors: its opening and the stacked bars
  mk("path", { d: poly(fillet([[L, 2, DZ0], [L, W - 2, DZ0], [L, W - 2, DZ1], [L, 2, DZ1]].map((q) => P(...q)), [1.5, 1.5, 1.5, 1.5])), class: "lo" }, g);
  for (const [y0, z0] of [[6, DZ0], [16, DZ0], [26, DZ0], [11, DZ0 + 5], [21, DZ0 + 5], [16, DZ0 + 10]]) put(solid(g), prism(P, front, ...rings(L - 10, y0, L - 2, y0 + 8, 1.2, 0.6), z0, z0 + 5));
  for (const cx of [-20, 32]) mk("path", { d: wheel(cx, W - 3), class: "sil" }, g);
  // the doors: hinged at y = 1 and y = W - 1
  const doors = [1, -1].map((sgn) => ({ sgn, hy: sgn > 0 ? 1 : W - 1, sil: mk("path", { class: "sil" }, g), pan: mk("path", { class: "nf lo" }, g), sp: spring(sgn > 0 ? 3 : 16) }));
  const at = (dr, a, d, z) => P(L + 0.5 + d * Math.sin(a), dr.hy + dr.sgn * d * Math.cos(a), z);
  function draw(dr) {
    const v = dr.sp.x;
    if (v === dr.last) return;
    dr.last = v;
    const a = rad(v), w = HALF - 1;
    dr.sil.setAttribute("d", poly(fillet([[0, DZ0], [w, DZ0], [w, DZ1], [0, DZ1]].map(([d, z]) => at(dr, a, d, z)), [1.2, 1.2, 1.2, 1.2])));
    dr.pan.setAttribute("d", poly(fillet([[3, DZ0 + 4], [w - 3, DZ0 + 4], [w - 3, DZ1 - 4], [3, DZ1 - 4]].map(([d, z]) => at(dr, a, d, z)), [1, 1, 1, 1])));
  }
  doors[1].sil.classList.add("hi");
  const B = register(stage, (dt) => { let m = false; for (const dr of doors) { if (stepS(dr.sp, dt)) m = true; draw(dr); } return m; });
  bag.add(B.unregister);
  doors.forEach(draw);

  function setOpen(t) {
    doors[0].sp.t = t === null ? 3 : lerp(3, maxA * 0.85, t);
    doors[1].sp.t = t === null ? 16 : lerp(16, maxA, t);
    read.textContent = t === null ? "rest" : Math.round(doors[1].sp.t) + "°";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -40 || x > L + 40 || y < -30 || y > W + 30) return setOpen(null);
    setOpen(clamp((x + 20) / (L + 10), 0, 1));
  }
  setOpen(null);
  bag.add(pointer(stage, { move, leave: () => setOpen(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "armouredtruck",
  means: "An armoured van whose two rear vault doors swing open as the pointer nears the back, showing the stacked bars inside.",
  rules: [1, 3, 5, 8],
  range: [45, 90, 110],
  tour: [[200, 215], [265, 248], [300, 265], null],
  mount,
});
