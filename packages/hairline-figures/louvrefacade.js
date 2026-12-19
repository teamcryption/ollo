/**
 * Louvre facade: an office block on a glazed ground floor, its upper face clad
 * in two storeys of upright fins between projecting slabs. Every fin turns on
 * its own spring to look at the pointer, so the row opens under it and closes
 * away to both sides. At rest the fins lie in a slow wave, one of them bright.
 * The slider is how near the face the fins look: nearer turns them harder.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle per fin); the
 * hit is on the face's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, prism, poly, proj, open, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 11, GAP = 9.6, W = N * GAP, D = 34, G0 = 4, G1 = 24, ST = 31, SL = 3, FW = 4.5, FT = 0.8, OUT = 5.4;
const DEG = Math.PI / 180, FAV = 7;
const REST = (k, r) => (28 + 46 * Math.sin(k * 0.62 + r * 1.1)) * DEG;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let near = value;
  const C = Cam(45, 0.5, 1.95);
  const H = G1 + 2 * ST + SL;
  fit(C, [[-7, D + 24, 0], [W + 7, -5, 0], [W + 7, D + 24, 0], [0, 0, H + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const onY = (x0, z0, x1, z1, y = D) => poly(rrect(x0, z0, x1, z1, 0.7, 2).map((q) => P(q.u, y, q.v)));
  const onX = (y0, z0, y1, z1) => poly(rrect(y0, z0, y1, z1, 0.7, 2).map((q) => P(W, q.u, q.v)));
  box(-7, -5, W + 7, D + 24, 0, G0, 4, 1.6);

  // the ground floor: shop glass, a double door in the middle with its steps
  box(0, 0, W, D, G0, G1, 0.8, 0.5);
  const m = W / 2;
  mk("path", { class: "nf lo", d: onY(4, 8, 21, 20) + onY(23, 8, 40, 20) + onY(W - 40, 8, W - 23, 20) + onY(W - 21, 8, W - 4, 20) + onX(4, 8, 16, 20) + onX(18, 8, 30, 20) }, g);
  mk("path", { class: "nf", d: onY(m - 8, G0 + 3, m, 20) + onY(m, G0 + 3, m + 8, 20) }, g);
  box(m - 13, D, m + 13, D + 10, G0, G0 + 1.8, 1, 0.8);
  box(m - 10, D, m + 10, D + 5.5, G0 + 1.8, G0 + 3.6, 1, 0.8);

  const fins = [];
  for (let r = 0; r < 2; r++) {
    const z0 = G1 + r * ST + SL, z1 = G1 + (r + 1) * ST;
    box(-2, -2, W + 2, D + 12, z0 - SL, z0);
    box(0, 0, W, D, z0, z1, 0.8, 0.5);
    mk("path", { class: "nf lo", d: onX(4, z0 + 6, 16, z1 - 4) + onX(18, z0 + 6, 30, z1 - 4) }, g);
    for (let k = 0; k < N; k++) {
      const el = solid(g), rest = REST(k, r);
      fins.push({ k, r, x: (k + 0.5) * GAP, z0, z1, el, rest, sp: spring(rest), last: NaN });
    }
  }
  box(-2, -2, W + 2, D + 12, H - SL, H);
  box(W - 44, 7, W - 14, 23, H, H + 8, 2, 1.2);

  const [FR, FI] = rings(-FT, -FW, FT, FW, 0.8, 0.4);
  function draw(f) {
    const a = f.sp.x;
    if (Math.abs(a - f.last) < 1e-4) return;
    f.last = a;
    // at 0 a fin stands square out from the face; positive turns its outer edge toward +x
    const c = Math.cos(a), s = Math.sin(a), T = (ring) => ring.map((q) => ({ u: f.x + q.u * c + q.v * s, v: D + OUT - q.u * s + q.v * c, nu: q.nu * c + q.nv * s, nv: q.nv * c - q.nu * s }));
    put(f.el, prism(P, front, T(FR), T(FI), f.z0, f.z1 - 0.4));
  }
  const B = register(stage, (dt) => {
    let mv = false;
    for (const f of fins) { if (stepS(f.sp, dt)) mv = true; draw(f); }
    return mv;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let hot = null;
    for (const f of fins) {
      f.sp.t = over ? clamp(Math.atan2(over[0] - f.x, near), -76 * DEG, 76 * DEG) : f.rest;
      if (over && f.r === over[1] && (!hot || Math.abs(f.x - over[0]) < Math.abs(hot.x - over[0]))) hot = f;
    }
    for (const f of fins) f.el.sil.classList.toggle("hi", over ? f === hot : f.r === 1 && f.k === FAV);
    // the read-out is the bearing of the pointer from the middle fin
    read.textContent = over ? Math.round(Math.atan2(over[0] - W / 2, near) / DEG) + "°" : "rest";
    B.wake();
  }
  /** The point on the fins' middle plane: [x, storey], or null off the building. */
  function hit([sx, sy]) {
    const c = Math.SQRT1_2, zf = Math.sqrt(1 - C.k * C.k), y = D + OUT;
    const x = (sx - C.ox) / C.S / c + y, z = ((x + y) * c * C.k - (sy - C.oy) / C.S) / zf;
    if (x < -16 || x > W + 34 || z < -14 || z > H + 14) return null;
    return [clamp(x, 0, W), z > G1 + ST + SL / 2 ? 1 : 0];
  }
  bag.add(pointer(stage, { move: (p) => { over = hit(p); retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { near = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "louvrefacade",
  means: "An office front clad in upright fins: every fin turns to look at the pointer, so the face opens there and closes to both sides.",
  rules: [1, 3, 5, 8],
  range: [40, 20, 8],
  tour: [[130, 110], [200, 150], [250, 190], null],
  mount,
});
