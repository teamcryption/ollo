/**
 * Treadle hammer: a smith's foot-powered hammer on a skid, a rear post with a
 * pivoting arm, a round hammer head over an anvil block, and a treadle at the
 * foot linked up to the arm. The pointer is how hard the treadle is pressed:
 * toward the anvil the treadle goes down and the head drops onto the anvil.
 * At rest the head is raised, bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous value on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, lerp, poly, proj, rings, prism, facing, unproj, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PV = [-30, 0, 62], ARM = 58, UP = 12, DOWN = -20.5, TP = [-30, 0, 7], TL = 46, REST = 0.12;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function disk(P, c, d, r, n = 16) {
  d = nrm(d);
  let u = cross(d, [0, 0, 1]); if (Math.hypot(...u) < 1e-3) u = cross(d, [1, 0, 0]);
  u = nrm(u); const v = cross(u, d);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
}
const rod = (P, a, b, r, n = 16) => poly(hull(disk(P, a, sub(b, a), r, n).concat(disk(P, b, sub(b, a), r, n))));
const arm = (deg, l) => [PV[0] + l * Math.cos(rad(deg)), 0, PV[2] + l * Math.sin(rad(deg))];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-44, -16, 0], [44, 16, 0], [-44, 16, 0], [44, -16, 0], [-30, 0, 66], arm(UP, ARM + 6), [arm(UP, ARM)[0], 0, arm(UP, ARM)[2] - 16]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-44, -16, 44, 16, 5, 1.6, 0, 3);
  box(-35, -5, -25, 5, 2, 0.8, 3, 60);
  mk("path", { class: "sil", d: rod(P, [-30, -6, 62], [-30, 6, 62], 3) }, g);
  const treadle = mk("path", { class: "sil" }, g), pedal = mk("path", { class: "sil" }, g), link = mk("path", { class: "sil" }, g);
  box(20, -8, 36, 8, 2.5, 1, 3, 22);
  box(17, -10, 39, 10, 2.5, 1, 22, 26);
  const armEl = mk("path", { class: "sil" }, g), head = mk("path", { class: "sil hi" }, g), face = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const f = clamp(sp.x, 0, 1), b = lerp(UP, DOWN, f), t = lerp(16, 0, f);
    const q = [TP[0] + TL * Math.cos(rad(t)), 0, TP[2] + TL * Math.sin(rad(t))];
    treadle.setAttribute("d", rod(P, TP, q, 2));
    pedal.setAttribute("d", rod(P, [q[0], -7, q[2]], [q[0], 7, q[2]], 2.4));
    const a = arm(b, TL);
    link.setAttribute("d", rod(P, q, a, 1.4, 10));
    const e = arm(b, ARM);
    armEl.setAttribute("d", rod(P, PV, [e[0] + 3, 0, e[2]], 2.6));
    head.setAttribute("d", rod(P, [e[0], 0, e[2] + 2], [e[0], 0, e[2] - 14], 6, 24));
    face.setAttribute("d", poly(disk(P, [e[0], 0, e[2] + 2], [0, 0, 1], 4.4, 20)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over == null ? "rest" : Math.round(over * (UP - DOWN)) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(y) > 60 || x < -80 || x > 90 ? null : clamp((x + 30) / 60, 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "treadlehammer",
  means: "A treadle hammer: the pointer presses the foot treadle, and the arm drops its round head onto the anvil.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[149, 196], [234, 239], [268, 256], null],
  mount,
});
