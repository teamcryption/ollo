/**
 * Slag pot carrier: a low wheeled carrier with its cab at the back and two
 * upright arms at the front, holding a conical slag pot on pins between
 * them. The nearer the pointer comes in front of the pot, the further the
 * arms tip the pot forward to empty it. At rest the pot sits nearly upright
 * and its rim is bright. The slider is the most it will tip.
 *
 * The pattern: a continuous tip (a spring on one angle); the hit is on a
 * fixed plane at the pins' height.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS, r2, rad,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 14, PZ = 36, AY = 21, REST = 8, V = [0.61, 0.61, 0.5];

function frame(d) {
  const a = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  return [u, [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]]];
}
function ring(P, c, d, off, r, n = 36) {
  const [u, v] = frame(d);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
}
const cyl = (P, c, d, r, L) => poly(hull(ring(P, c, d, -L / 2, r, 24).concat(ring(P, c, d, L / 2, r, 24))));

function mount({ stage, svg, read }, value) {
  let MAX = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-46, -24, 0], [40, 24, 0], [40, -24, 0], [-46, 24, 0], [-46, 0, 40], [PX, 0, PZ + 22], [PX + 42, 0, PZ + 10], [PX + 38, 0, PZ - 20]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1.2) => { const s = solid(g); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const wheel = (x, y) => {
    mk("path", { class: "sil", d: cyl(P, [x, y, 8], [0, 1, 0], 8, 6) }, g);
    mk("path", { class: "nf lo", d: poly(ring(P, [x, y, 8], [0, 1, 0], 3, 4.5, 24)) }, g);
  };
  wheel(-30, -19); wheel(22, -19);
  box(-46, -16, 40, 16, 8, 16, 4, 1.5);
  box(-46, -15, -26, 15, 16, 40, 5, 1.8);
  box(PX - 4, -AY - 3, PX + 4, -AY + 2, 16, PZ + 4, 2, 0.8);
  const pot = mk("path", { class: "sil" }, g), rim = mk("path", { class: "nf" }, g);
  box(PX - 4, AY - 2, PX + 4, AY + 3, 16, PZ + 4, 2, 0.8);
  wheel(-30, 19); wheel(22, 19);

  const sp = spring(REST);
  let over = null, last = NaN;
  function draw() {
    const a = r2(sp.x);
    if (a === last) return;
    last = a;
    const d = [Math.sin(rad(a)), 0, Math.cos(rad(a))], c = [PX, 0, PZ];
    pot.setAttribute("d", poly(hull(ring(P, c, d, -14, 10).concat(ring(P, c, d, -4, 15), ring(P, c, d, 10, 18.5)))));
    const up = d[0] * V[0] + d[2] * V[2] > 0;
    rim.setAttribute("d", up ? poly(ring(P, c, d, 10, 16.5)) : "");
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over == null ? REST : over;
    rim.classList.toggle("hi", over == null);
    pot.classList.toggle("hi", over != null);
    read.textContent = over == null ? "rest" : Math.round(over) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], PZ);
      over = x < PX - 30 || x > PX + 90 || Math.abs(y) > 50 ? null : REST + clamp((x - PX + 10) / 50, 0, 1) * (MAX - REST);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { MAX = v; }, destroy: bag.dispose };
}

hairline({
  name: "slagpotcarrier",
  means: "A slag pot carrier: its arms tip the pot forward to empty it as the pointer comes in front of it.",
  rules: [1, 3, 5, 8],
  range: [50, 80, 110],
  tour: [[205, 125], [275, 164], [320, 190], null],
  mount,
});
