/**
 * Plate dispenser: a heated round cabinet on a plinth, open at the top, with a
 * stack of plates riding a spring in its well, a pilot light and a heat dial on
 * its front. The pointer is a hand reaching for a plate: the nearer it comes,
 * the higher the spring lifts the stack, on a spring, and the more plates
 * stand above the rim. At rest one plate peeks over the rim, bright. The slider
 * is how far away the hand is felt.
 *
 * The pattern: a continuous falloff (terrain's spring, on one height); the hit
 * is the distance to the rim's centre on screen, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 27, RIM = 48, PR = 22.5, N = 10, TH = 3, PLINTH = 31, PZ = 5;
const L0 = RIM + 2 - N * TH, L1 = RIM + 5 * TH + 1 - N * TH;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let radius = value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-PLINTH, -PLINTH, 0], [PLINTH, PLINTH, 0], [PLINTH, -PLINTH, 0], [-PLINTH, PLINTH, 0], [0, 0, L1 + N * TH + 2]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the plinth, then the cabinet, its well's crease, then the plates, then the near wall over them
  put(solid(g), prism(P, front, circ(PLINTH, 64), circ(PLINTH - 1.5, 64), 0, PZ));
  const ring = circ(R, 64), inner = circ(R - 2, 64);
  const body = solid(g);
  put(body, prism(P, front, ring, inner, PZ, RIM));
  body.cr.setAttribute("d", poly(ringAt(P, inner, RIM)));
  const stackG = mk("g", {}, g);
  const nearArc = (rg, z) => ringAt(P, run(rg, front), z);
  const rimArc = nearArc(ring, RIM), baseArc = nearArc(ring, PZ);
  mk("path", { class: "fo", d: poly(rimArc.concat(baseArc.slice().reverse())) }, g);
  mk("path", { class: "nf sil", d: body.sil.getAttribute("d") }, g);
  mk("path", { class: "nf lo", d: open(nearArc(inner, RIM)) }, g);
  // the heat dial and the pilot light on the front, facing the reader
  const fx = R * Math.SQRT1_2, dial = circ(4, 24).map((s) => [fx + s.u * 0.5, fx - s.u * 0.5, 20 + s.v]);
  mk("path", { class: "nf lo", d: poly(dial.map((p) => P(...p))) + seg(P(fx, fx, 20), P(fx, fx, 23.5)) }, g);
  mk("circle", { class: "dot off", r: 1.6, cx: P(fx, fx, 31)[0], cy: P(fx, fx, 31)[1] }, g);

  // the plates, bottom to top: a thin disc each, with its well drawn on top
  const plates = [];
  for (let i = 0; i < N; i++) {
    const s = solid(stackG), well = mk("path", { class: "nf lo" }, s.g);
    plates.push({ s, well });
  }
  plates[N - 1].s.sil.classList.add("hi");
  const lift = spring(L0);
  let last = NaN;
  function draw() {
    const L = lift.x;
    if (L === last) return;
    last = L;
    plates.forEach((p, i) => {
      const z = L + i * TH;
      put(p.s, prism(P, front, circ(PR, 48), circ(PR - 1.5, 48), z, z + TH - 0.6));
      p.well.setAttribute("d", i === N - 1 ? poly(ringAt(P, circ(14, 40), z + TH - 0.6)) : "");
    });
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: how near the pointer is to the rim's centre on screen, at rest
  const [cx, cy] = P(0, 0, RIM);
  function hit([sx, sy]) {
    const d = Math.hypot(sx - cx, (sy - cy) * 1.4);
    return d > radius ? -1 : clamp(1 - d / radius, 0, 1);
  }
  let act = -2;
  function setNear(t) {
    if (t === act) return;
    act = t;
    lift.t = t < 0 ? L0 : L0 + (L1 - L0) * clamp(t * 1.6, 0, 1);
    const up = Math.max(1, Math.round((lift.t + N * TH - RIM) / TH));
    read.textContent = t < 0 ? "rest" : String(up).padStart(2, "0");
    B.wake();
  }
  setNear(-1);
  bag.add(pointer(stage, { move: (p) => setNear(hit(p)), leave: () => setNear(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { radius = v; }, destroy: bag.dispose };
}

hairline({
  name: "platedispenser",
  means: "A heated plate dispenser: the spring lifts the stack of plates higher above the rim as the pointer comes nearer.",
  rules: [1, 3, 6, 8],
  range: [80, 130, 180],
  tour: [[262, 160], [200, 91], [150, 130], null],
  mount,
});
