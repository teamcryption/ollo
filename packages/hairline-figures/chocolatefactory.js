/**
 * Chocolate factory: an open melting tank with its stirrer and a closed
 * conche feed a pipe along a belt of moulds, and a pouring head rides under
 * the pipe. The head follows the pointer along the belt: every mould it has
 * reached holds a full bar, the ones ahead are empty. At rest it stands over
 * the second mould, bright. The slider is how high the bars are poured.
 *
 * The pattern: a continuous position on a spring, with a discrete row of
 * tweens behind it; the hit is the belt's resting plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, STEP = 25, X0 = 4, BY0 = 58, BY1 = 94, BZ = 14, MZ = BZ + 3, PIPE = 52, REST = X0 + 1.5 * STEP;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let full = value, over = null;
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[-6, 0, -5], [160, 0, -5], [160, 102, -5], [-6, 102, -5], [30, 24, 78], [150, 60, 60]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const stack = (p, x, y, rs, cls = "sil") => line(p, poly(hull(rs.flatMap(([r, z]) => ringAt(P, disc(x, y, r), z)))), cls);
  const arc = (x, y, r, z) => open(ringAt(P, run(disc(x, y, r), front), z));

  box(g, -6, 0, 160, 102, -5, 0, 4, 1.6);
  // the melting tank: a jacketed pan on feet, full, with a stirrer on a bridge
  for (const [x, y] of [[16, 30], [42, 16], [43, 41]]) box(g, x - 2, y - 2, x + 2, y + 2, 0, 12, 1, 0.5);
  stack(g, 32, 26, [[17, 9], [23, 15], [23, 46]]);
  line(g, arc(32, 26, 23, 19) + arc(32, 26, 23, 41));
  line(g, poly(ringAt(P, disc(32, 26, 23), 46)), "");
  line(g, poly(ringAt(P, disc(32, 26, 20), 46)));
  line(g, open(Array.from({ length: 60 }, (_, i) => { const a = i * 0.21, r = 2 + i * 0.26; return P(32 + r * Math.cos(a), 26 + r * Math.sin(a), 44); })), "nf");
  box(g, 30.4, 24.4, 33.6, 27.6, 44, 58, 1.4, 0.6);
  box(g, 8, 23, 56, 29, 56, 60, 1.4, 0.8);
  stack(g, 32, 26, [[6, 60], [6, 71], [3.5, 74]]);
  line(g, arc(32, 26, 6, 70));
  // the conche: a closed drum with a hatch
  stack(g, 92, 26, [[19, 0], [19, 34], [16, 40], [8, 44]]);
  line(g, arc(92, 26, 19, 4) + arc(92, 26, 19, 33));
  stack(g, 92, 26, [[6, 43], [6, 47]]);
  line(g, poly(ringAt(P, disc(92, 26, 4.6), 47)));
  // a pallet of finished cartons
  box(g, 124, 10, 152, 42, 0, 3, 1.2, 0.8);
  for (const [x, y, z] of [[125, 11, 3], [139, 11, 3], [125, 27, 3], [139, 27, 3], [125, 11, 14], [139, 11, 14], [125, 27, 14]]) box(g, x, y, x + 12.6, y + 14.6, z, z + 11, 1.2, 0.8);

  // the pipe the head rides under, on two posts and fed from the tank
  box(g, -2, 49, 2, 53, 0, PIPE, 1.2, 0.6);
  box(g, 152, 49, 156, 53, 0, PIPE, 1.2, 0.6);
  box(g, -3, 48, 157, 54, PIPE, PIPE + 6, 2.6, 1.2);
  // the belt
  for (const x of [4, 76, 146]) box(g, x, BY0 + 3, x + 5, BY1 - 3, 0, 8, 1.2, 0.8);
  box(g, 0, BY0, 156, BY1, 7, BZ, 3.4, 1.6);
  const moulds = Array.from({ length: N }, (_, k) => {
    const x = X0 + k * STEP, grp = mk("g", {}, g), cells = [];
    box(grp, x, BY0 + 3, x + 22, BY1 - 3, BZ, MZ, 2, 0.9);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
      const u = x + 2 + i * 9.4, v = BY0 + 5 + j * 8.8, [o, n] = rings(u, v, u + 8.6, v + 8.2, 1.2, 1.3);
      line(grp, poly(ringAt(P, o, MZ)));
      cells.push({ o, n, s: solid(grp) });
    }
    return { cells, h: tween(0), last: NaN };
  });
  // the pouring head: nozzles, manifold and hopper, drawn at x = 0 and moved along
  const head = mk("g", {}, g);
  line(head, [66, 76, 86].map((y) => seg(P(0, y, 29), P(0, y, MZ + 2))).join(""), "nf");
  for (const y of [66, 76, 86]) box(head, -1.6, y - 1.6, 1.6, y + 1.6, 29, 34, 1, 0.5);
  box(head, -7, 50, 7, 93, 34, 45, 3, 1.4).sil.classList.add("hi");
  const top = rings(-9, 62, 9, 88, 3, 1.5), low = rings(-5, 67, 5, 83, 2, 1)[0];
  line(head, poly(hull(ringAt(P, low, 45).concat(ringAt(P, top[0], 59)))), "sil hi");
  line(head, poly(ringAt(P, top[1], 59)));
  box(head, -4, 46, 4, 57, 45, PIPE + 8, 2, 1);

  const sx = spring(REST), o = P(0, 0, 0);
  let drawn = NaN;
  const B = register(stage, (dt, now) => {
    let m = stepS(sx, dt);
    if (sx.x !== drawn) { drawn = sx.x; const p = P(sx.x, 0, 0); head.setAttribute("transform", `translate(${(p[0] - o[0]).toFixed(2)} ${(p[1] - o[1]).toFixed(2)})`); }
    for (const q of moulds) {
      const h = tval(q.h, now);
      if (!tdone(q.h, now)) m = true;
      if (h === q.last) continue;
      q.last = h;
      for (const c of q.cells) put(c.s, h > 0.05 ? prism(P, front, c.o, c.n, MZ, MZ + h) : { sil: "", crease: "" });
    }
    return m;
  });
  bag.add(B.unregister);
  function aim() {
    const now = performance.now(), n = clamp(Math.floor(((over ?? REST) - X0) / STEP) + 1, 1, N);
    sx.t = X0 + (n - 0.5) * STEP - 1.5;
    moulds.forEach((q, k) => tset(q.h, k < n ? full : 0, now, Math.abs(k - n + 1) * 45));
    read.textContent = over === null ? "rest" : n + (n > 1 ? " bars" : " bar");
    B.wake();
  }
  aim();
  bag.add(pointer(stage, { move: (p) => { over = clamp(unproj(C, p[0], p[1], MZ)[0], X0, X0 + N * STEP - 1); aim(); }, leave: () => { over = null; aim(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { full = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "chocolatefactory",
  means: "A chocolate factory: the pouring head follows the pointer down the belt, and every mould it passes fills with a bar.",
  rules: [1, 2, 5, 8],
  range: [2, 4, 6],
  tour: [[94, 151], [178, 193], [243, 226], null],
  mount,
});
