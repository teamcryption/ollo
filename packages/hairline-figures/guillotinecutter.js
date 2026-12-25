/**
 * Paper guillotine: a cutting board with a back fence, a stack of paper
 * squared against it, and a long blade arm hinged on a pivot block at the
 * front-left corner, a grip at its free end. The pointer along the board
 * brings the arm down: the further toward the far end, the lower it swings,
 * until the blade passes through the stack. At rest the arm stands open,
 * bright. The slider is how far open the arm rests.
 *
 * The pattern: one continuous value; the pointer is read on the ground plane.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 84, BY = 58, HX = 5, HZ = 7, LR = 86, AY0 = 50, AY1 = 54, STK = [22, 10, 62, 47, 13];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let open0 = value;
  const C = Cam(45, 0.5, 2.95);
  const tipAt = (a) => [HX + (LR + 2) * Math.cos(rad(a)), AY1 + 12, HZ + LR * Math.sin(rad(a)) + 5];
  fit(C, [[0, 0, -4], [BX, BY, -4], [BX, 0, -4], [0, BY, -4], tipAt(50), tipAt(-3), [HX, 0, 40]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (sol, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(sol, prism(P, front, o, i, z0, z1)); };

  const board = solid(g);
  box(board, 0, 0, BX, BY, 3, 1.2, -4, 0);
  // a measuring rule of short ticks along the board's left edge
  const ticks = [];
  for (let x = 14; x < BX - 4; x += 6) ticks.push(seg(P(x, 4, 0), P(x, x % 12 ? 7 : 9, 0)));
  mk("path", { class: "nf lo", d: ticks.join("") }, board.g);
  box(solid(g), 0, 0, BX, 4, 1.5, 0.7, 0, 7);
  const [x0, y0, x1, y1, h] = STK;
  const stack = solid(g);
  box(stack, x0, y0, x1, y1, 1.2, 0.8, 0, h);
  const sheets = [];
  for (let z = 2.5; z < h - 1; z += 2.5) sheets.push(seg(P(x0 + 1.5, y1, z), P(x1 - 1, y1, z)), seg(P(x1, y0 + 1.5, z), P(x1, y1 - 1, z)));
  mk("path", { class: "nf lo", d: sheets.join("") }, stack.g);
  box(solid(g), 0, AY0 - 3, 10, AY1 + 3, 2.5, 1, 0, HZ + 3);

  const arm = solid(g), grip = solid(g);
  arm.sil.classList.add("hi");
  const sp = spring(open0);
  let last = NaN;
  function pt(a, u, w, y) {
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    return P(HX + u * c - w * s, y, HZ + u * s + w * c);
  }
  function draw(a) {
    if (a === last) return;
    last = a;
    const ps = [];
    for (const u of [0, LR]) for (const w of [-1, 5]) for (const y of [AY0, AY1]) ps.push(pt(a, u, w, y));
    arm.sil.setAttribute("d", poly(hull(ps)));
    arm.cr.setAttribute("d", open([pt(a, 3, 0.4, AY1), pt(a, LR - 8, 0.4, AY1)]) + seg(pt(a, 2, 4, AY1), pt(a, LR - 2, 4, AY1)));
    const gs = [];
    for (const u of [LR - 7, LR]) for (const w of [0, 5]) for (const y of [AY1, AY1 + 13]) gs.push(pt(a, u, w, y));
    grip.sil.setAttribute("d", poly(hull(gs)));
    grip.cr.setAttribute("d", seg(pt(a, LR - 3.5, 5, AY1 + 2), pt(a, LR - 3.5, 5, AY1 + 12)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -4 || x > BX + 6 || y < -4 || y > BY + 14) return leave();
    const f = clamp((x - 10) / (BX - 18), 0, 1);
    sp.t = lerp(open0, -3, f);
    const zc = HZ + ((x0 + x1) / 2 - HX) * Math.tan(rad(sp.t));
    read.textContent = Math.round(clamp((h - zc) / h, 0, 1) * 60) + " sheets";
    B.wake();
  }
  function leave() { sp.t = open0; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { open0 = v; leave(); }, destroy: bag.dispose };
}

hairline({
  name: "guillotinecutter",
  means: "A paper guillotine: the pointer along the board swings the blade arm down until it passes through the stack.",
  rules: [1, 3, 5, 8],
  range: [20, 35, 50],
  tour: [[170, 205], [215, 225], [256, 245], null],
  mount,
});
