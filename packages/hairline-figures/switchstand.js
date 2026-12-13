/**
 * Switch stand: a trackside switch stand, a housing on a base plate with a
 * mast through it, a round target disc on the mast and a lamp on top. A hand
 * lever on the housing's front throws over in an arc. The pointer's place
 * across the stand is how far the lever is thrown: the lever swings over and
 * the target turns with it, up to a quarter turn. At rest the lever is a
 * little thrown and the target shows most of its face, bright.
 *
 * The pattern: a continuous throw (one spring); the hit is the stand's fixed
 * screen box, read by x, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const sub = (a, b) => a.map((x, i) => x - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const disc = (r, n = 24) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI)]);
function kit(P) {
  const o = P(0, 0, 0), e = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => P(...v));
  let W = cross(e.map((q) => q[0] - o[0]), e.map((q) => q[1] - o[1])); if (W[2] < 0) W = W.map((x) => -x);
  const slab = (pts, o3, U, V, N, inner) => {
    const at = (q, k) => P(...o3.map((x, i) => x + U[i] * q[0] + V[i] * q[1] + N[i] * k));
    const k = N[0] * W[0] + N[1] * W[1] + N[2] * W[2] > 0 ? 1 : 0;
    return { sil: poly(hull(pts.map((q) => at(q, 0)).concat(pts.map((q) => at(q, 1))))), crease: inner ? poly(inner.map((q) => at(q, k))) : "" };
  };
  const rod = (a, b, r) => {
    const d = sub(b, a), n = unit(d), U = unit(Math.abs(n[2]) > 0.9 ? cross(n, [1, 0, 0]) : cross(n, [0, 0, 1]));
    return slab(disc(r, 16), a, U, cross(n, U), d);
  };
  return { slab, rod };
}

const PV = [0, 10, 14], L = 34, TZ = 60, TR = 15, REST = 0.22;
const lever = (t) => { const f = ((10 + 160 * t) * Math.PI) / 180; return [Math.cos(f), 0, Math.sin(f)]; };
const turn = (t) => ((-35 + 90 * t) * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  const ext = [[-20, -15, 0], [20, 15, 0], [20, -15, 0], [-20, 15, 0], [0, 0, 89], [TR, 0, TZ + TR], [-TR, 0, TZ - TR], [0, TR, TZ + TR], [0, -TR, TZ - TR],
    [PV[0] + L, PV[1], PV[2] + 6], [PV[0] - L, PV[1], PV[2] + 6], [0, PV[1], PV[2] + L + 2]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C), K = kit(P);
  const sx = ext.map((p) => P(...p)), bx0 = Math.min(...sx.map((q) => q[0])), bx1 = Math.max(...sx.map((q) => q[0]));
  const by0 = Math.min(...sx.map((q) => q[1])), by1 = Math.max(...sx.map((q) => q[1]));
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-20, -15, 20, 15, 3, 1.2), [hr, hi] = rings(-11, -9, 11, 9, 3, 1);
  put(solid(g), prism(P, front, pr, pi, 0, 3));
  put(solid(g), prism(P, front, hr, hi, 3, 16));
  put(solid(g), prism(P, front, circ(2.4, 16), null, 16, 78));
  const target = solid(g);
  const [lr, li] = rings(-4, -4, 4, 4, 1.6, 0.8);
  put(solid(g), prism(P, front, lr, li, 78, 86));
  put(solid(g), prism(P, front, circ(2.4, 16), null, 86, 89));
  put(solid(g), K.slab(disc(3.2), [PV[0], 9, PV[2]], [1, 0, 0], [0, 0, 1], [0, 1, 0]));
  const arm = solid(g), grip = solid(g);
  target.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const a = turn(t), H = [Math.cos(a), Math.sin(a), 0], N = unit(cross(H, [0, 0, 1])).map((x) => x * 1.6);
    put(target, K.slab(disc(TR, 40), [-N[0] / 2, -N[1] / 2, TZ], H, [0, 0, 1], N, disc(TR - 1.6, 40)));
    const d = lever(t), at = (s) => PV.map((x, i) => x + d[i] * s);
    put(arm, K.rod(PV, at(L - 7), 1.3));
    put(grip, K.rod(at(L - 8), at(L + 1), 2.3));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t ?? REST;
    read.textContent = t == null ? "rest" : `${Math.round(90 * t)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const inside = p[0] > bx0 - 20 && p[0] < bx1 + 20 && p[1] > by0 - 20 && p[1] < by1 + 20;
      aim(inside ? clamp((p[0] - bx0) / (bx1 - bx0), 0, 1) : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "switchstand",
  means: "A trackside switch stand: the lever throws over as the pointer crosses it, and the target disc on the mast turns with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 190], [255, 215], [195, 180], null],
  mount,
});
