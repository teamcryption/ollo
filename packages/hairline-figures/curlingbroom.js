/**
 * Curling broom: a broom on a sheet of ice, its handle held at a fixed grip
 * and its brush head, a pad under a rounded block, down on the ice. The
 * pointer is where to sweep: the head slides across the ice toward it on a
 * spring, turning square to the handle, the head bright. At rest the head
 * sits a little off the line. The slider is how quickly the head follows.
 *
 * The pattern: a continuous aim (terrain's spring) on the ice's plane, which
 * never moves; the reach is clamped to a circle.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const G = [-74, 6, 58], REST = [6, 12], REACH = 30, HW = 20, HD = 6;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };

/** A round rod between two world points, as one hull. */
function rod(P, a, b, r) {
  const e = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = unit(cross(e, [0, 0, 1])), v = cross(u, e), pts = [];
  for (const o of [a, b]) for (let i = 0; i < 16; i++) {
    const t = (i / 16) * Math.PI * 2, q = (j) => o[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    pts.push(P(q(0), q(1), q(2)));
  }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-60, -54, -3], [56, 54, -3], [56, -54, -3], [-60, 54, -3], G, [-80, 6, 62]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [ir, ii] = rings(-60, -54, 56, 54, 10, 2);
  put(solid(g), prism(P, front, ir, ii, -3, 0));
  const handle = mk("path", { class: "sil" }, g), cap = mk("path", { class: "nf" }, g);
  const pad = solid(g), head = solid(g);
  head.sil.classList.add("hi");
  const PAD = rrect(-HD - 1.5, -HW - 1.5, HD + 1.5, HW + 1.5, 3), PADI = rrect(-HD, -HW, HD, HW, 2);
  const HEAD = rrect(-HD, -HW + 2, HD, HW - 2, 4), HEADI = rrect(-HD + 1.6, -HW + 3.6, HD - 1.6, HW - 3.6, 2.4);
  const hx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), hy = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let lastKey = "";

  function draw() {
    const key = hx.x.toFixed(2) + "," + hy.x.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    const x = hx.x, y = hy.x, a = Math.atan2(y - G[1], x - G[0]);
    handle.setAttribute("d", rod(P, [x, y, 9], G, 1.8));
    cap.setAttribute("d", rod(P, G, [G[0] - 3 * Math.cos(a), G[1] - 3 * Math.sin(a), G[2] + 2.4], 2.6));
    put(pad, prism(P, front, turn(PAD, a, x, y), turn(PADI, a, x, y), 0, 3));
    put(head, prism(P, front, turn(HEAD, a, x, y), turn(HEADI, a, x, y), 3, 10));
  }
  const B = register(stage, (dt) => { const m1 = stepS(hx, dt), m2 = stepS(hy, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function aim(t) {
    const [x, y] = t ?? REST;
    hx.t = x; hy.t = y;
    read.textContent = t ? `${1 + Math.round(Math.hypot(x - REST[0], y - REST[1]) / 6)} strokes` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), dx = x - REST[0], dy = y - REST[1], d = Math.hypot(dx, dy);
      if (d > 120) return aim(null);
      const k = Math.min(1, REACH / (d || 1));
      aim([REST[0] + dx * k, REST[1] + dy * k]);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  void clamp;
  return { set: (v) => { hx.k = hy.k = 100 * v; hx.c = hy.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "curlingbroom",
  means: "A curling broom on the ice: its brush head sweeps across toward the pointer, turning square to the handle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[197, 232], [140, 200], [250, 210], null],
  mount,
});
