/**
 * Pick and place machine: a bed with a circuit board on it and a gantry
 * bridged over it, its head carrying a nozzle with a chip on the tip. The
 * pointer over the board is where the chip should go: the bridge rolls along
 * the bed and the head slides along the bridge, each on a spring, until the
 * nozzle stands over the pointer. The head is the one bright mark. At rest it
 * waits off to one side. The slider is how quickly the gantry follows.
 *
 * The pattern: a continuous aim (terrain's spring, on two axes); the hit is on
 * the board's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 50, BY = 42, BED = 6, PCB = 8, BRZ = 40, HY = 8, REST = [-18, 14];
const PADS = [[-22, -14, 8, 5], [6, -18, 10, 8], [-20, 10, 6, 10], [14, 6, 12, 6], [22, -2, 5, 4]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [-BX, -BY + 4, BRZ + 6], [BX, BY - 4, BRZ + 6]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const bed = box(g, -BX, -BY, BX, BY, 8, 1.4, 0, BED);
  mk("path", { class: "nf lo", d: seg(P(-BX + 4, -BY + 4, BED), P(-BX + 4, BY - 4, BED)) + seg(P(BX - 4, -BY + 4, BED), P(BX - 4, BY - 4, BED)) }, bed.g);
  const board = box(g, -36, -30, 36, 30, 3, 1, BED, PCB);
  mk("path", { class: "nf lo", d: PADS.map(([x, y, w, h]) => poly(ringAt(P, rrect(x, y, x + w, y + h, 1, 2), PCB))).join("") }, board.g);

  const gan = mk("g", {}, g);
  const up0 = solid(gan), up1 = solid(gan), bridge = solid(gan), chip = solid(gan), nozzle = solid(gan), head = solid(gan);
  head.sil.classList.add("hi");
  const hx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), hy = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let key = "";
  function draw() {
    const k = hx.x.toFixed(2) + "," + hy.x.toFixed(2);
    if (k === key) return;
    key = k;
    const x = hx.x, y = hy.x, gy = y - HY;
    const pr = (s, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); };
    pr(up0, -BX + 1, gy - 4, -BX + 7, gy + 4, 2, 0.7, BED, BRZ);
    pr(up1, BX - 7, gy - 4, BX - 1, gy + 4, 2, 0.7, BED, BRZ);
    pr(bridge, -BX, gy - 4, BX, gy + 4, 2.5, 0.9, BRZ, BRZ + 6);
    pr(chip, x - 4, y - 4, x + 4, y + 4, 1, 0.6, 16, 18.5);
    pr(nozzle, x - 1.4, y - 1.4, x + 1.4, y + 1.4, 1.4, 0.4, 18.5, 28);
    pr(head, x - 6, gy + 4, x + 6, gy + 13, 2.5, 0.8, 26, BRZ + 8);
  }
  const B = register(stage, (dt) => { const a = stepS(hx, dt), b = stepS(hy, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(xy) {
    const [x, y] = xy ?? REST;
    hx.t = clamp(x, -32, 32); hy.t = clamp(y, -26 + HY, 26);
    read.textContent = xy ? Math.round(hx.t + 36) + "·" + Math.round(hy.t + 30) + " mm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, PCB); aim(Math.abs(x) > 44 || Math.abs(y) > 38 ? null : [x, y]); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { hx.k = hy.k = 100 * v; hx.c = hy.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "pickandplace",
  means: "A pick and place machine: the gantry rolls and its head slides until the nozzle, chip on its tip, stands over the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[192, 165], [228, 192], [205, 222], null],
  mount,
});
