/**
 * Corn picker: a combine with big drive wheels, small steering wheels, a
 * grain tank and a glazed cab, and a corn head of five pointed snouts on a
 * feeder in front. The pointer walks forward along the machine: the further
 * ahead, the lower the head tips its snouts toward the stalks, on a spring.
 * At rest the head hangs a little, its snouts bright. The slider is how
 * quickly the head follows.
 *
 * The pattern: one continuous angle; the hit is on the ground plane.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HX = 18, HZ = 20, UP = -6, DOWN = 22, REST = 6, SY = [-28, -14, 0, 14, 28];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-54, -26, 0], [-54, 26, 0], [HX + 52, -34, 0], [HX + 52, 34, 0], [HX + 50, 0, HZ + 12], [-4, -10, 66], [-40, 16, 58]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1.2) => { const [rr, ri] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, rr, ri, z0, z1)); };
  function wheel(cx, y0, t, R) {
    const ring = (r, y) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return P(cx + r * Math.cos(a), y, R + r * Math.sin(a)); });
    put(solid(g), { sil: poly(hull(ring(R, y0).concat(ring(R, y0 + t)))), crease: poly(ring(R * 0.55, y0 + t)) });
    mk("path", { class: "nf lo", d: poly(ring(R * 0.2, y0 + t)) }, g);
  }
  // far wheels, body, grain tank, cab, feeder, near wheels
  wheel(-40, -24, 4, 9); wheel(-4, -27, 6, 15);
  box(-50, -20, 12, 20, 12, 42, 4, 1.4);
  const tk = rrect(-44, -16, -12, 16, 4), tt = rrect(-46, -18, -10, 18, 4), ti = rrect(-44.8, -16.8, -11.2, 16.8, 2.8);
  put(solid(g), { sil: poly(hull(tk.map((q) => P(q.u, q.v, 42)).concat(tt.map((q) => P(q.u, q.v, 56))))), crease: poly(ti.map((q) => P(q.u, q.v, 56))) });
  box(-6, -12, 12, 10, 42, 60, 3, 1);
  mk("path", { class: "nf lo", d: poly(rrect(-8, 46, 6, 58, 1.5).map((q) => P(12, q.u, q.v))) + poly(rrect(-4, 46, 10, 58, 1.5).map((q) => P(q.u, 10, q.v))) }, g);
  box(-8, -14, 14, 12, 60, 63, 2, 0.8);
  box(10, -11, HX + 1, 11, HZ - 6, HZ + 10, 2, 0.8);
  wheel(-40, 20, 4, 9); wheel(-4, 21, 6, 15);

  // the corn head: a trough and five snouts, all in the header's frame
  const trough = solid(g), snouts = SY.map(() => solid(g));
  snouts.forEach((s) => s.sil.classList.add("hi"));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const a = sp.x * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    const at = (u, v, w) => P(HX + u * ca + w * sa, v, HZ - u * sa + w * ca);
    const tr = rrect(-34, 0, 34, 14, 3), tw = (q, u) => at(u, q.u, q.v);
    put(trough, { sil: poly(hull(tr.map((q) => tw(q, 0)).concat(tr.map((q) => tw(q, 16))))), crease: open([at(14.6, -33, 12.6), at(14.6, 33, 12.6)]) });
    SY.forEach((y, i) => {
      const base = rrect(y - 4.5, 0, y + 4.5, 9, 3).map((q) => at(15, q.u, q.v));
      const tip = [0, 1, 2, 3, 4, 5].map((k) => at(50, y + 0.9 * Math.cos(k * 1.05), 1.6 + 0.9 * Math.sin(k * 1.05)));
      put(snouts[i], { sil: poly(hull(base.concat(tip))), crease: open([at(17, y, 8.4), at(48.5, y, 2.4)]) });
    });
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > -80 && x < HX + 70 && Math.abs(y) < 60;
      if (over) sp.t = lerp(UP, DOWN, clamp((x + 30) / 90, 0, 1));
    }
    if (!over) sp.t = REST;
    read.textContent = over ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cornpicker",
  means: "A combine with a five-snout corn head: the picking snouts tip down toward the stalks as the pointer moves ahead of it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[190, 150], [252, 200], [280, 241], null],
  mount,
});
