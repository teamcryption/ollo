/**
 * Container port: a quay with rows of stacked boxes, a ship moored along it
 * and a gantry crane whose boom reaches over the water. The crane rolls along
 * its rails to the pointer and the trolley runs out along the boom, a box
 * hanging from it, from the yard to the ship. At rest the crane stands off
 * centre with its box, bright, over the quay's edge. The slider is how far
 * the crane may roll.
 *
 * The pattern: one part answering where the pointer is (a two-axis carriage).
 */
const {
  Cam, clamp, fit, facing, fillet, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 168, QY = 62, WY = 118, QZ = 14, BZ = 84, CW = 30, MID = 84;
const REST = [60, 66];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.45);
  fit(C, [[0, 0, 0], [L, WY, 0], [L, 0, 0], [0, WY, 0], [24, 0, BZ + 26], [60, 0, BZ + 22]], 200, 164);
  const P = proj(C), front = facing(C);
  const base = mk("g", {}, svg);
  const boxIn = (par, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  boxIn(base, 0, 0, L, WY, 0, 4, 4, 1.5);
  boxIn(base, 0, 0, L, QY, 4, QZ, 3, 1.5);
  for (const y of [5, 55]) mk("path", { d: seg(P(3, y, QZ), P(L - 3, y, QZ)), class: "nf lo" }, base);
  for (const [x, y] of [[20, 112], [70, 114], [128, 112]]) mk("path", { d: seg(P(x, y, 4), P(x + 18, y, 4)), class: "nf lo" }, base);
  const far = mk("g", {}, svg), yard = mk("g", {}, svg), slotA = mk("g", {}, svg), near = mk("g", {}, svg), ship = mk("g", {}, svg), over = mk("g", {}, svg);

  // the yard: long boxes in two rows, stacked unevenly
  const tiers = [[2, 1, 2, 1], [1, 2, 1, 1]];
  for (let c = 0; c < 4; c++) for (let r = 0; r < 2; r++) {
    const x = 10 + c * 39, y = 14 + r * 18;
    for (let t = 0; t < tiers[r][c]; t++) {
      boxIn(yard, x, y, x + 31, y + 13, QZ + t * 11, QZ + t * 11 + 11);
      mk("path", { d: [8, 16, 24].map((u) => seg(P(x + u, y + 13, QZ + t * 11 + 2), P(x + u, y + 13, QZ + t * 11 + 9))).join(""), class: "nf lo" }, yard);
    }
  }
  // the ship: a flared hull with its bow toward +x
  const plan = (k) => fillet([[12, 73], [124, 72], [156 - k * 10, 88], [124, 104], [12, 103]].map(([x, y]) => [x, 88 + (y - 88) * (1 - k * 0.12)]), [3, 16, 3, 16, 3]);
  const at = (pts, z) => pts.map(([x, y]) => P(x, y, z));
  mk("path", { d: poly(hull(at(plan(1), 4).concat(at(plan(0), 20)))), class: "sil" }, ship);
  mk("path", { d: poly(at(plan(0.45), 20)), class: "nf lo" }, ship);
  boxIn(ship, 16, 77, 30, 99, 20, 46, 1.5);
  boxIn(ship, 14, 73, 32, 103, 46, 52, 1.5);
  mk("path", { d: [26, 33, 40].map((z) => seg(P(18, 99, z), P(28, 99, z)) + seg(P(30, 80, z), P(30, 96, z))).join(""), class: "nf lo" }, ship);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 2; r++) for (let t = 0; t < [2, 1, 1][c] - (c === 0 && r ? 1 : 0); t++) boxIn(ship, 37 + c * 30, 76 + r * 12.5, 64 + c * 30, 87 + r * 12.5, 20 + t * 10, 30 + t * 10);

  const solidIn = (par, cls) => mk("path", { class: cls }, par);
  const fl = [0, 1].map(() => solidIn(far, "")), fb = solidIn(far, ""), nl = [0, 1].map(() => solidIn(near, "")), nb = solidIn(near, "");
  const stay = solidIn(over, "nf"), boomF = solidIn(over, "sil"), mastEl = solidIn(over, "sil"), boomN = solidIn(over, "sil"), cab = solidIn(over, "sil");
  const load = mk("g", {}, svg), rope = solidIn(load, "nf"), box = solid(load), ribs = solidIn(load, "nf lo");
  const bar = (x0, y0, z0, x1, y1, z1) => { const [o, i] = rings(x0, y0, x1, y1, 0.5, 0.4); return prism(P, front, o, i, z0, z1).sil; };
  const sx = spring(REST[0]), sy = spring(REST[1]);
  let lx = NaN, ly = NaN;
  function draw(x, y) {
    if (x === lx && y === ly) return;
    lx = x; ly = y;
    const a = x - CW / 2, b = x + CW / 2, z = BZ - 5;
    [fl, nl].forEach((leg, k) => { const yy = k ? 55 : 5; leg[0].setAttribute("d", bar(a - 2, yy - 2, QZ, a + 2, yy + 2, z)); leg[1].setAttribute("d", bar(b - 2, yy - 2, QZ, b + 2, yy + 2, z)); });
    fb.setAttribute("d", bar(a, 3.5, 50, b, 6.5, 54)); nb.setAttribute("d", bar(a, 53.5, 50, b, 56.5, 54));
    boomF.setAttribute("d", bar(x - 8, -6, BZ - 5, x - 4, 112, BZ)); boomN.setAttribute("d", bar(x + 4, -6, BZ - 5, x + 8, 112, BZ));
    mastEl.setAttribute("d", bar(x - 8, 52, BZ, x + 8, 56, BZ + 22));
    stay.setAttribute("d", seg(P(x, 54, BZ + 22), P(x, 106, BZ)) + seg(P(x, 54, BZ + 22), P(x, 0, BZ)));
    cab.setAttribute("d", bar(x - 9, y - 5, BZ, x + 9, y + 5, BZ + 5));
    const h = 50;
    rope.setAttribute("d", [[-8, -4], [8, -4], [-8, 4], [8, 4]].map(([u, v]) => seg(P(x + u, y + v, BZ - 5), P(x + u * 1.6, y + v, h + 12))).join(""));
    const [o, i] = rings(x - 16, y - 7, x + 16, y + 7, 0.8, 0.8);
    put(box, prism(P, front, o, i, h, h + 12));
    ribs.setAttribute("d", [-8, 0, 8].map((u) => seg(P(x + u, y + 7, h + 2), P(x + u, y + 7, h + 10))).join(""));
    if (y < 46) slotA.append(load); else over.before(load);
  }
  const B = register(stage, (dt) => { const m = stepS(sx, dt), n = stepS(sy, dt); draw(sx.x, sy.x); return m || n; });
  bag.add(B.unregister);

  function leave() { sx.t = REST[0]; sy.t = REST[1]; box.sil.classList.add("hi"); read.textContent = "rest"; B.wake(); }
  function move([px, py]) {
    const [wx, wy] = unproj(C, px, py, 34);
    if (wx < -40 || wx > L + 40 || wy < -50 || wy > WY + 40) return leave();
    sx.t = clamp(wx, MID - reach, MID + reach); sy.t = clamp(wy, 14, 98);
    read.textContent = Math.round((sy.t - 14) / 2) + " m";
    B.wake();
  }
  draw(...REST); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "containerport",
  means: "A quayside gantry crane: it rolls along the quay to the pointer and its trolley carries a box between yard and ship.",
  rules: [3, 4, 6, 8],
  range: [30, 56, 62],
  tour: [[290, 200], [150, 210], [230, 130], null],
  mount,
});
