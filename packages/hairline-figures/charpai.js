/**
 * Charpai: a woven bed, a frame of rails strung with a criss-cross of rope,
 * on four legs. The pointer over it tips the bed up on its near long side:
 * the further back the pointer, the further it tips, until it stands on its
 * side with its legs out behind. The read-out is the angle. At rest the bed
 * is tipped a little, its frame bright. The slider is how quickly it tips.
 *
 * The pattern: a continuous turn (spring), hit on the frame top's plane.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, proj, rings, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 110, Wd = 60, Z0 = 22, Z1 = 28, REST = 0.13;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, 0, 0], [L, 0, 0], [0, Wd + 30, 0], [L, Wd + 30, 0], [0, Wd, Wd + 2], [L, Wd, Wd + 2], [0, 20, 40], [L, 20, 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const legs = [[0, 0], [L - 6, 0], [0, Wd - 6], [L - 6, Wd - 6]].map(([x, y]) => ({ r: rings(x, y, x + 6, y + 6, 2, 0.8), s: solid(g) }));
  const fr = solid(g);
  fr.sil.classList.add("hi");
  const panel = mk("path", { class: "nf lo" }, g), weave = mk("path", { class: "nf lo" }, g);
  const [fo, fi] = rings(0, 0, L, Wd, 3, 1.5), pr = rrect(7, 7, L - 7, Wd - 7, 2, 4);
  const lines = [];
  for (let k = -50; k <= 100; k += 9) {
    const a0 = Math.max(7, 7 - k), a1 = Math.min(Wd - 7, L - 7 - k);
    if (a1 > a0) lines.push([[a0 + k, a0], [a1 + k, a1]]);
    const kk = k + 50, b0 = Math.max(7, kk - (L - 7)), b1 = Math.min(Wd - 7, kk - 7);
    if (b1 > b0) lines.push([[kk - b0, b0], [kk - b1, b1]]);
  }
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const v = Math.round(sp.x * 1000) / 1000;
    if (v === last) return;
    last = v;
    const t = v * Math.PI / 2, c = Math.cos(t), s = Math.sin(t);
    const T = (x, y, z) => { const dy = y - Wd; return P(x, Wd + dy * c + z * s, z * c - dy * s); };
    const at = (ring, z) => ring.map((q) => T(q.u, q.v, z));
    const sol = (el, [o, i], z0, z1) => put(el, { sil: poly(hull(at(o, z0).concat(at(o, z1)))), crease: open(at(run(i, front), z1)) });
    for (const l of legs) sol(l.s, l.r, 0, Z0);
    sol(fr, [fo, fi], Z0, Z1);
    panel.setAttribute("d", poly(at(pr, Z1)));
    weave.setAttribute("d", lines.map(([a, b]) => seg(T(a[0], a[1], Z1), T(b[0], b[1], Z1))).join(" "));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(v) {
    sp.t = v ?? REST;
    read.textContent = v == null ? "rest" : Math.round(v * 90) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], Z1);
      aim(x > -15 && x < L + 15 && y > -25 && y < Wd + 20 ? clamp((Wd + 10 - y) / (Wd + 10), 0.15, 1) : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "charpai",
  means: "A charpai, a rope-woven bed on four legs: the pointer tips it up onto its long side, further the further back it is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[188, 158], [243, 130], [256, 124], null],
  mount,
});
