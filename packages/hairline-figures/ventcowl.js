/**
 * Ventilator cowl: a ship's deck ventilator, a round trunk on a flanged
 * foot that bends over at the top into a wide flared bell. The pointer is the
 * wind: the cowl swivels on its trunk to turn its mouth to it, on a spring.
 * At rest it faces down-left, its mouth rim bright.
 * The slider is how quickly the cowl follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is on the
 * deck's plane, which never moves; the bend and bell repaint far to near.
 */
const { Cam, circ, fit, facing, hull, open, poly, prism, proj, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1)), dep = (p) => p[0] + p[1] + 0.816 * p[2];
const cen = (pts) => mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length);
const ring3 = (c, d, r, n = 24) => { d = unit(d); const u = unit(Math.abs(d[2]) < 0.9 ? cross(d, [0, 0, 1]) : cross(d, [1, 0, 0])), v = cross(d, u);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return add(c, add(mul(u, r * Math.cos(t)), mul(v, r * Math.sin(t)))); }); };
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

const R = 8, TOP = 46, RB = 13, NSEG = 5, BELL = 13, MOUTH = 17, REST = 70 * Math.PI / 180;

/** The bend and the bell for a yaw: rings along the arc, then the flared mouth. */
function pose(yaw) {
  const d = [Math.cos(yaw), Math.sin(yaw), 0], up = [0, 0, 1], o = add(mul(d, RB), [0, 0, TOP]);
  const at = (t) => add(o, add(mul(d, -RB * Math.cos(t)), mul(up, RB * Math.sin(t))));
  const tan = (t) => add(mul(d, Math.sin(t)), mul(up, Math.cos(t)));
  const segs = [];
  for (let i = 0; i < NSEG; i++) {
    const t0 = (i / NSEG) * Math.PI / 2, t1 = ((i + 1) / NSEG) * Math.PI / 2;
    segs.push(ring3(at(t0), tan(t0), R).concat(ring3(at(t1), tan(t1), R)));
  }
  const e = at(Math.PI / 2), m = add(e, mul(d, BELL));
  const bell = ring3(e, d, R).concat(ring3(add(e, mul(d, BELL * 0.55)), d, R + 3), ring3(m, d, MOUTH));
  return { d, segs, bell, mouth: ring3(m, d, MOUTH, 40), throat: ring3(add(m, mul(d, -1.5)), d, MOUTH - 2.2, 40) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.5);
  const ext = [[-20, -20, 0], [20, 20, 0], [20, -20, 0], [-20, 20, 0]];
  for (let k = 0; k < 8; k++) { const p = pose(k * Math.PI / 4); ext.push(...p.mouth); }
  fit(C, ext, 200, 166);
  const P = proj(C), S = (q) => P(q[0], q[1], q[2]), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(17, 48), circ(15.6, 48), 0, 2.2));
  put(solid(g), prism(P, front, circ(R + 1.6, 40), circ(R + 0.6, 40), 2.2, 6));
  const trunk = solid(g);
  put(trunk, prism(P, front, circ(R, 40), null, 6, TOP));
  const parts = mk("g", {}, g), segs = Array.from({ length: NSEG }, () => solid(parts)), bell = solid(parts);
  const mouth = mk("path", { class: "" }, bell.g), throat = mk("path", { class: "nf lo" }, bell.g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const p = pose(sp.x), items = [];
    p.segs.forEach((s, i) => {
      segs[i].sil.setAttribute("d", poly(hull(s.map(S))));
      items.push({ el: segs[i].g, z: dep(cen(s)) });
    });
    bell.sil.setAttribute("d", poly(hull(p.bell.map(S))));
    const open_ = dep(p.d) > 0;
    mouth.setAttribute("d", open_ ? poly(p.mouth.map(S)) : "");
    throat.setAttribute("d", open_ ? poly(p.throat.map(S)) : "");
    bell.cr.setAttribute("d", open_ ? "" : open(p.mouth.slice(0, 13).map(S)));
    mouth.classList.toggle("sil", open_); mouth.classList.toggle("hi", open_);
    bell.sil.classList.toggle("hi", !open_);
    items.push({ el: bell.g, z: dep(cen(p.bell)) + (open_ ? 4 : -4) });
    items.sort((a, b) => a.z - b.z).forEach((o) => parts.appendChild(o.el));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const aim = over == null ? REST : over;
    sp.t = sp.t + wrap(aim - sp.t);
    read.textContent = over == null ? "rest" : ((Math.round(aim * 180 / Math.PI) % 360) + 360) % 360 + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], 0), r = Math.hypot(x, y);
      over = r > 95 || r < 4 ? null : Math.atan2(y, x);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "ventcowl",
  means: "A ship's ventilator cowl: the bell-mouthed cowl swivels on its trunk to face the wind, which is where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[310, 250], [80, 210], [150, 295], null],
  mount,
});
