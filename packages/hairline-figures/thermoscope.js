/**
 * Thermoscope: Galileo's air thermoscope, a glass bulb on top of a long
 * marked stem whose open end stands in a basin of water. The pointer is the
 * temperature: the water column in the stem rises or falls toward the
 * pointer's height on a spring, and the read-out gives its height in cm.
 * At rest the column stands a little under half way, bright. The slider is
 * how quickly the water follows.
 *
 * The pattern: one continuous value (terrain's spring) read from the
 * pointer's height against the stem's rest pose, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RS = 4.5, S0 = 12, S1 = 102, LO = 16, HI = 98, REST = 50, BZ = 116, BR = 17;
const A = Math.PI / 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-34, -34, 0], [34, 34, 0], [34, -34, 0], [-34, 34, 0], [0, 0, BZ + BR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the basin: a low dish with a lip, and the water inside it
  put(solid(g), prism(P, front, circ(34, 56), circ(31, 56), 0, 14));
  put(solid(g), prism(P, front, circ(36, 56), circ(34, 56), 14, 16));
  mk("path", { d: poly(ringAt(P, circ(30, 56), 12)), class: "nf lo" }, g);
  // the stem, its marks, and the water column inside it
  put(solid(g), prism(P, front, circ(RS, 24), circ(RS - 1, 24), S0, S1));
  const marks = [];
  for (let i = 0; i <= 14; i++) {
    const z = LO + ((HI - LO) * i) / 14, w = i % 7 === 0 ? 1.1 : i % 7 === 3.5 ? 0.8 : 0.55;
    const a = P(RS * Math.cos(A - w), RS * Math.sin(A - w), z), b = P(RS * Math.cos(A + w), RS * Math.sin(A + w), z);
    marks.push(`M${a.join(",")}L${b.join(",")}`);
  }
  mk("path", { d: marks.join(""), class: "nf lo" }, g);
  const col = mk("path", { class: "nf hi" }, g);
  // the bulb, a sphere sealed on top of the stem
  const sph = [];
  for (let i = -6; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); sph.push(...ringAt(P, circ(BR * Math.cos(t), 32), BZ + BR * Math.sin(t))); }
  mk("path", { d: poly(hull(sph)), class: "sil" }, g);
  mk("path", { d: poly(ringAt(P, circ(BR - 1.5, 40), BZ)), class: "nf lo" }, g);

  const W = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const z = Math.round(W.x * 20) / 20;
    if (z === last) return;
    last = z;
    const r = RS - 1.2, top = ringAt(P, circ(r, 20), z), bot = ringAt(P, circ(r, 20), 13);
    col.setAttribute("d", poly(hull(top.concat(bot))) + poly(top));
  }
  const B = register(stage, (dt) => { const m = stepS(W, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: the pointer's height against the stem's axis at rest
  const tp = P(0, 0, S1), bt = P(0, 0, S0);
  function set(z) {
    W.t = z ?? REST;
    read.textContent = z == null ? "rest" : Math.round(((z - 13) / (HI - 13)) * 30) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (Math.abs(sx - tp[0]) > 70 || sy < tp[1] - 30 || sy > bt[1] + 20) return set(null);
      set(clamp(S0 + ((bt[1] - sy) / (bt[1] - tp[1])) * (S1 - S0), LO, HI));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return {
    set: (v) => { W.k = 100 * v; W.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "thermoscope",
  means: "An air thermoscope: the water column in its marked stem rises or falls to the pointer's height, read in cm.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 96], [200, 210], [200, 150], null],
  mount,
});
