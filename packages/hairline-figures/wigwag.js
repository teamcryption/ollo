/**
 * Wigwag: a level-crossing signal, a mast on a round footing with a bracket
 * at its head, and a banner hanging from the bracket on a rod: a disc with a
 * lamp at its centre. The pointer's place across the signal swings the banner
 * to that side, on a spring. At rest it hangs a little to the left, bright.
 * The slider is how quickly it follows.
 *
 * The pattern: a continuous aim on a spring; the hit is the signal's static
 * box, read by screen x against the pivot.
 */
const {
  Cam, clamp, circ, facing, fit, hull, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HM = 78, PZ = 70, PY = 7, ROD = 22, RB = 11, REST = -18, MAX = 45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.5);
  const pend = (a, l) => [l * Math.sin(rad(a)), PY, PZ - l * Math.cos(rad(a))];
  const ext = [[-14, -14, 0], [14, 14, 0], [14, -14, 0], [-14, 14, 0], [0, 0, HM + 3]];
  [-MAX, 0, MAX].forEach((a) => { const [x, y, z] = pend(a, ROD + RB); ext.push([x - RB, y, z - RB], [x + RB, y, z + RB]); });
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const sb = ext.map((p) => P(...p)), bx = sb.map((p) => p[0]), by = sb.map((p) => p[1]);
  const X0 = Math.min(...bx) - 10, X1 = Math.max(...bx) + 10, Y0 = Math.min(...by) - 10, Y1 = Math.max(...by) + 10;

  // the footing, the mast and the bracket reaching forward to the pivot
  put(solid(g), prism(P, front, circ(14, 32), circ(12.6, 32), 0, 5));
  const [mr, mi] = rings(-3, -3, 3, 3, 3, 0.8);
  put(solid(g), prism(P, front, mr, mi, 5, HM));
  const [br, bi] = rings(-2.5, -2, 2.5, PY + 2, 1.5, 0.6);
  put(solid(g), prism(P, front, br, bi, PZ - 2, PZ + 2.5));

  // the banner: a rod and a disc with a thickness, and its lamp
  const rod = mk("path", { class: "nf sil" }, g);
  const disc = mk("path", { class: "sil hi" }, g), lamp = mk("path", { class: "nf lo" }, g);
  const ring = (c, r, dy) => Array.from({ length: 28 }, (_, k) => {
    const t = (k / 28) * Math.PI * 2;
    return P(c[0] + r * Math.cos(t), c[1] + dy, c[2] + r * Math.sin(t));
  });
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const a = Math.round(sp.x * 100) / 100;
    if (a === last) return;
    last = a;
    const c = pend(a, ROD + RB);
    rod.setAttribute("d", seg(P(0, PY, PZ), P(...pend(a, ROD + 1))));
    disc.setAttribute("d", poly(hull(ring(c, RB, -0.8).concat(ring(c, RB, 0.8)))));
    lamp.setAttribute("d", poly(ring(c, RB - 2, 0.8)) + poly(ring(c, 3.2, 0.8)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const cx = P(0, PY, PZ)[0];
  function aim(p) {
    const over = !!p && p[0] > X0 && p[0] < X1 && p[1] > Y0 && p[1] < Y1;
    sp.t = over ? clamp(((p[0] - cx) / 80) * MAX, -MAX, MAX) : REST;
    read.textContent = over ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "wigwag",
  means: "A wigwag crossing signal: its banner swings on its rod toward the side of the signal the pointer is on.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[125, 107], [273, 180], [238, 179], null],
  mount,
});
