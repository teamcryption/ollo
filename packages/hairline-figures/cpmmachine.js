/**
 * Knee CPM: a continuous-motion machine on its base rail, a thigh cradle on
 * the hip pivot, a shin cradle hinged to it at the knee, and a foot plate on
 * a carriage that runs along the rail. The pointer's height over the knee is
 * how far it should bend: the cradles fold up at the knee on a spring, the
 * carriage sliding in, and the read-out gives the flexion. At rest the knee
 * is a little bent, the foot plate bright. The slider is how quickly it
 * follows.
 *
 * The pattern: a continuous tilt read from the pointer's y (fanlight).
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 52, ZH = 18, A0 = 12, A1 = 55, REST = 30, rad = Math.PI / 180;
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-12, -14, 0], [2 * L + 18, 14, 0], [L * Math.cos(A1 * rad), 0, ZH + L * Math.sin(A1 * rad) + 4], [2 * L + 14, 0, ZH + 24], [-12, 14, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const SG = Math.sign(area(rrect(0, 0, 10, 10, 2, 4).map((q) => P(q.u, q.v, 0))));
  function slab(s, map, ring, inner, w0, w1) {
    const A = ring.map((q) => P(...map(q.u, q.v, w0))), B = ring.map((q) => P(...map(q.u, q.v, w1)));
    const wf = area(B) * SG > 0 ? w1 : w0;
    put(s, { sil: poly(hull(A.concat(B))), crease: poly(inner.map((q) => P(...map(q.u, q.v, wf)))) });
  }
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-12, -12, 2 * L + 16, 12, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 8));
  const [hr, hi] = rings(-8, -8, 4, 8, 2.5, 1);
  put(solid(g), prism(P, front, hr, hi, 8, ZH - 1));
  const cart = solid(g), thigh = solid(g), shin = solid(g), foot = solid(g), knee = solid(g);
  const [cr, ci] = rings(-7, -9, 7, 9, 2.5, 1);
  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = Math.round(a.x * 20) / 20;
    if (t === last) return;
    last = t;
    const c = Math.cos(t * rad), s = Math.sin(t * rad), kx = L * c, kz = ZH + L * s, fx = 2 * L * c;
    const sh = (ring) => ring.map((q) => ({ ...q, u: q.u + fx }));
    put(cart, prism(P, front, sh(cr), sh(ci), 8, ZH - 1));
    slab(thigh, (u, v, w) => [u * c - w * s, v, ZH + u * s + w * c], rrect(-3, -9, L, 9, 4, 5), rrect(1, -6, L - 4, 6, 2, 4), 0, 2.5);
    slab(shin, (u, v, w) => [kx + u * c + w * s, v, kz - u * s + w * c], rrect(-2, -9, L + 3, 9, 4, 5), rrect(3, -6, L - 1, 6, 2, 4), 0, 2.5);
    slab(foot, (u, v, w) => [fx + 3 + w, u, ZH + v], rrect(-10, 0, 10, 24, 3, 4), rrect(-7, 3, 7, 21, 2, 4), 0, 2.5);
    slab(knee, (u, v, w) => [kx + u, 9 + w, kz + 1 + v], circ(4, 20), circ(2.5, 20), 0, 2);
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  const T = P(L * 0.6, 0, ZH + L * Math.sin(A1 * rad)), K = P(L, 0, ZH + L * Math.sin(A0 * rad)), XL = P(-14, 14, 0)[0], XR = P(2 * L + 18, -14, 0)[0];
  let tgt = null;
  function retarget() {
    a.t = tgt ?? REST;
    foot.sil.classList.toggle("hi", tgt === null);
    knee.sil.classList.toggle("hi", tgt !== null);
    read.textContent = tgt === null ? "rest" : Math.round(2 * tgt) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      tgt = sx < XL - 10 || sx > XR + 10 || sy < T[1] - 50 || sy > K[1] + 60 ? null : A0 + clamp((K[1] - sy) / (K[1] - T[1]), 0, 1) * (A1 - A0);
      retarget();
    },
    leave: () => { tgt = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "cpmmachine",
  means: "A knee CPM machine: the leg cradles bend up at the knee toward the pointer's height, the foot carriage sliding in, read out in degrees.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[206, 103], [110, 154], [206, 69], null],
  mount,
});
