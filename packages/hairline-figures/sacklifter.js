/**
 * Sack lifter: a hand-cranked sack hoist, a tall twin-rail mast on a wheeled
 * U-frame with push handles at its top, a platform with a lipped front that
 * rides the mast on a backplate, and a crank on a round gearbox on its side.
 * The pointer's height along the mast is where the platform should be: the
 * crank turns and the platform rises or sinks to it, on a spring. At rest the
 * platform is a third of the way up, bright. The slider is how quickly it
 * follows.
 *
 * The pattern: a continuous value (terrain's spring); the hit maps the
 * pointer onto the mast's fixed line.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H0 = 8, H1 = 82, REST = 32, TOP = 104, GZ = 52;

function tube(P, a, b, r, n = 16) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const h = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  const A = ring(a), B = ring(b);
  return { sil: poly(hull(A.concat(B))), b: poly(B) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-16, -26, 0], [32, 26, 0], [32, -16, 0], [-16, 26, 0], [-22, -14, TOP + 12], [-22, 14, TOP + 12], [32, 14, H1 + 8], [-1, 28, GZ - 14]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7) => { const s = solid(parent); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const pipe = (a, b, r, cls = "sil") => { const t = tube(P, a, b, r); mk("path", { d: t.sil, class: cls }, g); return t; };
  const wheel = (y0, y1) => { const t = pipe([-8, y0, 8], [-8, y1, 8], 8); mk("path", { d: t.b + tube(P, [-8, y1, 8], [-8, y1 + 1, 8], 2.5).sil, class: "nf lo" }, g); };

  // push handles and their grip, far wheel, the far side of the frame, the mast
  pipe([-22, -15, TOP + 10], [-22, 15, TOP + 10], 2.2);
  pipe([-2, -11, TOP + 2], [-21, -11, TOP + 10], 1.8);
  pipe([-2, 11, TOP + 2], [-21, 11, TOP + 10], 1.8);
  wheel(-25, -19);
  box(g, -6, -16, 30, -10, 0, 5);
  box(g, -12, -16, 0, 16, 2, 8, 2, 0.8);
  box(g, -4, -14, 2, -8, 8, TOP);
  box(g, -4, 8, 2, 14, 8, TOP);
  box(g, -5, -15, 3, 15, TOP, TOP + 5, 2, 0.8);
  box(g, -6, 10, 30, 16, 0, 5);
  wheel(19, 25);

  // the carriage: backplate, platform and its lip
  const car = mk("g", {}, g);
  const plate = solid(car), deck = solid(car), lip = solid(car);
  deck.sil.classList.add("hi");
  // the crank: round gearbox, arm and knob
  const gear = pipe([-1, 14, GZ], [-1, 19, GZ], 7);
  mk("path", { d: gear.b, class: "nf lo" }, g);
  const arm = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  function draw(h) {
    const v = Math.round(h * 20) / 20;
    if (v === last) return;
    last = v;
    put(plate, prism(P, front, ...rings(2, -13, 6, 13, 1.5, 0.7), v, v + 20));
    put(deck, prism(P, front, ...rings(6, -13, 32, 13, 2, 0.9), v, v + 3));
    put(lip, prism(P, front, ...rings(28, -13, 32, 13, 1.5, 0.7), v + 3, v + 7));
    const th = v * 0.11, e = [-1 + 13 * Math.cos(th), 20, GZ + 13 * Math.sin(th)];
    arm.setAttribute("d", tube(P, [-1, 20, GZ], e, 2).sil);
    knob.setAttribute("d", tube(P, e, [e[0], 28, e[2]], 2.4).sil);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const base = P(16, 0, 0), dz = base[1] - P(16, 0, 1)[1], mid = P(10, 0, 50);
  function aim(h) {
    sp.t = over ? h : REST;
    read.textContent = over ? `${Math.round(sp.t)} cm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      over = Math.abs(sx - mid[0]) < 90 && sy > 10 && sy < 310;
      aim(clamp(Math.round((base[1] - sy) / dz / 2) * 2, H0, H1));
    },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST);
  draw(REST);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "sacklifter",
  means: "A hand-cranked sack lifter: the crank turns and the platform rides the mast to the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[225, 149], [225, 240], [225, 100], null],
  mount,
});
