/**
 * Autorefractor: a table with a chin rest at its far end and the measuring
 * head on the table, its lens tube aimed at the chin rest. The pointer is
 * where the eye is: the head slides on two springs across the table toward
 * it, within its travel, and turns bright. At rest the head sits back and to
 * one side, its lens bright. The slider is how quickly the head follows.
 *
 * The pattern: a continuous slide (a spring per axis); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = -40, HZ = 40, REST = [8, -6];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
function tube(P, c, d, len, r0, r1) {
  const n = Math.hypot(d[0], d[1]) || 1, u = [d[1] / n, -d[0] / n, 0];
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const ring = (off, r) => Array.from({ length: 28 }, (_, i) => {
    const t = (i / 28) * Math.PI * 2, q = (j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  return poly(hull(ring(0, r0).concat(ring(len, r1))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-48, -34, 0], [48, 34, 0], [-48, 34, 0], [48, -34, 0], [CX, -18, 54], [CX, 18, 54], [32, 23, HZ + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [tr, ti] = rings(-48, -34, 48, 34, 8, 2);
  put(solid(g), prism(P, front, tr, ti, 0, 6));
  for (const y of [-18, 18]) put(solid(g), prism(P, front, disc(CX, y, 2.2), null, 6, 54));
  const [cr, ci] = rings(CX - 3, -20, CX + 3, 20, 2.2, 0.8);
  const chin = solid(g);
  put(chin, prism(P, front, cr, ci, 24, 27));
  const [fr, fi] = rings(CX - 2.5, -20, CX + 2.5, 20, 2, 0.8);
  put(solid(g), prism(P, front, fr, fi, 50, 54));
  const lens = mk("path", { class: "sil" }, g), head = solid(g), screen = solid(g);

  const k0 = 100 * value, c0 = 18 * Math.sqrt(value);
  const hx = spring(REST[0], { k: k0, c: c0 }), hy = spring(REST[1], { k: k0, c: c0 });
  let key = "";
  function draw() {
    const k = hx.x.toFixed(2) + "," + hy.x.toFixed(2);
    if (k === key) return;
    key = k;
    const x = hx.x, y = hy.x;
    lens.setAttribute("d", tube(P, [x - 13, y, 28], [-1, 0, 0], 9, 6, 4.5));
    const [r, i] = rings(x - 14, y - 13, x + 14, y + 13, 6, 1.6);
    put(head, prism(P, front, r, i, 6, HZ));
    const [sr, si] = rings(x + 4, y - 10, x + 12, y + 10, 2.5, 1);
    put(screen, prism(P, front, sr, si, HZ, HZ + 3));
  }
  const B = register(stage, (dt) => { const a = stepS(hx, dt), b = stepS(hy, dt); draw(); return a || b; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const [x, y] = over ? [clamp(over[0], -12, 18), clamp(over[1], -12, 12)] : REST;
    hx.t = x; hy.t = y;
    head.sil.classList.toggle("hi", !!over);
    chin.sil.classList.toggle("hi", !over);
    read.textContent = over ? (-Math.round(((18 - x) / 30) * 24) / 4).toFixed(2) + " D" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) > 80 || Math.abs(y) > 70 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { hx.k = hy.k = 100 * v; hx.c = hy.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "autorefractor",
  means: "An autorefractor on its table: the measuring head slides toward the pointer within its travel, aimed at the chin rest.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 220], [140, 200], [280, 230], null],
  mount,
});
