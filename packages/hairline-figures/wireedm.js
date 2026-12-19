/**
 * Wire EDM: a steel block on the machine table with a five-lobed profile
 * marked on its top, and the upper wire guide on its arm, the wire running
 * down from it into the cut. The pointer is how far round the profile the
 * cut should go: the guide travels along the contour on a spring, the cut
 * behind it turns solid and the rest stays dashed. At rest the wire is a
 * third of the way round, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous position along a path (terrain's spring, on one
 * parameter); the hit is on the block's top plane, which never moves.
 */
const {
  Cam, fit, facing, poly, open, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZT = 22, ZH = 46, REST = 2.2, TAU = Math.PI * 2;
const at = (t) => { const r = 15 + 3.2 * Math.cos(5 * t); return [r * Math.cos(t), r * Math.sin(t)]; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-46, -36, -6], [46, 36, -6], [46, -36, -6], [-46, 36, -6], [-20, -50, ZH + 12], [20, 20, ZH + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the table, the block, and the profile on the block's top
  const [t0, t1] = rings(-46, -36, 46, 36, 4, 1.4);
  put(solid(g), prism(P, front, t0, t1, -6, 0));
  const [k0, k1] = rings(-32, -28, 32, 28, 3, 1.2);
  put(solid(g), prism(P, front, k0, k1, 0, ZT));
  const prof = Array.from({ length: 121 }, (_, i) => at((i / 120) * TAU));
  mk("path", { class: "nf dash", d: open(prof.map(([x, y]) => P(x, y, ZT))) }, g);
  // a start hole where the cut began
  mk("path", { class: "nf lo", d: poly(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU; return P(18.2 + 1.4 * Math.cos(a), 1.4 * Math.sin(a), ZT); })) }, g);
  const cut = mk("path", { class: "nf sil" }, g), wire = mk("path", { class: "nf hi" }, g);
  const arm = solid(g), head = solid(g);
  const tt = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const t = Math.round(tt.x * 1000) / 1000;
    if (t === last) return;
    last = t;
    const n = Math.max(2, Math.ceil((t / TAU) * 120)), pts = [];
    for (let i = 0; i <= n; i++) pts.push(at((i / n) * t));
    cut.setAttribute("d", open(pts.map(([x, y]) => P(x, y, ZT))));
    const [x, y] = at(t);
    wire.setAttribute("d", seg(P(x, y, ZT), P(x, y, ZH)));
    const [a0, a1] = rings(x - 3, -50, x + 3, y, 1.5, 0.6);
    put(arm, prism(P, front, a0, a1, ZH + 4, ZH + 10));
    const [h0, h1] = rings(x - 5, y - 5, x + 5, y + 5, 3, 0.8);
    put(head, prism(P, front, h0, h1, ZH, ZH + 12));
  }
  function len(t) {
    let s = 0, p = at(0);
    for (let i = 1; i <= 60; i++) { const q = at((i / 60) * t); s += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; }
    return s;
  }

  const B = register(stage, (dt) => { const m = stepS(tt, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(over) {
    tt.t = over == null ? REST : over;
    read.textContent = over == null ? "rest" : `${Math.round(len(over))} mm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT);
      if (Math.abs(x) > 44 || Math.abs(y) > 40) return aim(null);
      let a = Math.atan2(y, x);
      if (a < 0) a += TAU;
      aim(Math.min(a, TAU - 0.05));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { tt.k = 100 * v; tt.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "wireedm",
  means: "A wire EDM: the wire guide travels round the profile on the block toward the pointer, the cut turning solid behind it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[232, 182], [202, 152], [142, 154], null],
  mount,
});
