/**
 * Caisson: a tall open-bottomed steel caisson standing in a riverbed slab,
 * its plates seamed in rings, an air lock and its cap on top and a supply
 * pipe at one corner, the river's level a dashed line around it. The pointer
 * reads as how far down to dig: the lower it is on the figure, the deeper the
 * caisson sinks into the bed, on a spring. At rest it is part way down, its
 * air lock bright. The slider is how deep it can go.
 *
 * The pattern: a continuous depth (spotlights' spring, on one number); the hit
 * reads the pointer's height against the rest frame's screen band, which
 * never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, rings, ringAt, rrect, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 74, REST = 14, W = 18, D = 14, AX = 2, AY = 0, AR = 7.5, AH = 14, SEAM = 12, WZ = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let dmax = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-46, -40, -10], [46, 40, -10], [46, -40, -10], [-46, 40, -10], [0, 0, H + AH + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const shift = (ring, dx, dy) => ring.map((q) => ({ ...q, u: q.u + dx, v: q.v + dy }));

  const [sr, si] = rings(-46, -40, 46, 40, 8, 1.8);
  put(solid(g), prism(P, front, sr, si, -10, 0));
  mk("path", { class: "nf dash", d: poly(ringAt(P, rrect(-40, -34, 40, 34, 6, 6), WZ)) }, g);
  const body = solid(g), seams = mk("path", { class: "nf lo" }, body.g);
  const pipe = solid(g), lock = solid(g), cap = solid(g), hatch = mk("path", { class: "nf lo" }, cap.g);
  const [br, bi] = rings(-W, -D, W, D, 4, 1.3), fr = run(br, front);
  const [pr, pi] = rings(-W + 2, -D + 2, -W + 6, -D + 6, 2, 0.6);

  const dep = spring(REST, { k: 100, c: 18 });
  let last = NaN;

  function draw() {
    const d = Math.round(dep.x * 20) / 20;
    if (d === last) return;
    last = d;
    const T = H - d;
    put(body, prism(P, front, br, bi, 0, T));
    let ds = "";
    for (let k = 1; k * SEAM - d < T - 2; k++) { const z = k * SEAM - d; if (z > 1.5) ds += open(ringAt(P, fr, z)); }
    seams.setAttribute("d", ds);
    put(pipe, prism(P, front, pr, pi, T, T + 9));
    put(lock, prism(P, front, shift(circ(AR, 40), AX, AY), shift(circ(AR - 1, 40), AX, AY), T, T + AH));
    put(cap, prism(P, front, shift(circ(AR - 2.5, 32), AX, AY), shift(circ(AR - 3.3, 32), AX, AY), T + AH, T + AH + 3));
    hatch.setAttribute("d", poly(ringAt(P, shift(circ(2, 16), AX, AY), T + AH + 3)));
  }

  const B = register(stage, (dt) => { const m = stepS(dep, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: how far down the rest frame the pointer is, across the caisson's band
  const top = P(0, 0, H)[1], bot = P(0, 0, 0)[1] + 20, L = P(-W, D, 0)[0] - 30, R = P(W, -D, 0)[0] + 30;
  function hit([sx, sy]) {
    if (sx < L || sx > R || sy < top - 40 || sy > bot + 30) return null;
    return clamp((sy - top) / (bot - top), 0, 1);
  }
  let over = null;
  function set(f) {
    over = f;
    dep.t = f == null ? REST : f * dmax;
    lock.sil.classList.toggle("hi", f == null);
    body.sil.classList.toggle("hi", f != null);
    read.textContent = f == null ? "rest" : Math.round(dep.t / 2) + " m";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { dmax = v; if (over != null) set(over); }, destroy: bag.dispose };
}

hairline({
  name: "caisson",
  means: "A steel caisson with an air lock on top: it sinks deeper into the riverbed as the pointer moves down it.",
  rules: [1, 3, 5, 8],
  range: [24, 36, 46],
  tour: [[200, 74], [200, 133], [200, 203], null],
  mount,
});
