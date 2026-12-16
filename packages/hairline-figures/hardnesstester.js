/**
 * Hardness tester: a bench machine, a base and a column carrying a head that
 * overhangs an anvil on its elevating screw, a sample on the anvil, the
 * indenter on its spindle under the head and a dial gauge on the head's
 * front. The pointer is the load: lower on the figure, the indenter lowers
 * onto the sample on a spring and the dial's needle turns; the read-out
 * gives the hardness. At rest the indenter hangs just above, bright.
 * The slider is how quickly it follows.
 *
 * The pattern: a continuous input on a spring (spotlights); the hit is a
 * fixed screen band over the figure's rest pose, read along y.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AY = 4, SZ = 25, GAP = 14, HZ = 58, REST = 0.25;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-18, -22, 0], [18, 22, 0], [18, -22, 0], [-18, 22, 0], [-13, -22, 76], [13, 12, 76]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (r, z0, z1, parent = g) => { const s = solid(parent); put(s, prism(P, front, disc(0, AY, r), disc(0, AY, r - 0.8), z0, z1)); return s; };

  box(-18, -22, 18, 22, 5, 2, 0, 8);
  box(-13, -22, 13, -8, 5, 1.6, 8, HZ);
  cyl(4, 8, 18);
  cyl(10, 18, 22);
  cyl(6, 22, SZ);
  // the indenter: spindle, holder and cone, redrawn as it lowers
  const ig = mk("g", {}, g), spindle = solid(ig), holder = solid(ig), tip = mk("path", { class: "sil hi" }, ig);
  box(-13, -22, 13, 12, 6, 1.8, HZ, 76);
  const dial = (r, z) => Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return P(r * Math.cos(a), 12, z + r * Math.sin(a)); });
  mk("path", { class: "nf lo", d: poly(dial(6.5, 67)) }, g);
  const needle = mk("path", { class: "nf" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = Math.round(sp.x * 2000) / 2000;
    if (t === last) return;
    last = t;
    const z = SZ + 0.3 + GAP * (1 - t);
    put(spindle, prism(P, front, disc(0, AY, 2.2), disc(0, AY, 1.5), z + 12, HZ));
    put(holder, prism(P, front, disc(0, AY, 4.5), disc(0, AY, 3.7), z + 5, z + 12));
    tip.setAttribute("d", poly(hull(ringAt(P, disc(0, AY, 3.2), z + 5).concat(ringAt(P, disc(0, AY, 0.6, 12), z)))));
    const a = Math.PI * (0.75 - 1.5 * t);
    needle.setAttribute("d", seg(P(0, 12, 67), P(5 * Math.cos(a), 12, 67 + 5 * Math.sin(a))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: a fixed screen band over the rest pose; height along it is the load
  const L = P(-18, 22, 0)[0], Rr = P(18, -22, 0)[0], top = P(-13, -22, 76)[1] - 8, bot = P(18, 22, 0)[1] + 8;
  const yA = P(0, AY, HZ)[1], yB = P(0, AY, SZ)[1];
  function set(over) {
    sp.t = over ?? REST;
    read.textContent = over == null ? "rest" : `${Math.round(20 + over * 45)} HRC`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(sx < L - 10 || sx > Rr + 10 || sy < top || sy > bot ? null : clamp((sy - yA) / (yB - yA), 0, 1)),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "hardnesstester",
  means: "A bench hardness tester: lower on it, the indenter presses down onto the sample and the dial turns; the read-out gives the hardness.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[192, 120], [192, 183], [200, 240], null],
  mount,
});
