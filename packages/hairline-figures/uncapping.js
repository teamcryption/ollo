/**
 * Uncapping tank: a stainless tank with a frame rest across its mouth and a
 * honeycomb frame standing upright on the rest. A heated knife lies across
 * the frame's face; the pointer's height sets how far down it has sliced:
 * above the blade the wax cap is off and the cells show, below it the cap is
 * still on. At rest the knife has taken the top third, bright. The slider is
 * how deep the knife may go.
 *
 * The pattern: a continuous reach on one spring; the hit is the pointer's
 * screen height, which never moves with the drawing.
 */
const {
  Cam, clamp, facing, fit, lerp, poly, prism, proj, put, rings, rrect, ringAt, spring, stepS,
  disposer, mk, pointer, register, solid,
} = HL;

const TX = 70, TY0 = -10, TY1 = 46, TZ = 26, FX0 = 33, FX1 = 38, FZ0 = 29, FZ1 = 86;
const CY0 = 1, CY1 = 35, CZ0 = 33, CZ1 = 81, KT = 4, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[0, TY0, 0], [TX, TY1, 0], [TX, TY0, 0], [0, TY1, 0], [FX0, 0, FZ1], [FX1, 36, FZ1], [41, 58, CZ1], [41, 58, CZ0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };

  // the tank, its open mouth, a drain valve, and the frame rest across it
  const tank = box(0, TY0, TX, TY1, 0, TZ, 8, 2);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(4, TY0 + 4, TX - 4, TY1 - 4, 5, 6), TZ)) }, tank.g);
  box(54, TY1, 60, TY1 + 5, 4, 10, 2, 0.6);
  box(FX0 - 1, TY0 + 1, FX1 + 1, TY1 - 1, TZ, FZ0, 1.2, 0.5);
  // the frame standing on the rest: bars, then the comb in it
  const frame = box(FX0, -2, FX1, 38, FZ0, FZ1, 1.6, 0.6);
  const face = (y, z) => P(FX1, y, z);
  mk("path", { class: "nf lo", d: poly([face(CY0, CZ0), face(CY1, CZ0), face(CY1, CZ1), face(CY0, CZ1)]) }, frame.g);
  const cells = mk("path", { class: "nf lo" }, frame.g);
  const cap = solid(g), knife = solid(g), handle = solid(g);
  knife.sil.classList.add("hi");

  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const kz = lerp(CZ1 - KT, CZ0 + 1, t);
    // cells above the blade: the cap is off there
    let d = "";
    for (let r = 0; r < 13; r++) for (let c = 0; c < 8; c++) {
      const yc = CY0 + 3 + c * 4.3 + (r % 2 ? 2.15 : 0), zc = CZ0 + 2.5 + r * 3.7;
      if (yc > CY1 - 2 || zc > CZ1 - 2 || zc - 2 < kz + KT) continue;
      const h = [];
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + Math.PI / 6; h.push(face(yc + 2.1 * Math.cos(a), zc + 2.1 * Math.sin(a))); }
      d += poly(h);
    }
    cells.setAttribute("d", d);
    // the wax cap still on, from the bottom bar up to the blade
    const [cr, ci] = rings(FX1, CY0, FX1 + 1.4, CY1, 0.6, 0.3);
    put(cap, prism(P, front, cr, ci, CZ0, Math.max(CZ0 + 0.5, kz)));
    const [kr, ki] = rings(FX1 + 1.4, -8, FX1 + 3, 44, 0.7, 0.3);
    put(knife, prism(P, front, kr, ki, kz, kz + KT));
    const [hr, hi] = rings(FX1 + 0.6, 44, FX1 + 3.8, 60, 1.5, 0.6);
    put(handle, prism(P, front, hr, hi, kz - 0.5, kz + KT + 0.5));
  }
  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  draw(REST);
  read.textContent = "rest";

  const yTop = P(FX1, 18, CZ1)[1], yBot = P(FX1, 18, CZ0)[1];
  function move([sx, sy]) {
    if (Math.abs(sx - 200) > 150 || sy < 10 || sy > 312) return leave();
    const t = clamp((sy - yTop) / (yBot - yTop), 0.05, 1) * lerp(0.5, 1, reach);
    sp.t = t;
    read.textContent = Math.round(t * 100) + "%";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "uncapping",
  means: "An uncapping tank: a heated knife slices the wax cap off an upright honeycomb frame, down as far as the pointer.",
  rules: [1, 3, 5, 8],
  range: [0, 1, 1],
  tour: [[207, 100], [207, 146], [207, 124], null],
  mount,
});
