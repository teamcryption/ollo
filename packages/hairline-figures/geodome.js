/**
 * Geodesic dome: half a sphere of forty triangles on a round deck, a tree
 * growing inside. Every triangle is a panel hinged along its highest edge.
 * The pointer picks a panel: it swings open, and the panels round it open
 * less the further they are, staggered from it, so the tree shows through. At
 * rest three panels are open, one of them bright. The slider is how far round
 * the pointer the opening spreads.
 *
 * The pattern: one of many over a surface (terrain's falloff on riffle's
 * clock); the hit is the nearest panel by its closed middle.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, ringAt, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 50, BASE = 5, DECK = 60, MAX = 58, SPIN = 0.5, VIEW = [0.612, 0.612, 0.5];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => a.map((v, i) => v - b[i]);
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mid = (a, b) => unit(a.map((v, i) => v + b[i]));

// an icosahedron standing on a point, each face cut in four: its upper half
function panels() {
  const z = 1 / Math.sqrt(5), q = 2 / Math.sqrt(5), up = [0, 0, 1], A = [], D = [];
  for (let i = 0; i < 5; i++) {
    const a = SPIN + (i * 2 * Math.PI) / 5, b = a + Math.PI / 5;
    A.push([q * Math.cos(a), q * Math.sin(a), z]);
    D.push([q * Math.cos(b), q * Math.sin(b), -z]);
  }
  const big = [];
  for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; big.push([up, A[i], A[j]], [A[i], D[i], A[j]], [D[i], D[j], A[j]]); }
  const out = [];
  for (const [a, b, c] of big) {
    const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    out.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
  }
  return out.filter((t) => t[0][2] + t[1][2] + t[2][2] > 0.01).map((t) => t.map((v) => [v[0] * R, v[1] * R, BASE + Math.max(0, v[2]) * R]));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-DECK, DECK, 0], [DECK, -DECK, 0], [DECK * 0.707, DECK * 0.707, 0], [0, 0, 78]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg), T = (t) => t.map((v) => P(...v));
  put(solid(g), prism(P, front, circ(DECK, 72), circ(DECK - 2, 72), 0, 2.5));
  put(solid(g), prism(P, front, circ(R + 2, 72), circ(R, 72), 2.5, BASE));

  // each panel: its middle, its way out, and the hinge along its highest edge
  const all = panels().map((t) => {
    const c = [0, 1, 2].map((i) => (t[0][i] + t[1][i] + t[2][i]) / 3);
    let n = unit(cross(sub(t[1], t[0]), sub(t[2], t[0])));
    if (dot(n, [c[0], c[1], c[2] - BASE]) < 0) n = n.map((v) => -v);
    let e = 0;
    for (let i = 1; i < 3; i++) if (t[i][2] + t[(i + 1) % 3][2] > t[e][2] + t[(e + 1) % 3][2] + 0.01) e = i;
    return { c, n, a: t[e], b: t[(e + 1) % 3], f: t[(e + 2) % 3], t };
  });
  mk("path", { class: "nf lo", d: all.filter((p) => dot(p.n, VIEW) <= 0).map((p) => poly(T(p.t))).join("") }, g);

  // the tree inside
  const trunk = (r) => circ(r, 16), cone = (r, z0, z1) => poly(hull(ringAt(P, circ(r, 32), z0).concat([P(0, 0, z1)])));
  put(solid(g), prism(P, front, trunk(2), null, BASE, 16));
  for (const [r, z0, z1] of [[17, 13, 33], [13.5, 22, 40], [9, 31, 48]]) mk("path", { class: "sil", d: cone(r, z0, z1) }, g);

  const near = all.filter((p) => dot(p.n, VIEW) > 0).sort((p, q) => dot(p.c, VIEW) - dot(q.c, VIEW));
  mk("path", { class: "nf", d: near.map((p) => poly(T(p.t))).join("") }, g);
  for (const p of near) { p.mid = P(...p.c); p.s = solid(g); p.last = NaN; }
  const nearest = (x, y) => near.reduce((b, p) => (Math.hypot(p.mid[0] - x, p.mid[1] - y) < Math.hypot(b.mid[0] - x, b.mid[1] - y) ? p : b));
  const fav = nearest(228, 150), gap = (p, q) => Math.hypot(...sub(p.c, q.c));
  const byFav = [...near].sort((p, q) => gap(p, fav) - gap(q, fav));
  near.forEach((p) => { p.rest = p === fav ? 54 : p === byFav[1] ? 22 : p === byFav[6] ? 14 : 0; p.w = tween(p.rest); });

  function draw(p, deg) {
    if (deg === p.last) return;
    p.last = deg;
    const a = (deg * Math.PI) / 180, ax = unit(sub(p.b, p.a)), v = sub(p.f, p.a), along = dot(v, ax);
    const down = v.map((q, i) => q - ax[i] * along), h = Math.hypot(...down), d = down.map((q) => q / h);
    const f = p.a.map((q, i) => q + ax[i] * along + h * (d[i] * Math.cos(a) + p.n[i] * Math.sin(a)));
    const t = [p.a, p.b, f], m = [0, 1, 2].map((i) => (t[0][i] + t[1][i] + t[2][i]) / 3);
    put(p.s, { sil: poly(T(t)), crease: poly(T(t.map((q) => q.map((w, i) => w + (m[i] - w) * 0.17)))) });
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of near) { draw(p, tval(p.w, now)); if (!tdone(p.w, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  let act;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a || act || fav;
    act = a;
    let n = 0;
    for (const p of near) {
      const to = !a ? p.rest : p === a ? MAX : MAX * clamp(1 - gap(p, a) / reach, 0, 1);
      if (to > 8) n++;
      tset(p.w, to > 8 || !a ? to : 0, now, gap(p, from) * 4);
      p.s.sil.classList.toggle("hi", p === (a || fav));
    }
    read.textContent = a ? n + (n > 1 ? " panels" : " panel") : "rest";
    B.wake();
  }
  setActive(null);
  const top = P(0, 0, BASE), RS = P(R * 0.7071, -R * 0.7071, BASE)[0] - top[0];
  bag.add(pointer(stage, {
    move: ([x, y]) => setActive(Math.hypot(x - top[0], (y - top[1]) * (y > top[1] ? 1.8 : 1)) < RS + 8 ? nearest(x, y) : null),
    leave: () => setActive(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; if (act) setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "geodome",
  means: "A geodesic dome of triangle panels: the one under the pointer swings open, and those round it open less with distance.",
  rules: [1, 2, 3, 5],
  range: [30, 44, 62],
  tour: [[192, 176], [200, 90], [241, 236], null],
  mount,
});
