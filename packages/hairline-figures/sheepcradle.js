/**
 * Sheep turnover cradle: a V-shaped trough of three boards hung on a long
 * axle between two A-frame stands on floor rails. The pointer is the side the
 * shearer stands on: the cradle tips over on a spring toward it, further the
 * further out the pointer is. At rest it leans a little, bright. The slider is
 * how far it may tip.
 *
 * The pattern: a continuous lean (one spring on an angle); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, fit, hull, poly, proj, rrect, unproj, clamp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ad = (a, b) => a.map((x, i) => x + b[i]), sc = (a, s) => a.map((x) => x * s);
const ln = (a) => Math.hypot(...a), nz = (a) => sc(a, 1 / ln(a));
const cx3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dep = (p) => p[0] + p[1] + 0.8 * p[2];
function blk(P, o, U, V, W, r, b) {
  const lu = ln(U), lv = ln(V), u = nz(U), v = nz(V);
  const ring = (i) => rrect(i, i, lu - i, lv - i, Math.max(0.4, r - i)).map((q) => ad(ad(o, sc(u, q.u)), sc(v, q.v)));
  const A = ring(0), top = dep(W) > 0 ? W : [0, 0, 0];
  return { sil: poly(hull(A.concat(A.map((p) => ad(p, W))).map((p) => P(...p)))), crease: poly(ring(b).map((p) => P(...ad(p, top)))) };
}
function cyl(P, a, b, R, n = 24) {
  const d = ad(b, sc(a, -1)), w = nz(d), e1 = nz(cx3(w, Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), e2 = cx3(w, e1);
  const ring = (c, r) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return ad(c, ad(sc(e1, r * Math.cos(t)), sc(e2, r * Math.sin(t)))); });
  const end = dep(d) > 0 ? b : a;
  return { sil: poly(hull(ring(a, R).concat(ring(b, R)).map((p) => P(...p)))), crease: poly(ring(end, R * 0.72).map((p) => P(...p))) };
}

const PY = 22, PZ = 26, MAXT = 1.25, REST = -0.24;
// the three boards, in the cradle's own (y, z) about the axle: bottom, then the two sides
const BOARDS = [[-8, -11, 8, -11], [-8, -11, -15, 5], [8, -11, 15, 5]];
const rot = (t, y, z) => [y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)];
function board(P, t, [y0, z0, y1, z1]) {
  const S = rot(t, y0, z0), E = rot(t, y1, z1), V = [0, E[0] - S[0], E[1] - S[1]], n = nz(rot(t, -(z1 - z0), y1 - y0));
  return { o: [6, PY + S[0], PZ + S[1]], V, W: [0, n[0] * 1.6, n[1] * 1.6] };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 3.0);
  const ext = [[-4, 0, 0], [64, 44, 0], [-4, 44, 0], [64, 0, 0]];
  for (const t of [-MAXT, MAXT, 0]) for (const bd of BOARDS) { const S = rot(t, bd[0], bd[1]), E = rot(t, bd[2], bd[3]); ext.push([6, PY + S[0], PZ + S[1]], [54, PY + E[0], PZ + E[1]]); }
  fit(C, ext, 200, 166);
  const P = proj(C), g = mk("g", {}, svg);

  function stand(x) {
    put(solid(g), blk(P, [x - 2.5, 1, 0], [5, 0, 0], [0, 42, 0], [0, 0, 2.6], 2, 0.8));
    for (const y of [4, 40]) {
      const top = [x, PY, PZ], foot = [x, y, 2.6], d = nz(ad(top, sc(foot, -1))), n = [0, -d[2], d[1]];
      put(solid(g), blk(P, ad(foot, [-1.6, 0, 0]), [3.2, 0, 0], ad(top, sc(foot, -1)), sc(n, y < PY ? 2.4 : -2.4), 1, 0.5));
    }
  }
  stand(0);
  put(solid(g), cyl(P, [-3, PY, PZ], [63, PY, PZ], 1.6));
  const cg = mk("g", {}, g), parts = BOARDS.map(() => solid(cg));
  stand(60);

  const sp = spring(REST);
  let drawn = NaN;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const order = BOARDS.map((bd, i) => {
      const b = board(P, t, bd);
      put(parts[i], blk(P, b.o, [48, 0, 0], b.V, b.W, 2.5, 0.8));
      return [dep(ad(b.o, sc(b.V, 0.5))), i];
    }).sort((a, b) => a[0] - b[0]);
    for (const [, i] of order) cg.appendChild(parts[i].g);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let over = false;
    if (p) { const [x, y] = unproj(C, p[0], p[1], 0); over = x > -24 && x < 84 && y > -40 && y < 84; if (over) sp.t = -clamp((y - PY) / 26, -1, 1) * MAXT * reach; }
    if (!over) sp.t = REST;
    for (const s of parts) s.sil.classList.add("hi");
    read.textContent = over ? Math.round(Math.abs(sp.t) * 57.3) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "sheepcradle",
  means: "A sheep turnover cradle: the V-shaped trough tips over on its axle toward the pointer, further the further out it is.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.8, 1],
  tour: [[162, 152], [300, 200], [110, 120], null],
  mount,
});
