/**
 * Poising tool: two long knife-edge jaws standing parallel on a base, and a
 * balance wheel whose staff rests across them. The pointer is where along the
 * jaws the wheel should be: it rolls there on a spring, turning as its staff
 * rolls, and its heavy spot, a bright dot on the rim, comes round with it.
 * At rest the wheel sits left of centre. The slider is how quickly it rolls.
 *
 * The pattern: a continuous position along one axis, the hit on a fixed plane.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const JX = 46, JY = 11, JZ = 36, R = 17, RI = 14.5, ST = 3.2, REST = -14, A0 = 1.1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-52, -24, 0], [52, 24, 0], [52, -24, 0], [-52, 24, 0], [-JX, 0, JZ + R + 2], [JX, 0, JZ + R + 2]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-52, -24, 52, 24, 8, 2);
  put(solid(g), prism(P, front, br, bi, 0, 6));
  const jaw = (y) => {
    for (const x of [-JX + 3, JX - 3]) { const [r, i] = rings(x - 3, y - 3, x + 3, y + 3, 2, 0.8); put(solid(g), prism(P, front, r, i, 6, JZ - 5)); }
    const [r, i] = rings(-JX, y - 2, JX, y + 2, 1.8, 0.7); put(solid(g), prism(P, front, r, i, JZ - 5, JZ));
  };
  jaw(-JY);
  const wheel = mk("path", { class: "sil" }, g), inner = mk("path", { class: "nf lo" }, g), arms = mk("path", { class: "nf" }, g);
  const spot = flatDot(g, C, 2, "dot");
  jaw(JY);
  const staff = mk("path", { class: "sil" }, g);

  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const ang = (x) => A0 - x / ST;
  let last = NaN;
  function draw() {
    const x = Math.round(s.x * 50) / 50;
    if (x === last) return;
    last = x;
    const a = ang(x), cz = JZ + 1.5;
    const ring = (r, y, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x + r * Math.cos(t), y, cz + r * Math.sin(t)); });
    wheel.setAttribute("d", poly(hull(ring(R, -1.2).concat(ring(R, 1.2)))));
    inner.setAttribute("d", poly(ring(RI, 1.2)));
    let d = "";
    for (let k = 0; k < 3; k++) { const t = a + (k * Math.PI * 2) / 3; d += seg(P(x, 1.2, cz), P(x + RI * Math.cos(t), 1.2, cz + RI * Math.sin(t))); }
    arms.setAttribute("d", d);
    place(spot, P(x + (R - 1.2) * Math.cos(a + Math.PI / 3), 1.4, cz + (R - 1.2) * Math.sin(a + Math.PI / 3)));
    const sp = [];
    for (const y of [-JY - 3, JY + 3]) for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; sp.push(P(x + 1.5 * Math.cos(t), y, cz + 1.5 * Math.sin(t))); }
    staff.setAttribute("d", poly(hull(sp)));
  }
  const deg = (x) => (((Math.round(((ang(x) + Math.PI / 3) * 180) / Math.PI) % 360) + 360) % 360);

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);
  function roll(p) {
    let x = null;
    if (p) { const [wx, wy] = unproj(C, p[0], p[1], JZ); if (Math.abs(wy) < 40 && Math.abs(wx) < JX + 20) x = clamp(wx, -JX + R + 2, JX - R - 2); }
    s.t = x ?? REST;
    read.textContent = x == null ? "rest" : deg(x) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: roll, leave: () => roll(null) }));
  bag.add(() => svg.replaceChildren());
  roll(null);
  return {
    set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "poisingtool",
  means: "A poising tool: the balance wheel rolls along the jaws to the pointer, its heavy spot coming round as it turns.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[233, 119], [165, 95], [285, 145], null],
  mount,
});
