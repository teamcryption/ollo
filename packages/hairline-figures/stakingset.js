/**
 * Staking set: a round die plate on a plinth, a frame standing behind it with
 * an arm reaching over the plate, and a punch held in the arm's sleeve. The
 * pointer's height sets the punch: as the pointer drops, the punch lowers
 * through the sleeve onto the die plate. At rest it hangs part way, bright.
 * The slider is how quickly the punch follows.
 *
 * The pattern: a continuous value from the pointer's screen height, on a spring.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rings, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const PZ = 12, SLV0 = 58, SLV1 = 72, TOP = 96, LEN = 52, LO = PZ + 0.6, HI = 44, REST = 0.45;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-34, -34, 0], [34, 34, 0], [34, -34, 0], [-34, 34, 0], [0, 0, TOP + 4], [0, -28, TOP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-34, -34, 34, 34, 10, 2);
  put(solid(g), prism(P, front, br, bi, 0, 7));
  put(solid(g), prism(P, front, circ(24, 48), circ(22, 48), 7, PZ));
  // the die plate's holes, one ring of them
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2, d = flatDot(g, C, k ? 1.2 : 1.6, "dot off");
    place(d, P(14 * Math.cos(a), 14 * Math.sin(a), PZ));
  }
  const centre = flatDot(g, C, 1.4, "dot m");
  place(centre, P(0, 0, PZ));
  // the frame: a post at the back, an arm over the plate, a sleeve holding the punch
  put(solid(g), prism(P, front, disc(0, -28, 6.5), disc(0, -28, 5), 7, TOP));
  const arm = [];
  for (const z of [SLV1, SLV1 + 8]) for (const [x, y] of [[0, -28], [0, 0]]) arm.push(...disc(x, y, 6, 16).map((q) => P(q.u, q.v, z)));
  const armEl = mk("path", { class: "sil" }, g);
  const hullOf = (pts) => HL.poly(HL.hull(pts));
  armEl.setAttribute("d", hullOf(arm));
  const low = solid(g);
  put(solid(g), prism(P, front, circ(7, 32), circ(5.8, 32), SLV0, SLV1));
  const high = solid(g), head = solid(g);
  low.sil.classList.add("hi"); high.sil.classList.add("hi"); head.sil.classList.add("hi");

  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = Math.round(s.x * 400) / 400;
    if (t === last) return;
    last = t;
    const tip = lerpZ(t), top = tip + LEN;
    put(low, prism(P, front, circ(3.2, 24), circ(2.2, 24), tip, Math.max(tip + 0.5, SLV0)));
    put(high, prism(P, front, circ(3.2, 24), circ(2.2, 24), SLV1, Math.max(SLV1 + 0.5, top)));
    put(head, prism(P, front, circ(4.5, 24), circ(3.4, 24), Math.max(SLV1 + 0.5, top), Math.max(SLV1 + 1, top) + 5));
  }
  const lerpZ = (t) => HI + (LO - HI) * t;

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);
  const yTop = P(0, 0, TOP)[1], yLow = P(0, 0, PZ)[1] + 40;
  function set(t) {
    s.t = t;
    read.textContent = t == null ? "rest" : ((lerpZ(t) - LO) / 10).toFixed(1) + " mm";
    if (t == null) { s.t = REST; read.textContent = "rest"; }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => set(clamp((p[1] - yTop) / (yLow - yTop), 0, 1)),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return {
    set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "stakingset",
  means: "A staking set: as the pointer drops, the punch lowers through the frame's sleeve onto the die plate.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 60], [200, 180], [200, 280], null],
  mount,
});
