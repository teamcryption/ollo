/**
 * Fraction collector: a round carousel of test tubes on a turntable, a
 * column at its centre and an arm carrying the drip head out over one tube.
 * The pointer's place round the carousel dials a fraction: the carousel steps
 * round on the 700ms ease until that tube stands under the head, and the
 * tubes it has passed hold their fractions. At rest the fourth tube is under
 * the head, bright. The slider is how full each fraction is.
 *
 * The pattern: a discrete choice on the tween; the hit is the pointer's angle
 * on the ground plane, which never moves, so the dial cannot feed back.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, seg, unproj, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 12, RT = 31, TR = 4.4, ZB = 8, ZT = 34, RB = 42, HEAD = Math.PI / 6, REST = 3, STEP = (Math.PI * 2) / N;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let fill = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [0, 0, 64]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, RB, 64), disc(0, 0, RB - 2, 64), 0, ZB));
  const layer = mk("g", {}, g);
  const tubes = Array.from({ length: N }, (_, k) => {
    const grp = mk("g", {}, layer), s = solid(grp), lvl = mk("path", { class: "nf" }, grp);
    return { k, grp, s, lvl, a: 0 };
  });
  const post = mk("g", {}, layer);
  put(solid(post), prism(P, front, disc(0, 0, 5, 28), disc(0, 0, 3.8, 28), ZB, 58));
  // the arm and the drip head, out over the tube at HEAD
  const hx = RT * Math.cos(HEAD), hy = RT * Math.sin(HEAD);
  mk("path", { d: seg(P(hx, hy, 38.5), P(hx, hy, 42)), class: "nf" }, g);
  put(solid(g), prism(P, front, disc(hx, hy, 3.6, 20), disc(hx, hy, 2.5, 20), 42, 57.5));
  const cap = (x, y) => [56, 59.5].flatMap((z) => disc(x, y, 2.6, 16).map((q) => P(q.u, q.v, z)));
  put(solid(g), { sil: poly(hull(cap(0, 0).concat(cap(hx, hy)))), crease: "" });
  put(solid(g), prism(P, front, disc(0, 0, 6, 28), disc(0, 0, 4.6, 28), 56, 61));
  const drop = flatDot(g, C, 1.1, "dot m");
  place(drop, P(hx, hy, 38));

  const rot = tween(-REST * STEP);
  let last = NaN, count = REST, lastFill = fill;
  function draw(r) {
    if (r === last && fill === lastFill) return;
    last = r; lastFill = fill;
    const order = [];
    for (const t of tubes) {
      const a = HEAD + t.k * STEP + r, x = RT * Math.cos(a), y = RT * Math.sin(a);
      put(t.s, prism(P, front, disc(x, y, TR), disc(x, y, TR - 1.1), ZB, ZT));
      // a fraction for each tube the head has passed
      const n = (count - t.k + N) % N, h = t.k < count ? ZB + 3 + (ZT - ZB - 8) * fill * (0.55 + 0.45 * Math.sin(t.k * 1.7) ** 2) : 0;
      t.lvl.setAttribute("d", h && n ? poly(disc(x, y, TR - 1.1).map((q) => P(q.u, q.v, h))) : "");
      order.push([x + y, t.grp]);
    }
    order.push([0, post]);
    order.sort((p, q) => p[0] - q[0]).forEach(([, el]) => layer.appendChild(el));
  }
  const B = register(stage, (_dt, now) => { draw(tval(rot, now)); return !tdone(rot, now); });
  bag.add(B.unregister);

  function choose(c, on) {
    const now = performance.now();
    count = c;
    // the shortest way round to the new tube
    let t = -c * STEP;
    while (t - rot.to > Math.PI) t -= Math.PI * 2;
    while (rot.to - t > Math.PI) t += Math.PI * 2;
    tset(rot, t, now, 0);
    tubes.forEach((tb) => tb.s.sil.classList.toggle("hi", tb.k === c));
    read.textContent = on ? String(c + 1).padStart(2, "0") : "rest";
    last = NaN;
    B.wake();
  }
  let over = false;
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.hypot(x, y) > RB + 30) { if (over) { over = false; choose(REST, false); } return; }
      over = true;
      const c = ((Math.round((Math.atan2(y, x) - HEAD) / STEP) % N) + N) % N;
      if (c !== count || read.textContent === "rest") choose(c, true);
    },
    leave: () => { over = false; choose(REST, false); },
  }));
  bag.add(() => svg.replaceChildren());
  choose(REST, false);
  return { set: (v) => { fill = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "fractioncollector",
  means: "A fraction collector: the tube carousel steps round under the drip head to the tube the pointer dials, one fraction at a time.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.6, 1],
  tour: [[126, 167], [280, 240], [300, 160], null],
  mount,
});
