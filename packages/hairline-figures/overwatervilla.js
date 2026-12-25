/**
 * Overwater villa: a thatched villa on piles over a lagoon cut through to the
 * seabed, a deck round it with a glass panel looking down into the water and
 * a ladder into the sea. The pointer, along the villa, lifts the hipped roof
 * off its walls to show the room inside, a bed and a glass floor. At rest the
 * roof sits closed, bright. The slider is how quickly it lifts.
 *
 * The pattern: a continuous lift (a spring); the hit is on the ground plane.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Y0 = 0, Y1 = 44, D = 22, ZW = 0, DZ = 9, WH = 11, LIFT = 22, REST = 0;
const PROF = [[0, -12], [30, -14], [70, -15], [100, -13], [120, -11]];
const X0 = 0, X1 = 120, RX0 = 52, RX1 = 84, RY0 = 10, RY1 = 34, T = 1.6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[X0, Y0, 0], [X1, Y1, -D], [X0, Y1, -D], [X1, Y0, 0], [68, 22, DZ + WH + LIFT + 16]], 200, 166);
  const P = proj(C), front = facing(C);
  const q = (x, z, y) => P(x, y, z);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.5) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };

  // the lagoon: seabed section and water, all still
  const g = mk("g", {}, svg);
  mk("path", { class: "sil", d: poly([q(X0, ZW, Y0), q(X1, ZW, Y0), q(X1, ZW, Y1), q(X0, ZW, Y1)]) }, g);
  let rp = "";
  for (const [x, y] of [[8, 10], [16, 34], [104, 14], [100, 34], [28, 6], [24, 24]]) rp += seg(q(x, ZW, y), q(x + 7, ZW, y));
  mk("path", { class: "nf lo", d: rp }, g);
  mk("path", { class: "lo", d: poly([q(X0, ZW, Y1)].concat(PROF.map(([x, z]) => q(x, z, Y1)), [q(X1, ZW, Y1)])) }, g);
  mk("path", { class: "sil", d: poly([q(X0, -D, Y1)].concat(PROF.map(([x, z]) => q(x, z, Y1)), [q(X1, -D, Y1)])) }, g);
  mk("path", { class: "nf lo", d: open(PROF.map(([x, z]) => q(x, z - 4, Y1))) }, g);
  mk("path", { class: "sil", d: poly([q(X1, -D, Y0), q(X1, ZW, Y0), q(X1, ZW, Y1), q(X1, -D, Y1)]) }, g);
  mk("path", { class: "nf lo", d: seg(q(X1, -11, Y0), q(X1, -11, Y1)) }, g);
  // piles, deck, glass panel and ladder
  let pl = "";
  for (const x of [38, 62, 90]) for (const y of [8, 36]) pl += seg(q(x, ZW, y), q(x, DZ, y));
  mk("path", { class: "nf sil", d: pl }, g);
  box(g, 34, 4, 94, 40, DZ, DZ + 2, 1.6, 0.9);
  mk("path", { class: "nf", d: poly([q(38, DZ + 2, 14), q(48, DZ + 2, 14), q(48, DZ + 2, 30), q(38, DZ + 2, 30)]) }, g);
  mk("path", { class: "nf lo", d: seg(q(40, DZ + 2, 18), q(44, DZ + 2, 26)) + seg(q(42, DZ + 2, 17), q(46, DZ + 2, 25)) }, g);
  let ld = seg(q(95, DZ + 4, 18), q(95, ZW, 18)) + seg(q(95, DZ + 4, 24), q(95, ZW, 24));
  for (let z = DZ; z > ZW; z -= 3) ld += seg(q(95, z, 18), q(95, z, 24));
  mk("path", { class: "nf sil", d: ld }, g);
  // the room: far walls, floor with its glass panel, bed, then near walls
  const fz = DZ + 2;
  box(g, RX0, RY0, RX1, RY0 + T, fz, fz + WH);
  box(g, RX0, RY0, RX0 + T, RY1, fz, fz + WH);
  mk("path", { class: "nf lo", d: poly([q(58, fz, 22), q(66, fz, 22), q(66, fz, 31), q(58, fz, 31)]) + seg(q(60, fz, 24), q(63, fz, 29)) }, g);
  box(g, 68, 14, 80, 27, fz, fz + 3.5, 1.4, 0.7);
  box(g, 68, 14, 71, 27, fz + 3.5, fz + 6, 1, 0.5);
  box(g, RX1 - T, RY0, RX1, RY1, fz, fz + WH);
  const fw = box(g, RX0, RY1 - T, RX1, RY1, fz, fz + WH);
  mk("path", { class: "nf lo", d: poly([q(62, fz, RY1), q(62, fz + 8, RY1), q(68, fz + 8, RY1), q(68, fz, RY1)]) + poly([q(73, fz + 4, RY1), q(73, fz + 8, RY1), q(80, fz + 8, RY1), q(80, fz + 4, RY1)]) }, fw.g);
  mk("path", { class: "nf lo", d: poly([q(RX1, fz + 3, 16), q(RX1, fz + 8, 16), q(RX1, fz + 8, 28), q(RX1, fz + 3, 28)]) }, g);
  // the hipped thatch roof
  const roof = mk("path", { class: "sil hi" }, g), thatch = mk("path", { class: "nf lo" }, g);
  function draw(l) {
    const z = fz + WH + l, e = [[RX0 - 4, RY0 - 4], [RX1 + 4, RY0 - 4], [RX1 + 4, RY1 + 4], [RX0 - 4, RY1 + 4]], r = [[62, 22], [74, 22]];
    const E = e.map(([x, y]) => q(x, z, y)), R = r.map(([x, y]) => q(x, z + 16, y));
    roof.setAttribute("d", poly(hull(E.concat(R))));
    let d = seg(R[0], R[1]) + seg(R[1], E[2]) + seg(R[0], E[3]);
    for (let t = 0.2; t < 1; t += 0.2) d += seg(q(lerp(62, 74, t), z + 16, 22), q(lerp(RX0 - 4, RX1 + 4, t), z + 0.4, RY1 + 4)) + seg(q(74, z + 16, lerp(22, 22, t)), q(RX1 + 4, z + 0.4, lerp(RY0 - 4, RY1 + 4, t)));
    thatch.setAttribute("d", d);
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const B = register(stage, (dt) => { const m = stepS(sp, dt); if (Math.abs(sp.x - last) > 0.01) { last = sp.x; draw(sp.x); } return m; });
  bag.add(B.unregister);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], DZ), on = x > X0 - 10 && x < X1 + 10 && y > Y0 - 12 && y < Y1 + 12;
      sp.t = on ? LIFT * clamp((x - 20) / 80, 0, 1) : REST;
      read.textContent = on ? Math.round(sp.t * 10) + " cm" : "rest";
      B.wake();
    },
    leave: () => { sp.t = REST; read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw(REST); last = REST;
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "overwatervilla",
  means: "A thatched overwater villa on piles with deck, ladder and glass floor: the roof lifts with the pointer to show the room.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 115], [230, 164], [250, 215], null],
  mount,
});
