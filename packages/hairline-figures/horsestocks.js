/**
 * Horse stocks: a narrow stall of four posts on a floor plate, a fixed rail
 * along the far side, a rear bar and a breast bar, and a side rail on the near
 * side hung from the rear post. The pointer is where the handler stands: the
 * side rail swings open on its hinge toward it, as far as the stop allows. At
 * rest the rail stands a little ajar, bright. The slider is how far it opens.
 *
 * The pattern: a continuous aim (one spring on the hinge angle); the hit is on
 * the floor's plane, which never moves.
 */
const {
  Cam, fit, hull, poly, proj, rrect, unproj, clamp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ad = (a, b) => a.map((x, i) => x + b[i]), sc = (a, s) => a.map((x) => x * s);
const ln = (a) => Math.hypot(...a), nz = (a) => sc(a, 1 / ln(a));
const dep = (p) => p[0] + p[1] + 0.8 * p[2];
function blk(P, o, U, V, W, r, b) {
  const lu = ln(U), lv = ln(V), u = nz(U), v = nz(V);
  const ring = (i) => rrect(i, i, lu - i, lv - i, Math.max(0.4, r - i)).map((q) => ad(ad(o, sc(u, q.u)), sc(v, q.v)));
  const A = ring(0), top = dep(W) > 0 ? W : [0, 0, 0];
  return { sil: poly(hull(A.concat(A.map((p) => ad(p, W))).map((p) => P(...p)))), crease: poly(ring(b).map((p) => P(...ad(p, top)))) };
}

const LX = 70, WY = 30, HY = 34, MAXA = 1.5, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.45);
  const ext = [[-5, -5, 0], [LX + 5, -5, 0], [-5, WY + 5, 0], [LX + 5, WY + 5, 0], [0, 0, 42], [LX, WY, 42]];
  for (let k = 0; k <= 6; k++) { const a = (k / 6) * MAXA; ext.push([LX * Math.cos(a), HY + LX * Math.sin(a), 38], [LX * Math.cos(a), HY + LX * Math.sin(a), 0]); }
  fit(C, ext, 200, 166);
  const P = proj(C), g = mk("g", {}, svg);

  const post = (x, y) => put(solid(g), blk(P, [x - 2.2, y - 2.2, 2], [4.4, 0, 0], [0, 4.4, 0], [0, 0, 40], 1.6, 0.6));
  put(solid(g), blk(P, [-5, -5, 0], [LX + 10, 0, 0], [0, WY + 10, 0], [0, 0, 2], 5, 1.6));
  post(0, 0);
  post(LX, 0);
  for (const z of [20, 34]) put(solid(g), blk(P, [2, -1.3, z], [LX - 4, 0, 0], [0, 2.6, 0], [0, 0, 3], 1.2, 0.5));
  for (const z of [24, 34]) put(solid(g), blk(P, [-1.3, 2, z], [2.6, 0, 0], [0, WY - 4, 0], [0, 0, 3], 1.2, 0.5));
  put(solid(g), blk(P, [LX - 1.3, 2, 26], [2.6, 0, 0], [0, WY - 4, 0], [0, 0, 3.4], 1.2, 0.5));
  post(0, WY);
  post(LX, WY);
  const gate = mk("g", {}, g), parts = [solid(gate), solid(gate), solid(gate), solid(gate)];

  const sp = spring(REST);
  let drawn = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const d = [Math.cos(a), Math.sin(a), 0], n = [-Math.sin(a), Math.cos(a), 0], h = ad([0, HY, 0], sc(n, -1.3));
    put(parts[0], blk(P, ad(h, [0, 0, 19]), sc(d, LX - 2), sc(n, 2.6), [0, 0, 3], 1.2, 0.5));
    put(parts[1], blk(P, ad(ad(h, sc(d, LX * 0.5)), [0, 0, 20]), sc(d, 3), sc(n, 2.6), [0, 0, 16], 1.2, 0.5));
    put(parts[2], blk(P, ad(ad(h, sc(d, LX - 6)), [0, 0, 14]), sc(d, 4), sc(n, 2.6), [0, 0, 24], 1.4, 0.6));
    put(parts[3], blk(P, ad(h, [0, 0, 34]), sc(d, LX - 2), sc(n, 2.6), [0, 0, 3], 1.2, 0.5));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > -30 && x < LX + 40 && y > -30 && y < HY + LX + 20;
      if (over) sp.t = clamp(Math.atan2(y - HY, x), 0, MAXA * reach);
    }
    if (!over) sp.t = REST;
    for (const s of parts) s.sil.classList.add("hi");
    read.textContent = over ? Math.round(sp.t * 57.3) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "horsestocks",
  means: "Horse stocks: the near side rail swings open on its hinge toward the pointer, as far as its stop allows.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.8, 1],
  tour: [[287, 247], [216, 257], [90, 240], null],
  mount,
});
