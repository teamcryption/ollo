/**
 * Crash sled: a test sled on a long rail, carrying a seat with a crash dummy
 * strapped in facing an end barrier. The pointer is how far down the rail the
 * sled runs: it follows on a spring toward the barrier, and the dummy pitches
 * back as it sets off and forward as it stops. At rest the sled waits at the
 * start of the rail, the dummy's head bright. The slider is how hard the sled
 * is driven (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (spotlights' spring, on one axis); the hit is
 * on the rail's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SMIN = -36, SMAX = 33, REST = -32, ZR = 4, ZS = 8, HIP = 12, TH = 13, HR = 4.4, S = 2.9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-50, -10, 0], [64, 18, 0], [64, -18, 0], [-50, 10, 0], [-46, 0, 40], [52, 18, 26]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the rail and its two tracks
  put(solid(g), prism(P, front, ...rings(-50, -9, 50, 9, 4, 1.2), 0, ZR));
  mk("path", { class: "nf lo", d: seg(P(-48, -5, ZR), P(48, -5, ZR)) + seg(P(-48, 5, ZR), P(48, 5, ZR)) }, g);
  // the sled, far to near
  const plate = solid(g), back = solid(g), cushion = solid(g), torso = solid(g);
  const head = mk("path", { class: "hi" }, g);
  const legs = [0, 1, 2, 3].map(() => solid(g));
  const arm = mk("path", { class: "sil" }, g);
  put(solid(g), prism(P, front, ...rings(52, -18, 64, 18, 4, 1.4), 0, 26));

  const sx = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const tr = rrect(-3, -4, 3, 4, 1.8, 3), ti = rrect(-2.2, -3.2, 2.2, 3.2, 1.1, 3);
  let lastKey = "";

  function draw(s, lean) {
    const key = s.toFixed(2) + "," + lean.toFixed(3);
    if (key === lastKey) return;
    lastKey = key;
    const c = Math.cos(lean), n = Math.sin(lean);
    const W = (lx, y, lz) => P(s - 1 + lx * c + lz * n, y, HIP + lz * c - lx * n);
    put(plate, prism(P, front, ...rings(s - 12, -10, s + 16, 10, 3, 1), ZR, ZS));
    put(back, prism(P, front, ...rings(s - 9, -6, s - 5, 6, 1.6, 0.6), ZS, 22));
    put(cushion, prism(P, front, ...rings(s - 6, -6, s + 6, 6, 2, 0.8), ZS, HIP));
    torso.sil.setAttribute("d", poly(hull(tr.map((q) => W(q.u, q.v, 0)).concat(tr.map((q) => W(q.u, q.v, TH))))));
    torso.cr.setAttribute("d", open(run(ti, front).map((q) => W(q.u, q.v, TH))));
    const [hx, hy] = W(0, 0, TH + HR + 1), r = HR * S;
    head.setAttribute("d", poly(Array.from({ length: 28 }, (_, i) => [hx + r * Math.cos(i * Math.PI / 14), hy + r * Math.sin(i * Math.PI / 14)])));
    [-1, 1].forEach((side, k) => {
      const y0 = side < 0 ? -4 : 0.5, y1 = side < 0 ? -0.5 : 4;
      put(legs[k * 2], prism(P, front, ...rings(s + 9, y0, s + 12.5, y1, 1.2, 0.5), ZS, HIP + 1));
      put(legs[k * 2 + 1], prism(P, front, ...rings(s + 1, y0, s + 12, y1, 1.4, 0.5), HIP, HIP + 4));
    });
    const a = W(0, 5.4, TH - 2), b = W(7, 5.4, TH - 9), ar = 1.7 * S, ring = [];
    for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; ring.push([a[0] + ar * Math.cos(t), a[1] + ar * Math.sin(t)], [b[0] + ar * Math.cos(t), b[1] + ar * Math.sin(t)]); }
    arm.setAttribute("d", poly(hull(ring)));
  }

  const B = register(stage, (dt) => {
    const m = stepS(sx, dt), acc = sx.k * (sx.t - sx.x) - sx.c * sx.v;
    draw(sx.x, clamp(-acc * 0.00012, -0.3, 0.3));
    return m;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the rail's top plane, read along the rail only
  function aim([px, py]) {
    const [x, y] = unproj(C, px, py, ZR);
    if (Math.abs(y) > 40 || x < -66 || x > 74) return null;
    return clamp(x, SMIN, SMAX);
  }
  function set(t) {
    sx.t = t ?? REST;
    read.textContent = t == null ? "rest" : Math.round(((t - SMIN) / (SMAX - SMIN)) * 56 + 8) + " km/h";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(aim(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sx.k = 100 * v; sx.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "crashsled",
  means: "A crash test sled on a rail: it runs toward the barrier as far as the pointer, and the dummy pitches as it starts and stops.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[218, 212], [122, 166], [250, 228], null],
  mount,
});
