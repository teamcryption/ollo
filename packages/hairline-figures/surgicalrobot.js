/**
 * Surgical robot: a patient lies on a pedestal table; a tower behind it holds
 * a boom with three thin instrument arms hanging over the body, and the
 * surgeon's console with its seat stands off at the near corner. The pointer
 * is where on the patient to work: the three instrument tips converge on it
 * on a spring and the arm nearest it is bright. At rest the tips meet just
 * off the middle, the centre arm bright. The slider is how stiff they follow.
 *
 * The pattern: a continuous aim (spotlights); the hit is on a fixed plane
 * through the patient's top, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 32, PZ = TOP + 9, MX = [-18, 0, 18], MY = -4, MZ = 76, REST = [-4, 1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-42, -42, 0], [42, 14, 0], [42, -42, 0], [-42, 14, 0], [76, -2, 0], [76, -34, 0], [0, -34, 82]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const s = solid(p); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  function tube(el, a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, n = d.map((x) => x / L);
    let u = Math.abs(n[2]) < 0.95 ? [-n[1], n[0], 0] : [1, 0, 0];
    const ul = Math.hypot(...u); u = u.map((x) => x / ul);
    const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], pts = [];
    for (const c of [a, b]) for (let i = 0; i < 14; i++) { const t = (i / 14) * Math.PI * 2; pts.push(P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])))); }
    el.setAttribute("d", poly(hull(pts)));
  }
  const ball = (el, c, r) => tube(el, [c[0], c[1], c[2] - r * 0.5], [c[0], c[1], c[2] + r * 0.5], r);

  // the tower behind the table: rolling base, column, boom and cross bar
  box(g, -12, -42, 12, -26, 0, 6, 4, 1.2);
  tube(mk("path", { class: "sil" }, g), [0, -34, 6], [0, -34, MZ], 4.5);
  box(g, -3, -38, 3, MY - 2, MZ, MZ + 5, 2, 0.8);
  box(g, -22, MY - 3, 22, MY + 3, MZ, MZ + 5, 2.5, 0.8);
  // the table and the patient on it
  box(g, -16, -10, 16, 10, 0, 3, 4, 1); box(g, -7, -5, 7, 5, 3, TOP - 4, 3, 1);
  box(g, -42, -12, 42, 12, TOP - 4, TOP, 4, 1.4);
  const head = mk("path", { class: "sil" }, g), body = mk("path", { class: "sil" }, g);
  ball(head, [-33, 0, TOP + 4.5], 4.5); tube(body, [-24, 0, TOP + 4], [28, 0, TOP + 3], 5);
  // the three arms: an upper link from the boom to a wrist, a thin instrument to the tip
  const arms = MX.map((x, k) => ({ k, m: [x, MY, MZ], up: mk("path", { class: "sil" }, g), wr: mk("path", { class: "sil" }, g), tool: mk("path", { class: "sil" }, g) }));
  // the console at the near corner, and its seat
  box(g, 60, -34, 74, -20, 0, 26, 3, 1.2); box(g, 60, -27, 74, -20, 26, 33, 2.5, 1);
  tube(mk("path", { class: "sil" }, g), [67, -6, 0], [67, -6, 14], 1.8);
  box(g, 61, -11, 73, -1, 14, 17, 3, 1); box(g, 61, -2, 73, 1, 17, 30, 1.5, 0.6);

  const tx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), ty = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let lastKey = "", over = null;
  function draw() {
    const key = tx.x.toFixed(2) + "," + ty.x.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    for (const a of arms) {
      const off = (a.k - 1) * 4, tip = [tx.x + off, ty.x + 1, PZ];
      const w = [tip[0] + off * 3, tip[1] - 6, PZ + 22];
      tube(a.up, a.m, w, 3); ball(a.wr, w, 3.6); tube(a.tool, w, tip, 1.5);
    }
  }
  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    tx.t = x; ty.t = y;
    let near = 1;
    if (over) { let bd = Infinity; arms.forEach((a) => { const d = Math.abs(a.m[0] - x); if (d < bd) { bd = d; near = a.k; } }); }
    arms.forEach((a) => a.tool.classList.toggle("hi", a.k === near));
    read.textContent = over ? "mm " + Math.round(Math.hypot(x - REST[0], y - REST[1]) * 4) : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], PZ);
      over = x < -46 || x > 46 || Math.abs(y) > 22 ? null : [clamp(x, -24, 26), clamp(y, -4, 4)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { tx.k = ty.k = 100 * v; tx.c = ty.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "surgicalrobot",
  means: "A surgical robot over a patient table: three thin instrument arms converge where the pointer is; the console waits.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 140], [174, 152], [192, 168], null],
  mount,
});
