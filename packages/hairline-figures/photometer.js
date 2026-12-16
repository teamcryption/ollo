/**
 * Bunsen photometer: an optical bench, a rail on two feet with a lamp at each
 * end, and between them a paper screen on a carriage with a grease spot at its
 * middle. The screen slides along the rail toward the pointer; the bright
 * spot is the mark. At rest it stands right of centre, where the brighter
 * lamp balances. The slider is how quickly it follows.
 *
 * The pattern: a continuous slide on a spring; the hit is on the rail's
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XL = 64, REST = 18, ZR = 4;
const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-72, -12, -6], [72, 12, -6], [72, -12, -6], [-72, 12, -6], [-XL, 0, 48], [XL, 0, 48], [50, 0, 40]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, s = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const col = (cx, cy, r, b, z0, z1, s = solid(g)) => { put(s, prism(P, front, at(circ(r, 24), cx, cy), at(circ(r - b, 24), cx, cy), z0, z1)); return s; };
  box(-68, -10, -58, 10, 2, 0.8, -6, 0);
  box(58, -10, 68, 10, 2, 0.8, -6, 0);
  box(-70, -3, 70, 3, 1.4, 0.6, 0, ZR);
  const lamp = (x) => {
    col(x, 0, 2.4, 0.7, ZR, 24);
    col(x, 0, 8, 1.4, 24, 40);
    col(x, 0, 2.6, 0.8, 40, 47);
  };
  lamp(-XL);
  const car = solid(g), post = solid(g), screen = solid(g);
  const spot = mk("path", { class: "nf hi" }, g);
  lamp(XL);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  function draw(x) {
    const key = x.toFixed(2);
    if (key === last) return;
    last = key;
    box(x - 5, -6, x + 5, 6, 1.5, 0.7, ZR, 9, car);
    col(x, 0, 1.6, 0.5, 9, 14, post);
    box(x - 1, -15, x + 1, 15, 0.9, 0.4, 14, 42, screen);
    spot.setAttribute("d", poly(circ(6, 24).map((q) => P(x + 1.05, q.u, 28 + q.v))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function set(x) {
    sp.t = x ?? REST;
    read.textContent = x == null ? "rest" : `${Math.round(x + XL)} cm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], ZR); set(Math.abs(y) > 45 || Math.abs(x) > 80 ? null : clamp(x, -50, 42)); },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw(REST);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "photometer",
  means: "A Bunsen photometer: the grease-spot screen slides along the rail between two lamps, toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[173, 178], [133, 158], [255, 218], null],
  mount,
});
