/**
 * Hospital drop-off: a tall hospital block with window rows, a heart on its
 * face and sliding entrance doors, a high flat canopy on two posts over the
 * kerb, and a car pulled up in the drop-off bay. A wheelchair has rolled out
 * beside the car. The pointer stands on the forecourt and the wheelchair rolls
 * to it, wheels turning, up the dropped kerb; the doors slide open as it nears
 * them. At rest the chair waits by the car and the heart is bright.
 *
 * The pattern: a part following the pointer along one axis (spring).
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BY = 18, BH = 72, CX = 22, DX0 = 12, DX1 = 32, DH = 20, DOOR = 29, START = 58, RZ = 40, KY = 42, WR = 7.5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[-8, -28, -3], [104, -28, -3], [-8, 72, -3], [104, 72, -3], [0, -24, BH + 2], [100, -24, BH + 2], [100, BY, BH + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, parent) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent || g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const onY = (y, pts) => poly(pts.map(([x, z]) => P(x, y, z)));
  const onX = (x, pts) => poly(pts.map(([y, z]) => P(x, y, z)));
  const rect = (a0, z0, a1, z1) => [[a0, z0], [a1, z0], [a1, z1], [a0, z1]];
  const ringYZ = (x, cy, cz, r) => { const pts = []; for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; pts.push(P(x, cy + r * Math.cos(t), cz + r * Math.sin(t))); } return poly(pts); };
  const ringXZ = (cx, y, cz, r) => { const pts = []; for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; pts.push(P(cx + r * Math.cos(t), y, cz + r * Math.sin(t))); } return poly(pts); };

  // the ground slab, the drop-off bay marked on the road
  box(-8, -28, 104, 72, 5, 2, -3, 0);
  mk("path", { class: "nf dash", d: poly([P(40, 42, 0), P(100, 42, 0), P(100, 68, 0), P(40, 68, 0)]) }, g);

  // the hospital block: window rows on both faces, a heart over the entrance, a helipad ring on the roof
  box(0, -24, 100, BY, 3, 1.6, 0, BH);
  const win = [];
  [[48, 56], [60, 68]].forEach(([z0, z1]) => [38, 52, 66, 80].forEach((x) => win.push(onY(BY, rect(x, z0, x + 10, z1)))));
  [[6, 14], [20, 28], [34, 42], [48, 56], [60, 68]].forEach(([z0, z1]) => [-20, -6, 8].forEach((y) => win.push(onX(100, rect(y, z0, y + 9, z1)))));
  const pad = [];
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; pad.push(P(55 + 13 * Math.cos(a), -3 + 13 * Math.sin(a), BH)); }
  mk("path", { class: "nf lo", d: win.join("") + poly(pad) + onY(BY, rect(DX0 - 1, 0, DX1 + 1, DH + 1)) }, g);
  const hp = fillet([[0, -7], [8, 1], [7, 5.5], [4, 7.5], [0, 4.5], [-4, 7.5], [-7, 5.5], [-8, 1]], [1, 0, 2.8, 2.8, 1, 2.8, 2.8, 0], 4);
  const heart = mk("path", { class: "nf sil", d: onY(BY, hp.map(([x, z]) => [CX + x, 55 + z])) }, g);

  // the sliding doors, two panels in the opening
  const panels = [mk("path", {}, g), mk("path", {}, g)];
  let doorLast = NaN;
  function drawDoors(o) {
    o = Math.round(o * 40) / 40;
    if (o === doorLast) return;
    doorLast = o;
    const s = o * 9, m = (DX0 + DX1) / 2;
    panels[0].setAttribute("d", onY(BY + 0.2, rect(DX0 - s, 1.5, m - s, DH)));
    panels[1].setAttribute("d", onY(BY + 0.2, rect(m + s, 1.5, DX1 + s, DH)));
  }

  // the kerb, the canopy's posts and its flat roof reaching back to the wall
  box(-6, BY, 62, KY, 3, 1.2, 0, 1.5);
  box(2.5, 33.5, 5.5, 36.5, 1.5, 0.5, 1.5, RZ);
  box(48.5, 33.5, 51.5, 36.5, 1.5, 0.5, 1.5, RZ);
  box(-2, BY, 56, 39, 3, 1.4, RZ, RZ + 3);

  // the wheelchair, facing the doors: far wheel, seat, backrest, footrests, handles, near wheel with turning spokes
  const wg = mk("g", {}, g);
  const farW = mk("path", {}, wg), seat = solid(wg), back = solid(wg), bits = mk("path", { class: "nf lo" }, wg);
  const nearW = mk("path", { class: "sil" }, wg), spokes = mk("path", { class: "nf lo" }, wg);
  let chairLast = NaN;
  function drawChair(y) {
    y = Math.round(y * 20) / 20;
    if (y === chairLast) return;
    chairLast = y;
    const K = 1.25, b = 1.5 * clamp((KY + 3 - y) / 5, 0, 1), wy = y + 2 * K, wz = b + WR, xn = CX + 6 * K;
    const Q = (dx, dy, dz) => P(CX + dx * K, y + dy * K, b + dz * K);
    farW.setAttribute("d", ringYZ(CX - 6 * K, wy, wz, WR));
    put(seat, prism(P, front, ...rings(CX - 4.5 * K, y - 6 * K, CX + 4.5 * K, y + 3 * K, 1.8, 0.7), b + 7.5 * K, b + 9 * K));
    put(back, prism(P, front, ...rings(CX - 4.5 * K, y + 3 * K, CX + 4.5 * K, y + 5 * K, 1, 0.35), b + 9 * K, b + 20 * K));
    bits.setAttribute("d", seg(Q(-3, -6, 7.5), Q(-3, -9, 3)) + seg(Q(3, -6, 7.5), Q(3, -9, 3)) + seg(Q(-3.5, -9.5, 3), Q(3.5, -9.5, 3))
      + seg(Q(4, 5, 20), Q(4, 8.5, 20)) + ringYZ(CX + 4 * K, y - 8 * K, b + 1.75, 1.75));
    nearW.setAttribute("d", ringYZ(xn, wy, wz, WR));
    const a = y / WR;
    let sp = "";
    for (let k = 0; k < 3; k++) { const t = a + (k * Math.PI) / 3, c = (WR - 1) * Math.cos(t), s = (WR - 1) * Math.sin(t); sp += seg(P(xn, wy + c, wz + s), P(xn, wy - c, wz - s)); }
    spokes.setAttribute("d", sp);
  }

  // the car in the bay
  box(44, 44, 94, 64, 5, 1.5, 3.5, 11.5);
  box(56, 46, 82, 62, 5, 1.5, 11.5, 19);
  mk("path", { class: "nf lo", d: seg(P(69, 64, 4.5), P(69, 64, 11)) + seg(P(69, 62, 12), P(69, 62, 18.5)) }, g);
  mk("path", { d: ringXZ(55, 64, 4.2, 4.2) + ringXZ(83, 64, 4.2, 4.2) }, g);

  const pos = spring(START);
  const B = register(stage, (dt) => {
    const m = stepS(pos, dt);
    drawChair(pos.x);
    drawDoors(clamp((DOOR + 18 - pos.x) / 14, 0, 1));
    return m;
  });
  bag.add(B.unregister);

  let on = null;
  function setOn(v) {
    if (v === on) return;
    on = v;
    heart.classList.toggle("hi", !v);
    [seat.sil, back.sil, nearW].forEach((el) => el.classList.toggle("hi", v));
  }
  const minY = () => START - (START - DOOR) * (0.4 + 0.6 * reach);
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -12 || x > 108 || y < BY - 4 || y > 76) return leave();
    pos.t = clamp(y, minY(), START);
    setOn(true);
    const m = Math.round((pos.t - DOOR) / 4);
    read.textContent = m < 1 ? "in" : m + " m";
    B.wake();
  }
  function leave() { pos.t = START; setOn(false); read.textContent = "rest"; B.wake(); }
  drawChair(START);
  drawDoors(0);
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "hospitalparking",
  means: "A hospital drop-off: a wheelchair rolls from the car up the kerb to the pointer, and the entrance doors slide open as it nears.",
  rules: [1, 3, 5, 8],
  range: [0, 1, 1],
  tour: [[136, 214], [150, 207], [163, 187], null],
  mount,
});
