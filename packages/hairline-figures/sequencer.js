/**
 * DNA sequencer: a sleek benchtop instrument, its body tapering to a
 * sloped back on a slim plinth, a touchscreen high on its front and a slot
 * under it. A thin tray carrying a glass flow cell slides out of the slot
 * to meet the pointer, on its spring. At rest the tray peeks out, its lip
 * bright. The slider is how far the tray can reach.
 *
 * The pattern: one part answering where the pointer stands (terrain); the
 * hit is on the fixed plane through the tray, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, proj, prism, rings, ringAt, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 66, D = 48, H = 54, TOPX = 44, AJAR = 7, TZ0 = 13, TZ1 = 15.5, TX0 = 17, TX1 = 45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [TX0, D + 40, 0], [TX1, D + 40, 0], [0, 0, H], [TOPX, D, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // plinth, then the body: a foot ring and a narrower top ring, hulled
  const [pr, pi] = rings(2, 2, W - 2, D - 2, 10, 1.2);
  put(solid(g), prism(P, front, pr, pi, 0, 2.5));
  const foot = rrect(0, 0, W, D, 12, 14), top = rrect(0, 0, TOPX, D, 10, 14), inner = rrect(1.8, 1.8, TOPX - 1.8, D - 1.8, 8.2, 14);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 2.5).concat(ringAt(P, top, H)))), crease: open(ringAt(P, run(inner, front), H)) });

  // the front's marks: the touchscreen and the slot
  const face = (x0, z0, x1, z1, r) => poly(fillet([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [r, r, r, r], 3).map(([x, z]) => P(x, D, z)));
  mk("path", { class: "nf lo", d: face(14, 30, 36, 47, 2.5) + face(TX0 - 2, TZ0 - 1.5, TX1 + 2, TZ1 + 1.5, 1) }, g);

  // the tray, the flow cell on it with its lanes, the lip
  const tray = solid(g), cell = solid(g), lanes = mk("path", { class: "nf lo" }, g), lip = solid(g);
  lip.sil.classList.add("hi");
  const sp = spring(AJAR);
  let last = NaN;
  function draw(s) {
    const v = Math.round(s * 100) / 100;
    if (v === last) return;
    last = v;
    const yf = D + v;
    put(tray, prism(P, front, ...rings(TX0, D, TX1, yf, 1, 0.6), TZ0, TZ1));
    const gy1 = yf - 3, gy0 = Math.max(D + 1, gy1 - 30);
    if (gy1 - gy0 > 2.5) {
      put(cell, prism(P, front, ...rings(TX0 + 4, gy0, TX1 - 4, gy1, 1.2, 0.6), TZ1, TZ1 + 1));
      let d = "";
      for (let k = 1; k < 5; k++) { const x = TX0 + 4 + k * (TX1 - TX0 - 8) / 5; d += seg(P(x, gy0 + 1.5, TZ1 + 1), P(x, gy1 - 2, TZ1 + 1)); }
      lanes.setAttribute("d", d);
    } else { put(cell, { sil: "", crease: "" }); lanes.setAttribute("d", ""); }
    put(lip, prism(P, front, ...rings(TX0 - 1, yf, TX1 + 1, yf + 2.5, 1, 0.6), TZ0 - 1, TZ1 + 2));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  draw(AJAR);

  // the hit: the pointer on the tray's plane; how far in front of the slot it stands is how far the tray reaches
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ1);
    if (x < -15 || x > W + 15 || y < -30 || y > D + 55) return leave();
    sp.t = clamp(y - D + 6, AJAR, reach);
    read.textContent = Math.round((100 * sp.t) / reach) + "%";
    B.wake();
  }
  function leave() { sp.t = AJAR; read.textContent = "rest"; B.wake(); }
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "sequencer",
  means: "A benchtop DNA sequencer: the flow-cell tray slides out of its slot to meet the pointer, on a spring.",
  rules: [1, 3, 5, 6],
  range: [24, 34, 40],
  tour: [[162, 229], [125, 230], [65, 239], null],
  mount,
});
