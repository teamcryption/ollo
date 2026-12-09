/**
 * Bessemer converter: a pear-shaped steel vessel hung on two trunnions
 * between two pillars on a base slab, its mouth open at the top. The vessel
 * tilts on its trunnions toward the side the pointer is on, further the
 * further out the pointer goes, as if to pour. At rest it leans a little and
 * its mouth is bright. The slider is the most it will tilt.
 *
 * The pattern: a continuous lean (a spring on one angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, open, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS, r2, rad,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HC = 38, PY = 30, REST = 14, V = [0.61, 0.61, 0.5];
const PROFILE = [[-22, 9], [-19, 15], [-12, 18.5], [-2, 19.5], [7, 17.5], [15, 12.5], [23, 8.5], [30, 7.5]];

function frame(d) {
  const a = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  return [u, [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]]];
}
function ring(P, c, d, off, r, n = 40) {
  const [u, v] = frame(d);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
}

/** The half of a ring that faces the viewer, as an open line. */
function halfRing(P, c, d, off, r, n = 20) {
  const [u, v] = frame(d), dot = (w) => w[0] * V[0] + w[1] * V[1] + w[2] * V[2], f = Math.atan2(dot(v), dot(u));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = f - Math.PI / 2 + (i / n) * Math.PI, q = (j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
}

function mount({ stage, svg, read }, value) {
  let MAX = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  const ext = [];
  for (const s of [-1, 1]) { const a = rad(s * 100); ext.push([s * 30, 0, HC + 4], [30 * Math.sin(a) + 9, 0, HC + 30 * Math.cos(a)], [30 * Math.sin(a) - 9, 0, HC + 30 * Math.cos(a)]); }
  fit(C, [[-34, -40, 0], [34, 40, 0], [34, -40, 0], [-34, 40, 0], [0, 0, HC + 38]].concat(ext), 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1.2) => { const s = solid(g); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  box(-34, -40, 34, 40, 0, 5, 7, 2.2);
  box(-6, -PY - 8, 6, -PY, 5, HC + 5, 3, 1.2);
  const pin = (y0) => mk("path", { class: "sil", d: poly(hull(ring(P, [0, y0, HC], [0, 1, 0], 0, 4.5).concat(ring(P, [0, y0 + 10, HC], [0, 1, 0], 0, 4.5)))) }, g);
  pin(-PY);
  const body = mk("path", { class: "sil" }, g), belt = mk("path", { class: "nf lo" }, g), mouth = mk("path", { class: "nf" }, g);
  pin(PY - 10);
  box(-6, PY, 6, PY + 8, 5, HC + 5, 3, 1.2);

  const sp = spring(REST);
  let over = null, last = NaN;
  function draw() {
    const a = r2(sp.x);
    if (a === last) return;
    last = a;
    const d = [Math.sin(rad(a)), 0, Math.cos(rad(a))], c = [0, 0, HC];
    const pts = [];
    for (const [o, r] of PROFILE) pts.push(...ring(P, c, d, o, r));
    body.setAttribute("d", poly(hull(pts)));
    const up = d[0] * V[0] + d[2] * V[2] > 0;
    mouth.setAttribute("d", up ? poly(ring(P, c, d, 30, 6)) : "");
    belt.setAttribute("d", open(halfRing(P, c, d, -4, 20.6)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over == null ? REST : over;
    mouth.classList.toggle("hi", over == null);
    body.classList.toggle("hi", over != null);
    read.textContent = over == null ? "rest" : (over > 0 ? "+" : "") + Math.round(over) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], HC);
      over = Math.abs(x) > 80 || Math.abs(y) > 50 ? null : clamp(x / 50, -1, 1) * MAX;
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
  name: "bessemerconverter",
  means: "A Bessemer converter on its trunnions: the vessel tilts toward the side the pointer is on, as if to pour.",
  rules: [1, 3, 5, 8],
  range: [40, 70, 100],
  tour: [[269, 164], [130, 130], [300, 180], null],
  mount,
});
