/**
 * Pedal steel guitar: a long body on four legs, a pedal rack between the
 * front legs, ten strings running between two changer blocks over a row of
 * frets, and a steel bar lying across the strings. The pointer slides the
 * bar along the neck, on a spring, to the point under it. At rest the bar
 * sits a third of the way up the neck, bright. The slider is the spring.
 *
 * The pattern: a continuous slide (spotlights' aim, on one axis); the hit is
 * on the plane of the strings, which never moves.
 */
const { Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const LEN = 150, WD = 32, Z0 = 44, Z1 = 52, NUT = 13, BRG = 137, SZ = 54.5, BR = 2.6, REST = 58;
const LEGS = [[7, 6], [7, 26], [143, 6], [143, 26]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, 0], [LEN, WD, 0], [LEN, 0, 0], [0, WD, 0], [0, 0, 60], [LEN, WD, 60], [LEN, 0, 60], [0, WD, 60]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, y, r) => circ(r, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  // legs far to near, the pedal rack, then the body over them
  for (const [x, y] of LEGS) put(solid(g), prism(P, front, disc(x, y, 2.3), disc(x, y, 1.5), 0, Z0));
  block(7, 28.5, 143, 31, 1.2, 0.5, 8, 10.5);
  for (const x of [44, 54, 64]) block(x - 3, 25, x + 3, 36, 1.2, 0.6, 5, 8.5);
  block(0, 0, LEN, WD, 4, 1.6, Z0, Z1);
  // the far changer block, the frets, the strings
  block(2, 2, NUT, WD - 2, 1.6, 0.6, Z1, SZ + 1.5);
  let fr = "";
  for (let n = 1; n <= 14; n++) { const x = NUT + (BRG - NUT) * 1.6 * (1 - 2 ** (-n / 12)); fr += seg(P(x, 3, Z1), P(x, WD - 3, Z1)); }
  mk("path", { class: "nf lo", d: fr }, g);
  let st = "";
  for (let i = 0; i < 10; i++) { const y = 4 + i * 2.67; st += seg(P(NUT, y, SZ), P(BRG, y, SZ)); }
  mk("path", { class: "nf lo", d: st }, g);
  const bar = mk("path", { class: "sil hi" }, g), cap = mk("path", { class: "nf lo" }, g);
  block(BRG, 2, LEN - 2, WD - 2, 1.6, 0.6, Z1, SZ + 1.5);

  const bx = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const x = Math.round(bx.x * 20) / 20;
    if (x === last) return;
    last = x;
    const end = (y) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(x + BR * Math.cos(t), y, SZ + BR + BR * Math.sin(t)); });
    bar.setAttribute("d", poly(hull(end(-2).concat(end(WD + 2)))));
    cap.setAttribute("d", poly(end(WD + 2)));
  }
  const B = register(stage, (dt) => { const m = stepS(bx, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(q) {
    let x = null;
    if (q) { const [ux, uy] = unproj(C, q[0], q[1], SZ); if (uy > -20 && uy < WD + 20 && ux > -15 && ux < LEN + 15) x = clamp(ux, NUT + 6, BRG - 6); }
    bx.t = x ?? REST;
    read.textContent = x == null ? "rest" : Math.round(((x - NUT) / (BRG - NUT)) * 62) + "cm";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { bx.k = 100 * v; bx.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "pedalsteel",
  means: "A pedal steel guitar on its legs: the steel bar slides along the strings to the point under the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[152, 102], [221, 136], [269, 160], null],
  mount,
});
