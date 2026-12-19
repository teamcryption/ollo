/**
 * Zograscope: an optical viewer on a turned stand, a round base, a column, a
 * lens board with its big lens, and a mirror hinged on the board's top edge.
 * The pointer is the viewer's eye: the higher it rises over the figure, the
 * further the mirror leans back on a spring, and the mirror is bright. At
 * rest the mirror leans at its working angle and the lens is bright.
 * The slider is how quickly the mirror follows (a stiffer or softer spring).
 *
 * The pattern: a continuous lean (a spring on the hinge angle); the hit is a
 * fixed screen band over the rest pose, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, lerp, poly, prism, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BW = 26, Z0 = 52, Z1 = 84, L = 44, T = 2, REST = 38, MIN = 6, MAX = 74;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  const ends = [];
  for (const a of [MIN, MAX]) for (const x of [-BW, BW]) ends.push([x, -L * Math.sin(rad(a)), Z1 + L * Math.cos(rad(a))]);
  fit(C, ends.concat([[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0]]), 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const slab = (q, n, t) => {
    const pts = q.concat(q.map(([x, y, z]) => [x + n[0] * t, y + n[1] * t, z + n[2] * t])).map((w) => P(...w));
    const h = hull(pts);
    return poly(fillet(h, h.map(() => 2.5)));
  };
  put(solid(g), prism(P, front, ...rings(-30, -30, 30, 30, 14, 1.8), 0, 5));
  put(solid(g), prism(P, front, circ(7, 32), circ(5.8, 32), 5, 9));
  put(solid(g), prism(P, front, circ(2.6, 24), null, 9, Z0));
  const mirror = mk("path", { class: "sil" }, g), mirCr = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "sil", d: slab([[-BW, -T / 2, Z0], [BW, -T / 2, Z0], [BW, -T / 2, Z1], [-BW, -T / 2, Z1]], [0, 1, 0], T) }, g);
  const lensRing = (r) => Array.from({ length: 48 }, (_, i) => {
    const t = (i / 48) * Math.PI * 2;
    return P(r * Math.cos(t), T / 2 + 0.2, (Z0 + Z1) / 2 + r * Math.sin(t));
  });
  const lens = mk("path", { class: "nf", d: poly(lensRing(12.5)) }, g);
  mk("path", { class: "nf lo", d: poly(lensRing(10.5)) }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 0.01) return;
    drawn = a;
    const s = Math.sin(rad(a)), c = Math.cos(rad(a)), q = (x, f) => [x, -T / 2 - L * f * s, Z1 + L * f * c];
    mirror.setAttribute("d", slab([q(-BW, 0), q(BW, 0), q(BW, 1), q(-BW, 1)], [0, c, s], T));
    const inner = [q(-BW + 3, 0.08), q(BW - 3, 0.08), q(BW - 3, 0.92), q(-BW + 3, 0.92)].map(([x, y, z]) => P(x, y + c * T, z + s * T));
    mirCr.setAttribute("d", poly(fillet(inner, [2, 2, 2, 2])));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over == null ? REST : lerp(MIN, MAX, over);
    mirror.classList.toggle("hi", over != null);
    lens.classList.toggle("hi", over == null);
    read.textContent = over == null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }

  const top = P(0, 0, Z1 + L)[1], bot = P(0, 0, 0)[1];
  bag.add(pointer(stage, {
    move: (p) => {
      over = Math.abs(p[0] - 200) > 130 ? null : clamp((bot - p[1]) / (bot - top), 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "zograscope",
  means: "A zograscope on its stand: the hinged mirror over the lens leans back as the pointer rises, bright while it moves.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 230], [222, 64], [200, 140], null],
  mount,
});
