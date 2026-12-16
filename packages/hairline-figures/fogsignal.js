/**
 * Fog signal placer: a lineside machine on a long base plate, a hand lever
 * on a pedestal against its notched quadrant at one end, a link rod along the
 * plate, and at the other end a shaft that swings a flat arm carrying the
 * detonator pad out over the rail. The pointer's place across the machine is
 * how far the lever is pulled: the lever swings over and the arm sweeps out
 * along its dashed path, a quarter turn at most. At rest the arm is parked,
 * the pad bright.
 *
 * The pattern: a continuous throw (one spring); the hit is the machine's fixed
 * screen box, read by x, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, spring, stepS,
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

const LV = [-20, 0, 11], LL = 38, SH = [22, 0, 11], AL = 28, REST = 0.12;
const sector = (r, a0, a1, n = 14) => [[0, 0]].concat(Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [r * Math.cos(a), r * Math.sin(a)]; }));
const lever = (t) => { const f = ((130 - 80 * t) * Math.PI) / 180; return [Math.cos(f), 0, Math.sin(f)]; };
const sweep = (t) => (Math.PI / 2) * t;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  const ext = [[-30, -9, 0], [30, 9, 0], [30, -9, 0], [-30, 9, 0], [-45, 0, 42], [5, 0, 42], [SH[0] + AL + 5, 0, 12], [SH[0], AL + 5, 12], [SH[0] + 24, 24, 12]];
  fit(C, ext, 200, 170);
  const P = proj(C), front = facing(C), K = kit(P);
  const sx = ext.map((p) => P(...p)), bx0 = Math.min(...sx.map((q) => q[0])), bx1 = Math.max(...sx.map((q) => q[0]));
  const by0 = Math.min(...sx.map((q) => q[1])), by1 = Math.max(...sx.map((q) => q[1]));
  const g = mk("g", {}, svg);
  const arc = Array.from({ length: 25 }, (_, i) => { const b = (i / 24) * (Math.PI / 2); return P(SH[0] + AL * Math.cos(b), SH[1] + AL * Math.sin(b), 0); });
  mk("path", { class: "nf dash", d: open(arc) }, g);
  const [br, bi] = rings(-30, -9, 30, 9, 3, 1.2), [pr, pi] = rings(-26, -4, -14, 4, 2, 1);
  put(solid(g), prism(P, front, br, bi, 0, 3));
  put(solid(g), K.slab(sector(24, 45, 135), [LV[0], -4.5, LV[2]], [1, 0, 0], [0, 0, 1], [0, 1.2, 0], sector(22.5, 49, 131)));
  put(solid(g), prism(P, front, pr, pi, 3, 12));
  const arm = solid(g), grip = solid(g);
  put(solid(g), K.rod([-14, 0, 6], [18, 0, 6], 1));
  put(solid(g), prism(P, front, circ(4.5, 24), circ(3.6, 24), 3, SH[2]));
  const flat = solid(g), pad = solid(g);
  pad.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const d = lever(t), at = (s) => LV.map((x, i) => x + d[i] * s);
    put(arm, K.rod(LV, at(LL - 8), 1.3));
    put(grip, K.rod(at(LL - 9), at(LL), 2.4));
    const b = sweep(t), U = [Math.cos(b), Math.sin(b), 0], V = [-Math.sin(b), Math.cos(b), 0];
    put(flat, K.slab([[-2, -2.4], [AL - 4, -1.6], [AL - 4, 1.6], [-2, 2.4]], [SH[0], SH[1], SH[2]], U, V, [0, 0, 1.4]));
    put(pad, K.slab(disc(5, 28), [SH[0] + U[0] * AL, SH[1] + U[1] * AL, SH[2] - 0.6], [1, 0, 0], [0, 1, 0], [0, 0, 2.6], disc(3.8, 28)));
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
  name: "fogsignal",
  means: "A fog signal placer: pulling its lever as the pointer crosses swings the arm and its detonator pad out along a dashed path.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 150], [285, 230], [200, 200], null],
  mount,
});
