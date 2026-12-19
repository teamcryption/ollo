/**
 * Climate chamber: a tall stand-alone environmental test chamber on a
 * plinth, with a control column at its side and a heavy door, windowed and
 * handled, hinged on its left edge. Inside are wire shelves with sample
 * boxes. The pointer's place across the figure swings the door open toward
 * it. At rest the door is shut but for a crack and the panel lamp is lit.
 * The slider is how far the door can swing.
 *
 * The pattern: one part turning on a hinge (a continuous spring); the hit is
 * the pointer's screen x, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 64, D = 58, H = 126, PW = 16, HX = 2, DW = 60, DT = 4, Z0 = 12, Z1 = 118, REST = 9;
const box = (P, front, x0, y0, x1, y1, z0, z1, r = 3, b = 1.2) => {
  const [o, i] = rings(x0, y0, x1, y1, r, b);
  return prism(P, front, o, i, z0, z1);
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 1.62);
  const far = [HX + DW * Math.cos(rad(100)), D + DW * Math.sin(rad(100))];
  fit(C, [[0, 0, 0], [W + PW, 0, 0], [W + PW, D, 0], [0, D, 0], [0, 0, H], [W + PW, 0, H], [far[0], far[1], Z0], [far[0], far[1], Z1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // plinth, body, control column
  put(solid(g), box(P, front, 2, 2, W + PW - 2, D - 2, 0, 7, 2, 1));
  put(solid(g), box(P, front, 0, 0, W, D, 7, H, 4, 1.6));
  put(solid(g), box(P, front, W, 0, W + PW, D, 7, H, 4, 1.4));
  const face = (x0, x1, z0, z1, y = D) => [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)];
  mk("path", { d: poly(face(W + 3, W + PW - 3, H - 30, H - 14)), class: "nf lo" }, g);
  const lp = P(W + PW / 2, D, H - 40);
  const lamp = mk("circle", { cx: lp[0], cy: lp[1], r: 2.4, class: "dot" }, g);
  for (const z of [H - 48, H - 55]) { const q = P(W + PW / 2, D, z); mk("circle", { cx: q[0], cy: q[1], r: 1.8, class: "dot off" }, g); }
  mk("path", { d: open([P(W + PW, 8, 20), P(W + PW, D - 8, 20)]) + open([P(W + PW, 8, 24), P(W + PW, D - 8, 24)]), class: "nf lo" }, g);
  // the open mouth, its wire shelves and the samples on them
  mk("path", { d: poly(face(6, W - 6, Z0 + 4, Z1 - 4)), class: "nf lo" }, g);
  for (const zs of [40, 66, 92]) {
    mk("path", { d: open([P(6, D - 3, zs), P(W - 9, D - 3, zs)]) + open([P(6, D - 12, zs), P(W - 18, D - 12, zs)]), class: "nf lo" }, g);
  }
  for (const [x0, x1, zs, h] of [[10, 22, 40, 10], [26, 34, 40, 14], [16, 32, 66, 8], [30, 42, 92, 8]]) put(solid(g), box(P, front, x0, D - 14, x1, D - 4, zs, zs + h, 1.5, 0.8));
  const door = mk("path", { class: "sil" }, g), win = mk("path", { class: "nf lo" }, g), grip = mk("path", { class: "nf" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    const at = (u, w, z) => P(HX + u * c - w * s, D + u * s + w * c, z);
    const pts = [];
    for (const u of [0, DW]) for (const w of [0, DT]) for (const z of [Z0, Z1]) pts.push(at(u, w, z));
    door.setAttribute("d", poly(hull(pts)));
    const outer = c - s > 0, wf = outer ? DT : 0;
    win.setAttribute("d", poly([at(14, wf, 66), at(46, wf, 66), at(46, wf, 106), at(14, wf, 106)]));
    grip.setAttribute("d", outer ? poly(hull([at(DW - 6, DT, 52), at(DW - 6, DT + 3, 52), at(DW - 6, DT, 76), at(DW - 6, DT + 3, 76), at(DW - 3, DT, 52), at(DW - 3, DT, 76)])) : "");
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const xL = P(far[0], far[1], 0)[0], xR = P(W + PW, 0, 0)[0] + 10;
  function move([sx, sy]) {
    if (sx < xL - 30 || sx > xR || sy < 6 || sy > 314) return leave();
    sp.t = lerp(4, maxA, clamp((xR - sx) / (xR - xL), 0, 1));
    door.classList.add("hi"); lamp.setAttribute("class", "dot m");
    read.textContent = Math.round(sp.t) + "°";
    B.wake();
  }
  function leave() {
    sp.t = REST;
    door.classList.remove("hi"); lamp.setAttribute("class", "dot");
    read.textContent = "rest";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; }, destroy: bag.dispose };
}

hairline({
  name: "climatechamber",
  means: "A climate test chamber: the windowed door swings open toward the pointer, showing the wire shelves and sample boxes inside.",
  rules: [1, 3, 5, 8],
  range: [60, 100, 100],
  tour: [[290, 200], [210, 180], [137, 178], null],
  mount,
});
