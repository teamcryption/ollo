/**
 * Offset press: a sheet-fed press on a low base, a frame wall behind a train
 * of cylinders: two ink rollers stacked over the plate cylinder, the blanket
 * and the impression cylinder stepping down to the delivery tray at the near
 * end. The pointer's height over the tray is how high the printed stack
 * grows; the cylinders roll on a spring as it fills. At rest the plate
 * cylinder is bright over a short stack. The slider is how quickly it runs.
 *
 * The pattern: a continuous fill (spring); the hit is a fixed mapping from
 * the pointer to the tray's rest footprint, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BASE = 14, YL = 12, TZ = 4, REST = 9, MAX = 30;
const CYL = [[-28, 40, 3.5, 1], [-22, 47, 3.5, -1], [-20, 32, 7, -1], [-8, 25, 7, 1], [6, 22, 7, -1]], PLATE = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-35, -15, 0], [47, 13, 0], [47, -13, 0], [-35, 15, 0], [-30, -14, 52], [44, 9, TZ + MAX]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(-35, -15, 16, 15, 0, BASE, 5, 1.4);
  // the frame wall behind the cylinders, one opaque plate
  mk("path", { class: "sil", d: poly(fillet([[-34, BASE], [14, BASE], [14, 34], [-12, 54], [-34, 54]], [0, 0, 4, 4, 3], 3).map(([x, z]) => P(x, -14, z))) }, g);
  const ring = (x, y, z, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t)); });
  const cyls = CYL.map(([x, z, r, dir]) => {
    const s = solid(g);
    put(s, { sil: poly(hull(ring(x, -YL, z, r).concat(ring(x, YL, z, r)))), crease: poly(ring(x, YL, z, r)) });
    return { x, z, r, dir, s, tick: mk("path", { class: "nf lo" }, s.g) };
  });
  // the delivery tray at the near end, and the stack of printed sheets on it
  const tray = box(18, -12, 46, 12, 0, TZ, 3, 1);
  const stack = solid(g), lines = mk("path", { class: "nf lo" }, stack.g);
  const [so, si] = rings(21, -9, 43, 9, 1.2, 0.6), near = run(so, front);
  void tray;

  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  function draw() {
    if (h.x === last) return;
    last = h.x;
    put(stack, prism(P, front, so, si, TZ, TZ + h.x));
    let d = "";
    for (let z = TZ + 3; z < TZ + h.x - 1; z += 3) d += open(ringAt(P, near, z));
    lines.setAttribute("d", d);
    for (const c of cyls) {
      const a = (c.dir * h.x * 7) / c.r, ca = Math.cos(a), sa = Math.sin(a);
      c.tick.setAttribute("d", seg(P(c.x + c.r * 0.3 * ca, YL, c.z + c.r * 0.3 * sa), P(c.x + c.r * 0.8 * ca, YL, c.z + c.r * 0.8 * sa)));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  const zs = P(0, 0, 0)[1] - P(0, 0, 1)[1], x0 = P(18, 12, TZ)[0] - 10, x1 = P(46, -12, TZ)[0] + 10, y1 = P(46, 12, 0)[1] + 10, root = P(32, 0, TZ)[1];
  function aim(p) {
    over = !!p && p[0] > x0 && p[0] < x1 && p[1] < y1;
    h.t = over ? clamp((root - p[1]) / zs, 3, MAX) : REST;
    cyls.forEach((c, k) => c.s.sil.classList.toggle("hi", !over && k === PLATE));
    stack.sil.classList.toggle("hi", over);
    read.textContent = over ? Math.round(h.t / 1.5) + " sheets" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "offsetpress",
  means: "An offset press: printed sheets stack in the delivery tray up to the pointer while the cylinders roll to feed them.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[209, 225], [248, 192], [287, 159], null],
  mount,
});
