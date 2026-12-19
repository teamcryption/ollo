/**
 * Step pyramid: five square tiers with a stair straight up the middle of one
 * side to a small temple. The pointer's height in the frame builds it: tiers
 * come up out of the flat one after another, foot first, and the stair folds up
 * with them. At rest the top tier is still half way, its edge bright. The
 * slider is how much one tier's rise overlaps the next.
 *
 * The pattern: stacked parts answering one continuous input in turn.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, A0 = 58, STEP = 10.5, H = 13, LOW = 1.4, SW = 9, REST = 0.88;
const half = (k) => A0 - k * STEP;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let over = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-A0 - 6, -A0 - 6, -4], [A0 + 18, A0 + 6, -4], [-A0 - 6, A0 + 6, -4], [A0 + 18, -A0 - 6, -4], [0, 0, N * H + 18]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const ring = (a, b) => rings(-a, -a, a, a, 1.2, b);
  const [br, bi] = rings(-A0 - 6, -A0 - 6, A0 + 18, A0 + 6, 4, 2);
  put(solid(g), prism(P, front, br, bi, -4, 0));

  const tiers = Array.from({ length: N }, (_, k) => {
    const s = solid(g), side = mk("path", {}, g), flight = mk("path", { class: "sil" }, g), treads = mk("path", { class: "nf lo" }, g), rail = mk("path", {}, g);
    return { k, a: half(k), s, side, flight, treads, rail, h: spring(1), z0: NaN, z1: NaN };
  });
  const cella = solid(g), roof = solid(g), door = mk("path", { class: "" }, g);
  let lastTop = NaN;

  function tier(t, z0, z1) {
    if (z0 === t.z0 && z1 === t.z1) return;
    t.z0 = z0; t.z1 = z1;
    const [r, i] = ring(t.a, 1.6), x1 = t.a, x0 = t.a + STEP;
    put(t.s, prism(P, front, r, i, z0, z1));
    // the flight up this tier: the slope, its treads, and a rail each side
    t.flight.setAttribute("d", poly([P(x0, -SW, z0), P(x0, SW, z0), P(x1, SW, z1), P(x1, -SW, z1)]));
    t.side.setAttribute("d", poly([P(x0, SW, z0), P(x1, SW, z1), P(x1, SW, z0)]));
    let d = "";
    for (let n = 1; n < 5; n++) { const f = n / 5, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f; d += seg(P(x, -SW + 2.4, z), P(x, SW - 2.4, z)); }
    t.treads.setAttribute("d", d);
    t.rail.setAttribute("d", seg(P(x0, -SW + 2.4, z0), P(x1, -SW + 2.4, z1)) + seg(P(x0, SW - 2.4, z0), P(x1, SW - 2.4, z1)));
  }
  function draw() {
    let z = 0;
    for (const t of tiers) { const z1 = z + LOW + (H - LOW) * t.h.x; tier(t, z, z1); z = z1; }
    if (z === lastTop) return;
    lastTop = z;
    const [c, ci] = ring(9, 1), [r, ri] = ring(11, 1.4);
    put(cella, prism(P, front, c, ci, z, z + 11)); put(roof, prism(P, front, r, ri, z + 11, z + 14.5));
    door.setAttribute("d", poly([P(9, -3, z), P(9, 3, z), P(9, 3, z + 8), P(9, -3, z + 8)]));
  }
  // how far tier k is up when the whole is f built
  const share = (f, k) => { const w = 1 + over * 3, at = f * (N - 1 + w); return clamp((at - k) / w, 0, 1); };
  const aim = (f) => tiers.forEach((t) => { t.h.t = share(f, t.k); });
  const B = register(stage, (dt) => { let m = false; for (const t of tiers) m = stepS(t.h, dt) || m; draw(); return m; });
  bag.add(B.unregister);

  let f = REST;
  function go(v, resting) {
    f = v; aim(f);
    // the tier now on its way up is the bright one
    let a = tiers.findIndex((t) => t.h.t < 0.999);
    if (a < 0) a = N - 1;
    tiers.forEach((t) => t.s.sil.classList.toggle("hi", t.k === a));
    read.textContent = resting ? "rest" : Math.round(tiers.reduce((s, t) => s + t.h.t, 0) * 6) + " m";
    B.wake();
  }
  go(REST, true);
  tiers.forEach((t) => { t.h.x = t.h.t; }); draw();
  bag.add(pointer(stage, { move: ([, sy]) => go(clamp((245 - sy) / 150, 0, 1)), leave: () => go(REST, true) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { over = v; aim(f); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "steppyramid",
  means: "A step pyramid with a central stair: raise the pointer and the tiers come up out of the flat, one after another.",
  rules: [2, 3, 5, 8],
  range: [0, 0.3, 0.8],
  tour: [[200, 240], [200, 170], [200, 90], null],
  mount,
});
