/**
 * Thunder run: the long sloping wooden trough a theatre rolls cannonballs
 * down for thunder, on two trestles, with a latch pin at its high end. The
 * pointer releases the ball: it rolls down the trough to the point under the
 * pointer, on a spring. At rest the ball waits at the latch, the latch
 * bright. The slider is the run's length, in metres.
 *
 * The pattern: a continuous position (terrain's spring) along one path; the
 * hit maps the pointer's screen x along the trough, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, run, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const L = 150, Y1 = 20, ZH = 46, DROP = 0.24, BR = 6.5, REST = 12, FL = 3, WALL = 7;
const zf = (x) => ZH - x * DROP;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let M = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[0, 0, ZH + WALL], [L, Y1, 0], [L, 0, zf(L) + WALL], [0, Y1, 0], [L, Y1, zf(L)]], 200, 166);
  const P = proj(C), front = facing(C);
  const SS = Math.hypot(P(1, 0, 0)[0] - P(0, 0, 0)[0], P(0, 1, 0)[0] - P(0, 0, 0)[0]);
  const g = mk("g", {}, svg);
  /** a solid whose base and top follow the slope */
  const slab = (x0, y0, x1, y1, r, b, lo, hi) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b);
    const pts = o.map((q) => P(q.u, q.v, zf(q.u) + lo)).concat(o.map((q) => P(q.u, q.v, zf(q.u) + hi)));
    put(solid(g), { sil: poly(hull(pts)), crease: open(run(i, front).map((q) => P(q.u, q.v, zf(q.u) + hi))) });
  };
  const leg = (x) => { const [o, i] = rings(x - 2.5, 2, x + 2.5, Y1 - 2, 1.4, 0.6); put(solid(g), prism(P, front, o, i, 0, zf(x) - FL - 0.2)); };

  // the trestles under it, the far wall, the floor, the ball, the near wall
  leg(22); leg(124);
  slab(0, 0, L, 2.6, 1.2, 0.5, -FL, WALL);
  const latch = flatDot(g, C, 1.5, "dot");
  place(latch, P(3, 1.3, zf(3) + WALL));
  slab(0, 2.6, L, Y1 - 2.6, 1.2, 0.6, -FL, 0);
  const ball = mk("path", { class: "sil", d: "" }, g);
  slab(0, Y1 - 2.6, L, Y1, 1.2, 0.5, -FL, WALL);

  const sp = spring(REST);
  let drawn = NaN;
  function draw() {
    const x = clamp(sp.x, REST, L - BR - 2);
    if (Math.abs(x - drawn) < 1e-3) return;
    drawn = x;
    const [cx, cy] = P(x, Y1 / 2, zf(x) + BR), pts = [];
    for (let k = 0; k < 36; k++) { const t = (k / 36) * Math.PI * 2; pts.push([cx + BR * SS * Math.cos(t), cy + BR * SS * Math.sin(t)]); }
    ball.setAttribute("d", poly(pts));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(x) {
    const on = x !== null;
    sp.t = on ? clamp(x, REST, L - BR - 2) : REST;
    ball.setAttribute("class", on ? "sil hi" : "sil");
    latch.setAttribute("class", on ? "dot off" : "dot");
    read.textContent = on ? (((sp.t - REST) / (L - BR - 2 - REST)) * M).toFixed(1) + "m" : "rest";
    B.wake();
  }

  const a = P(0, Y1 / 2, zf(0)), b = P(L, Y1 / 2, zf(L));
  bag.add(pointer(stage, {
    move: (p) => {
      const t = (p[0] - a[0]) / (b[0] - a[0]), yl = a[1] + (b[1] - a[1]) * clamp(t, 0, 1);
      retarget(t > -0.05 && t < 1.05 && Math.abs(p[1] - yl) < 40 ? t * L : null);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { M = v; }, destroy: bag.dispose };
}

hairline({
  name: "thunderrun",
  means: "A theatre thunder run: the pointer lets the cannonball roll down the sloping trough to the point under it.",
  rules: [1, 3, 5, 8],
  range: [4, 8, 12],
  tour: [[108, 79], [200, 151], [292, 225], null],
  mount,
});
