/**
 * Fundus camera: a table with a chin rest at its far end (two posts, a chin
 * cup on a stem, a forehead bar) and, on a sled, the camera head: a body with
 * a lens barrel aimed at the chin rest and a joystick behind. The pointer,
 * moving along the table, slides the head toward it. At rest the head stands
 * midway and the lens is bright. The slider is the reach of the slide.
 *
 * The pattern: one continuous value on a spring, read from the pointer on the
 * table's top plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const REST = 42, NEAR = 31, FAR = 58, TOP = 6;

/** Two screen rings round the axis from a to b: a tube's ends. */
function tube(P, a, b, r1, r2, n = 24) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), L = Math.hypot(...d), e = d.map((x) => x / L);
  let u = [e[1], -e[0], 0]; const un = Math.hypot(...u) || 1; u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  return [ring(a, r1), ring(b, r2)];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 100;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[0, 0, 0], [92, 44, 0], [92, 0, 0], [0, 44, 0], [4, 6, 62], [10, 38, 62], [FAR + 24, 22, 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, s = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (s, x, y, r, z0, z1, b = 0.5) => { put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };

  box(0, 0, 92, 44, 5, 1.5, 0, TOP);
  // the chin rest, far to near
  box(4, 6, 10, 10, 1.5, 0.6, TOP, 56);
  cyl(solid(g), 8, 22, 1.6, TOP, 30);
  box(3, 15, 14, 29, 4, 1.2, 30, 33);
  box(4, 34, 10, 38, 1.5, 0.6, TOP, 56);
  box(4, 5, 10, 39, 2.5, 0.8, 56, 61);

  // the camera head: sled, lens barrel, body, joystick
  const sled = solid(g), lens = mk("path", { class: "sil" }, g), lensRim = mk("path", { class: "nf lo" }, g);
  const body = solid(g), stick = solid(g), knob = solid(g);
  function draw(x) {
    box(x, 9, x + 26, 35, 4, 1.2, TOP, 11, sled);
    const [a, b] = tube(P, [x + 5, 22, 30], [x - 9, 22, 30], 7, 5);
    lens.setAttribute("d", poly(hull(a.concat(b))));
    lensRim.setAttribute("d", poly(tube(P, [x - 2, 22, 30], [x - 3, 22, 30], 6.2, 6.2)[0]));
    box(x + 4, 12, x + 20, 32, 4, 1.4, 11, 40, body);
    cyl(stick, x + 23, 22, 1.2, 11, 19);
    cyl(knob, x + 23, 22, 2.4, 19, 23, 0.7);
  }
  const sp = spring(REST);
  let last = REST;
  draw(REST);
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (sp.x !== last) { last = sp.x; draw(clamp(sp.x, NEAR - 4, FAR + 4)); }
    return m;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the table's top plane
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 30);
    return x < -20 || x > 112 || y < -40 || y > 80 ? null : clamp(x - 6, NEAR, FAR);
  }
  function set(x) {
    sp.t = x === null ? REST : REST + (x - REST) * reach;
    lens.classList.toggle("hi", x === null);
    body.sil.classList.toggle("hi", x !== null);
    read.textContent = x === null ? "rest" : Math.round((sp.t - 23) * 1.5) + " mm";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "funduscamera",
  means: "A fundus camera on its table: the pointer slides the camera head along the table toward the chin rest or away from it.",
  rules: [1, 3, 5, 8],
  range: [30, 80, 100],
  tour: [[233, 195], [180, 175], [275, 235], null],
  mount,
});
