/**
 * Batik wax pot: a small brazier with a pot of wax on it, and a canting, a
 * copper cup with a spout on a long wooden stem, resting on the pot's rim.
 * The pointer's height over the pot sets how far the canting is lifted out:
 * it rises and swings clear, and the wax at its spout cools. At rest it sits
 * just lifted over the wax, bright. The slider is the spring's stiffness.
 *
 * The pattern: one continuous value read from a fixed screen band.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const RIM = 41, LIFT = 32, REST = 0.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-27, -27, 0], [27, 27, 0], [27, -27, 0], [-27, 27, 0], [-26, 12, RIM + LIFT + 30], [34, -14, RIM + LIFT + 8], [40, -6, RIM]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, 26, 56), disc(0, 0, 24.6, 56), 0, 3));
  put(solid(g), prism(P, front, disc(0, 0, 22, 56), disc(0, 0, 20.8, 56), 3, 16));
  put(solid(g), prism(P, front, disc(0, 0, 19, 56), null, 16, RIM - 3));
  put(solid(g), prism(P, front, disc(0, 0, 21, 56), disc(0, 0, 19, 56), RIM - 3, RIM));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(0, 0, 16.5, 56), RIM - 4)) }, g);
  const tool = mk("g", {}, g), stem = solid(tool), cup = solid(tool), spout = solid(tool);
  const caps = (a, b, r) => {
    const q = [];
    for (const e of [a, b]) for (const [f, dz] of [[0.6, -0.8], [1, 0], [0.6, 0.8]]) q.push(...ringAt(P, disc(e[0], e[1], r * f, 14), e[2] + dz * r));
    return poly(hull(q));
  };

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw(t) {
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const x = lerp(2, 26, t), y = lerp(2, -14, t), z = RIM + 0.6 + LIFT * t, tip = lerp(26, 20, t);
    stem.sil.setAttribute("d", caps([x - 2, y - 1, z + 6], [x - 24, y + 8, z + tip], 1.6));
    put(cup, prism(P, front, disc(x, y, 5, 28), disc(x, y, 4, 28), z, z + 6));
    spout.sil.setAttribute("d", caps([x + 4, y + 3, z + 1.5], [x + 10, y + 7, z - 3], 0.9));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  cup.sil.classList.add("hi");

  const y0 = P(0, 0, RIM)[1], y1 = P(0, 0, RIM + LIFT + 10)[1], cx = P(0, 0, 0)[0], yb = P(0, 0, 0)[1];
  function set(t) {
    sp.t = t === null ? REST : t;
    read.textContent = t === null ? "rest" : Math.round(lerp(72, 54, t)) + "°C";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(Math.abs(sx - cx) < 80 && sy > y1 - 30 && sy < yb + 30 ? clamp((y0 - sy) / (y0 - y1), 0, 1) : null),
    leave: () => set(null),
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "batikpot",
  means: "A batik wax pot on a brazier: the pointer's height lifts the canting out of the hot wax, and its wax cools.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 171], [200, 127], [200, 80], null],
  mount,
});
