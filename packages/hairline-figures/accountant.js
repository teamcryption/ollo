/**
 * Accountant desk: a desk on a drawer pedestal and a panel leg, two file
 * boxes stacked at the back, an open ledger, and an adding machine with its
 * paper roll. The pointer's place along the desk feeds the roll: the paper
 * strip climbs out of the machine and folds over at its top. At rest a
 * short strip stands out, bright. The slider is the longest strip.
 *
 * The pattern: a continuous answer (spring) read on the ground plane.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 76, D = 38, DZ = 30, MX0 = 46, MX1 = 64, PY = 13, REST = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let longest = value;
  const C = Cam(45, 0.5, 2.65);
  fit(C, [[-2, -2, 0], [W + 2, D + 2, 0], [W + 2, -2, 0], [-2, D + 2, 0], [2, 2, 52], [55, PY, DZ + 12 + 48]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const face = (y, x0, x1, z0, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 2).map((q) => P(q.u, y, q.v)));

  // the pedestal with three drawers, the panel leg, the top
  const ped = box(2, 3, 22, D - 2, 0, DZ, 1.6, 0.8);
  let d = "";
  for (const [z0, z1] of [[2, 10], [11, 19], [20, 28]]) d += face(D - 2, 4, 20, z0, z1) + seg(P(10, D - 2, z1 - 2.5), P(14, D - 2, z1 - 2.5));
  mk("path", { d, class: "nf lo" }, ped.g);
  box(W - 6, 3, W - 2, D - 2, 0, DZ, 1.2, 0.5);
  box(0, 0, W, D, DZ, DZ + 3, 1.8, 1);
  // file boxes, each with a hand hole
  for (const [z0, z1] of [[DZ + 3, DZ + 14], [DZ + 14, DZ + 24]]) {
    const b = box(3, 2, 19, 14, z0, z1, 1.4, 0.7);
    mk("path", { d: face(14, 8, 14, z1 - 5, z1 - 3, 1), class: "nf lo" }, b.g);
  }
  // the ledger, open: two pages, a spine, ruled lines
  box(9, 20, 24, 34, DZ + 3, DZ + 4.6, 1, 0.5);
  box(24, 20, 39, 34, DZ + 3, DZ + 4.6, 1, 0.5);
  let l = seg(P(24, 20.5, DZ + 4.6), P(24, 33.5, DZ + 4.6));
  for (let k = 0; k < 4; k++) for (const x0 of [11, 26]) l += seg(P(x0, 23 + k * 2.6, DZ + 4.6), P(x0 + 11, 23 + k * 2.6, DZ + 4.6));
  mk("path", { d: l, class: "nf lo" }, g);
  // the roll: a drum on its cradle behind the machine
  box(MX0 + 3, PY - 3, MX1 - 3, PY + 3, DZ + 3, DZ + 12, 3, 1);
  const strip = solid(g);
  strip.sil.classList.add("hi");
  // the adding machine: a sloped key bed of key rows
  const mach = box(MX0, PY + 2, MX1, 32, DZ + 3, DZ + 10, 2.2, 1);
  let k = "";
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) k += poly(rrect(MX0 + 3 + c * 3.6, PY + 6 + r * 3.8, MX0 + 5.4 + c * 3.6, PY + 8.2 + r * 3.8, 0.5, 1).map((q) => P(q.u, q.v, DZ + 10)));
  k += face(32, MX0 + 4, MX1 - 4, DZ + 5, DZ + 7, 0.6);
  mk("path", { d: k, class: "nf lo" }, mach.g);

  const sp = spring(REST);
  let last = NaN, act = false;
  function draw(L) {
    if (L === last) return;
    last = L;
    const [o, i] = rings(MX0 + 5, PY - 0.6, MX1 - 5, PY + 0.6, 0.5, 0.2);
    put(strip, prism(P, front, o, i, DZ + 11.5, DZ + 12 + L));
    read.textContent = act ? Math.round(L / 2) + " cm" : "rest";
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    act = x > -4 && x < W + 4 && y > -4 && y < D + 6;
    sp.t = act ? 4 + clamp(x / W, 0, 1) * (longest - 4) : REST;
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, { move, leave: () => { act = false; sp.t = REST; last = NaN; B.wake(); } }));
  draw(REST);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { longest = v; }, destroy: bag.dispose };
}

hairline({
  name: "accountant",
  means: "An accountant's desk with ledger, file boxes and adding machine: the paper roll feeds out higher as the pointer moves along.",
  rules: [1, 3, 5, 8],
  range: [24, 48, 48],
  tour: [[150, 240], [200, 255], [243, 278], null],
  mount,
});
