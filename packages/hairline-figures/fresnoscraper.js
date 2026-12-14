/**
 * Fresno scraper: the horse-drawn earth scoop, a wide steel bucket with curved
 * back and side plates, a long Johnson-bar handle behind and a bail reaching
 * forward to the hitch. The pointer is how far forward the load goes: the
 * bucket tips over its cutting edge to dump, further the further ahead the
 * pointer is. At rest it sits a little tilted, the cutting edge bright.
 * The slider is how quickly the bucket follows (a stiffer or softer spring).
 *
 * The pattern: a continuous tip (a spring on one angle); the hit is on the
 * ground plane, which never moves; parts are painted far to near each frame.
 */
const { Cam, clamp, fit, hull, open, poly, proj, seg, unproj, spring, stepS, disposer, mk, pointer, register, solid } = HL;

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1)), dep = (p) => p[0] + p[1] + 0.816 * p[2];
const cen = (pts) => mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length);
const rot = (p, o, k, a) => { const v = sub(p, o), c = Math.cos(a), s = Math.sin(a), d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  return add(o, add(add(mul(v, c), mul(cross(k, v), s)), mul(k, d * (1 - c)))); };
const ring3 = (c, d, r, n = 12) => { d = unit(d); const u = unit(Math.abs(d[2]) < 0.9 ? cross(d, [0, 0, 1]) : cross(d, [1, 0, 0])), v = cross(d, u);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return add(c, add(mul(u, r * Math.cos(t)), mul(v, r * Math.sin(t)))); }); };
const tube = (a, b, r0, r1 = r0) => ring3(a, sub(b, a), r0).concat(ring3(b, sub(b, a), r1));

const W = 26, T = 1.4, EDGE = [0, 16, 0], AX = [1, 0, 0], HITCH = [0, 46, 7];
const PROF = [[16, 0], [-8, 0], [-14, 8], [-13, 16], [-8, 20]];
const REST = 12, AMAX = 100;
// the bucket's plates in its own frame: two side plates, the floor, the curved back in three strips
const PLATES = [W - T, -W].map((x) => PROF.map(([y, z]) => [x, y, z]).concat(PROF.map(([y, z]) => [x + T, y, z])));
for (let i = 0; i < 4; i++) {
  const [a, b] = [PROF[i], PROF[i + 1]], n = unit([0, -(b[1] - a[1]), b[0] - a[0]]), o = mul(n, -T);
  const q = [[-W, a[0], a[1]], [W, a[0], a[1]], [W, b[0], b[1]], [-W, b[0], b[1]]];
  PLATES.push(q.concat(q.map((p) => add(p, o))));
}

function pose(deg) {
  const a = -deg * Math.PI / 180, R = (p) => rot(p, EDGE, AX, a);
  const plates = PLATES.map((pl) => pl.map(R));
  const top = R([0, -13.5, 15]), end = R([0, -52, 31]);
  const tubes = [tube(top, end, 1.5), tube(add(end, [-6, 0, 0]), add(end, [6, 0, 0]), 1.6)];
  for (const s of [-1, 1]) tubes.push(tube(R([s * (W + 1.5), 7, 7]), HITCH, 1.1));
  return { plates, tubes, outline: plates[0].concat(plates[1]), edge: [R([-W, 16, 0]), R([W, 16, 0])] };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  const ext = [];
  for (const d of [0, 45, 90, AMAX]) { const p = pose(d); ext.push(...p.outline, ...p.tubes.flat()); }
  fit(C, ext, 200, 166);
  const P = proj(C), S = (q) => P(q[0], q[1], q[2]);
  const g = mk("g", {}, svg);
  const bucket = mk("g", {}, g), plates = PLATES.map(() => mk("path", { class: "lo" }, bucket));
  const outline = mk("path", { class: "nf sil" }, bucket), edge = mk("path", { class: "nf lo" }, bucket);
  const tubes = [0, 1, 2, 3].map(() => solid(g));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    if (Math.abs(sp.x - drawn) < 0.01) return;
    drawn = sp.x;
    const p = pose(sp.x);
    p.plates.map((pl, i) => ({ el: plates[i], z: dep(cen(pl)), pl })).sort((a, b) => a.z - b.z).forEach((o) => {
      o.el.setAttribute("d", poly(hull(o.pl.map(S)))); bucket.insertBefore(o.el, outline);
    });
    outline.setAttribute("d", poly(hull(p.outline.map(S))));
    edge.setAttribute("d", seg(S(p.edge[0]), S(p.edge[1])));
    const items = [{ el: bucket, z: dep(cen(p.outline)) }];
    p.tubes.forEach((t, i) => {
      tubes[i].sil.setAttribute("d", poly(hull(t.map(S))));
      tubes[i].cr.setAttribute("d", open(t.slice(12).map(S).concat([S(t[12])])));
      items.push({ el: tubes[i].g, z: dep(cen(t)) });
    });
    items.sort((a, b) => a.z - b.z).forEach((o) => g.appendChild(o.el));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over == null ? REST : over;
    outline.classList.toggle("hi", over != null);
    edge.classList.toggle("hi", over == null);
    edge.classList.toggle("lo", over != null);
    read.textContent = over == null ? "rest" : Math.round(over) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], 0);
      over = Math.abs(x) > 90 || Math.abs(y) > 95 ? null : clamp((y + 40) / 95, 0, 1) * AMAX;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "fresnoscraper",
  means: "A Fresno scraper: the steel bucket tips forward over its cutting edge to dump, further as the pointer moves ahead.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[226, 229], [167, 258], [118, 283], null],
  mount,
});
