/**
 * Mobile clinic: a van with a tall clinic body, a cab with a sloped
 * windscreen, a sliding side door marked with a heart, wheels, and an awning
 * rolled out from a housing along its roof. The pointer's distance out from
 * the van's side sets how far the awning rolls out; the door slides and the
 * step pulls out with it. At rest the awning is part way out, its edge bright.
 * The slider is the awning's longest reach.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Y1 = 36, ZB = 9, ZT = 46, REST = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxL = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[0, 0, 0], [92, 0, 0], [0, Y1 + 42, 0], [92, Y1 + 42, 0], [0, 0, ZT + 6], [60, Y1 + 42, ZT - 8]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const face = (pts) => poly(pts.map(([x, z]) => P(x, Y1, z)));

  // the clinic body and the cab, its windscreen sloping back
  const body = box(g, 0, 0, 66, Y1, ZB, ZT, 4, 1.6);
  const cab = solid(g), foot = rrect(64, 0, 92, Y1, 5, 6), top = rrect(64, 1, 76, Y1 - 1, 4, 6);
  cab.sil.setAttribute("d", poly(hull(ringAt(P, foot, ZB).concat(ringAt(P, foot, 27), ringAt(P, top, ZT - 4)))));
  mk("path", { class: "nf lo", d: face([[68, 29], [77, 29], [77, 40], [70, 40]]) + seg(P(92, 4, 27), P(92, Y1 - 4, 27)) + seg(P(66, Y1, ZB + 2), P(66, Y1, ZT - 6)) }, cab.g);
  // the heart on the body, the doorway and the door
  const hx = 14, hz = 26, heart = [];
  for (let i = 0; i <= 32; i++) { const t = (i / 32) * Math.PI * 2; heart.push([hx + 0.42 * 16 * Math.sin(t) ** 3, hz + 0.42 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); }
  mk("path", { class: "nf lo", d: face(heart) + face([[32, ZB + 1], [48, ZB + 1], [48, ZT - 6], [32, ZT - 6]]) }, body.g);
  const door = mk("path", {}, g), doorWin = mk("path", { class: "nf lo" }, g);
  // the wheels, as discs on the near side
  for (const wx of [16, 80]) {
    const ring = (y) => Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(wx + 8 * Math.cos(t), y, 8 + 8 * Math.sin(t)); });
    const w = solid(g); w.sil.setAttribute("d", poly(hull(ring(Y1 - 5).concat(ring(Y1 + 0.5)))));
    mk("path", { class: "nf lo", d: poly(Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return P(wx + 3.5 * Math.cos(t), Y1 + 0.5, 8 + 3.5 * Math.sin(t)); })) }, w.g);
  }
  const step = solid(g);
  box(g, 4, Y1 - 3, 62, Y1 + 1, ZT - 4, ZT + 1, 2, 0.8); // the awning's housing
  const arms = mk("path", { class: "nf" }, g), awn = mk("path", { class: "sil hi" }, g), hem = mk("path", { class: "nf lo" }, g);

  const L = spring(REST);
  let last = NaN;
  function draw(l) {
    if (l === last) return;
    last = l;
    const f = clamp(l / 40, 0, 1), dx = 15 * f;
    door.setAttribute("d", face([[32 - dx, ZB + 1], [48 - dx, ZB + 1], [48 - dx, ZT - 6], [32 - dx, ZT - 6]]));
    doorWin.setAttribute("d", face([[36 - dx, 30], [44 - dx, 30], [44 - dx, 36], [36 - dx, 36]]));
    const [sr, si] = rings(33, Y1 - 2, 47, Y1 + 1 + 9 * f, 1.5, 0.6);
    put(step, prism(P, front, sr, si, 5.5, 7.5));
    const y = Y1 + l, z = ZT - 1 - l * 0.22, A = [P(6, Y1, ZT - 1), P(60, Y1, ZT - 1), P(60, y, z), P(6, y, z)];
    awn.setAttribute("d", poly(A));
    hem.setAttribute("d", seg(P(6, y, z - 2), P(60, y, z - 2)) + seg(P(6, y, z), P(6, y, z - 2)) + seg(P(60, y, z), P(60, y, z - 2)));
    arms.setAttribute("d", seg(P(8, Y1, 26), P(8, y - 1, z)) + seg(P(58, Y1, 26), P(58, y - 1, z)));
    read.textContent = l === REST && L.t === REST ? read.textContent : Math.round(l * 6) + "cm";
  }

  const B = register(stage, (dt) => { const m = stepS(L, dt); draw(L.x); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -8 || x > 100 || y < 4 || y > Y1 + 60) return leave();
    L.t = clamp(y - Y1 + 6, 2, maxL);
    B.wake();
  }
  function leave() { L.t = REST; read.textContent = "rest"; B.wake(); }
  draw(REST);
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxL = v; L.t = Math.min(L.t, v); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "mobileclinic",
  means: "A mobile clinic van: the pointer's distance from its side rolls the awning out, and the door slides and the step pulls out with it.",
  rules: [1, 3, 5, 8],
  range: [20, 40, 40],
  tour: [[172, 206], [140, 222], [91, 246], null],
  mount,
});
