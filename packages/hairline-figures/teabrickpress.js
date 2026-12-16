/**
 * Tea brick press: a base block with two posts and a crossbeam, a square
 * mould on the base holding a heap of loose tea, and a screw through the beam
 * driving a square platen, a T-handle on top. The pointer's height over the
 * press is where the platen should be: it screws down onto the tea, which
 * packs into a brick, or winds back up, the handle turning as it goes. At
 * rest the platen hangs just above the loose heap, bright. The slider is how
 * quickly the screw follows.
 *
 * The pattern: a continuous height (terrain's spring); the hit maps the
 * pointer's screen height onto a fixed vertical plane through the screw.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 30, BZ = 90, MZ = 18, LOOSE = 11, PRESS = 3, ZLO = MZ + PRESS, ZHI = 44, SL = 82, REST = 32;
const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-38, -16, 0], [38, 16, 0], [38, -16, 0], [-38, 16, 0], [18, -18, ZHI + SL + 8], [-18, 18, ZHI + SL + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(parent), prism(P, front, o, i, z0, z1)); return i; };

  // base, far post, the mould with its opening
  box(g, -38, -16, 38, 16, 4, 1.4, 0, 8);
  box(g, -PX - 4, -4, -PX + 4, 4, 2, 0.8, 8, BZ);
  const mi = box(g, -15, -15, 15, 15, 2.5, 1.6, 8, MZ);
  mk("path", { class: "nf lo", d: poly(ringAt(P, mi, MZ)) }, g);

  // the moving part: tea, platen, lower screw; then the near post and beam over them; then the screw's top and handle
  const tea = solid(g), platen = solid(g), screwLo = solid(g);
  platen.sil.classList.add("hi");
  box(g, PX - 4, -4, PX + 4, 4, 2, 0.8, 8, BZ);
  box(g, -38, -5, 38, 5, 2.5, 1, BZ, BZ + 10);
  const screwHi = solid(g), hub = solid(g), bar = mk("path", { class: "sil" }, g);
  const [to, ti] = rings(-12.5, -12.5, 12.5, 12.5, 2.5, 1.2), [po, pi] = rings(-13, -13, 13, 13, 2.5, 1.2);
  const sr = circ(2.4, 20), si = circ(1.6, 20);
  let last = NaN;
  function draw(z) {
    const zr = Math.round(z * 100) / 100;
    if (zr === last) return;
    last = zr;
    const t = clamp(zr - MZ, PRESS, LOOSE), top = zr + 4 + SL;
    put(tea, prism(P, front, to, ti, MZ, MZ + t));
    put(platen, prism(P, front, po, pi, zr, zr + 4));
    put(screwLo, prism(P, front, sr, si, zr + 4, BZ));
    put(screwHi, prism(P, front, sr, si, BZ + 10, top));
    put(hub, prism(P, front, circ(4.5, 24), circ(3.5, 24), top, top + 4));
    const a = zr * 0.3, c = Math.cos(a) * 20, s = Math.sin(a) * 20, ends = [];
    for (const [x, y] of [[-c, -s], [c, s]]) for (const h of [top + 1, top + 3]) ends.push(...ringAt(P, at(circ(1.6, 12), x, y), h));
    bar.setAttribute("d", poly(hull(ends)));
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  draw(sp.x);

  // the hit: the pointer's screen height, read on the fixed plane y = 0 through the screw
  const o0 = P(0, 0, 0), dz = o0[1] - P(0, 0, 1)[1];
  const xa = P(-PX, 0, 0)[0], xb = P(PX, 0, 0)[0];
  function set(z) {
    sp.t = z == null ? REST : clamp(z, ZLO, ZHI);
    read.textContent = z == null ? "rest" : Math.round(clamp(sp.t - MZ, PRESS, LOOSE) * 4) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const z = (o0[1] - sy) / dz;
      set(sx > xa && sx < xb && z > 0 && z < BZ + 30 ? z - 4 : null);
    },
    leave: () => set(null),
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "teabrickpress",
  means: "A tea brick press: the screw platen comes down to the pointer's height and packs the loose tea in the mould into a brick.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 240], [200, 201], [200, 130], null],
  mount,
});
