/**
 * Glasses case: a long rounded shell with a pair of folded glasses inside and
 * a lid above it. The pointer over the case lifts the lid up and back to show
 * the two lenses and the bridge; at rest the lid sits just ajar, bright. The
 * slider is how far the lid opens.
 */
const { Cam, fit, facing, prism, proj, rings, circ, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid, open } = HL;
const W = 72, D = 30, BZ = 9, LZ = 8, REST = 3;
function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-2, -2, 0], [W + 2, D + 2, 0], [W + 2, -2, 0], [-2, D + 2, 0], [-14, 0, 48], [W - 10, 0, 48]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [sr, si] = rings(0, 0, W, D, 13, 2);
  put(solid(g), prism(P, front, sr, si, 0, BZ));
  // the glasses, folded flat in the shell: two lenses and the bridge
  const lens = (x) => "M" + circ(10, 36).map((q) => P(x + q.u, D / 2 + q.v * 0.95, BZ - 1).join(" ")).join("L") + "Z";
  mk("path", { class: "nf sil", d: lens(W / 2 - 13) + lens(W / 2 + 13) }, g);
  mk("path", { class: "nf lo", d: open([P(W / 2 - 3, D / 2 - 2, BZ - 1), P(W / 2, D / 2 - 4, BZ - 1), P(W / 2 + 3, D / 2 - 2, BZ - 1)]) + open([P(8, D / 2 + 3, BZ - 1), P(W - 8, D / 2 + 3, BZ - 1)]) }, g);
  const lid = solid(g);
  lid.sil.classList.add("hi");
  const t = tween(REST);
  let last = NaN;
  function draw(z) {
    if (z === last) return; last = z;
    const dx = -z * 0.5, b = BZ + z;
    const [lr, li] = rings(dx, 0, W + dx, D, 13, 2);
    put(lid, prism(P, front, lr, li, b, b + LZ));
  }
  const B = register(stage, (_dt, now) => { draw(tval(t, now)); return !tdone(t, now); });
  bag.add(B.unregister);
  const mid = P(W / 2, D / 2, BZ);
  let on = null;
  function set(v) { if (v === on) return; on = v; tset(t, v ? 8 + lift * 0.26 : REST, performance.now(), 0); read.textContent = v ? "open" : "rest"; B.wake(); }
  set(false);
  bag.add(pointer(stage, { move: ([x, y]) => set(Math.hypot(x - mid[0], y - mid[1]) < 95), leave: () => set(false) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; if (on) { tset(t, 8 + v * 0.26, performance.now(), 0); B.wake(); } }, destroy: bag.dispose };
}
hairline({
  name: "glassescase",
  means: "A glasses case: the pointer over it lifts the lid up and back to show the folded glasses inside.",
  rules: [1, 3, 5, 6],
  range: [0, 70, 100],
  tour: [[200, 165], [215, 150], [185, 178], null],
  mount,
});
