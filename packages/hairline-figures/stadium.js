/**
 * Stadium: an oval bowl flaring up to a roof ring, with raked stands round a
 * marked pitch. Two roof halves, each of three nested leaves, run along the
 * long axis: their leading edges stand where the pointer is, so a pointer near
 * the halfway line closes the roof. At rest it stands mostly open and the
 * pitch is bright. The slider is how quickly the halves follow.
 *
 * The pattern: a continuous gap (a spring); the hit is on the ring's plane,
 * which never moves.
 */
const {
  Cam, circ, clamp, fit, hull, open, poly, proj, ringAt, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, register,
} = HL;

const A = 74, B = 54, H = 25, IA = 61, IB = 41, PZ = 11, RISE = 7, OPEN = IA * 0.86, REST = IA * 0.74;
const oval = (a, b, n = 96) => circ(1, n).map((q) => ({ ...q, u: q.u * a, v: q.v * b }));
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0);
/** A plate with a hole: the inner loop runs the other way round. */
const holed = (o, i) => poly(o) + poly(area(o) * area(i) > 0 ? i.slice().reverse() : i);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [...oval(A, B).map((q) => [q.u, q.v, H]), ...oval(66, 47).map((q) => [q.u, q.v, 0])], 200, 162);
  const P = proj(C), g = mk("g", {}, svg);
  const shell = hull(ringAt(P, oval(66, 47), 0).concat(ringAt(P, oval(A, B), H)));
  mk("path", { d: poly(shell), class: "fo" }, g);

  // the stands: rings stepping down to the pitch, and the aisles between blocks
  const tiers = [[IA + 5, IB + 5, H - 3], [56, 36, 19], [50, 30, 15], [44, 25, PZ]];
  tiers.forEach(([a, b, z]) => mk("path", { d: poly(ringAt(P, oval(a, b), z)), class: "lo" }, g));
  let aisles = "";
  for (let i = 0; i < 20; i++) {
    const t = ((i + 0.5) / 20) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    aisles += seg(P(44 * c, 25 * s, PZ), P(56 * c, 36 * s, 19));
  }
  mk("path", { d: aisles, class: "nf lo" }, g);
  const flat = (r) => ringAt(P, r, PZ);
  const pitch = mk("path", { d: poly(flat(rrect(-31, -16, 31, 16, 1, 3))), class: "sil" }, g);
  mk("path", {
    d: seg(P(0, -16, PZ), P(0, 16, PZ)) + poly(flat(circ(5.5, 32)))
      + open([P(-31, -8, PZ), P(-22, -8, PZ), P(-22, 8, PZ), P(-31, 8, PZ)]) + open([P(31, -8, PZ), P(22, -8, PZ), P(22, 8, PZ), P(31, 8, PZ)]),
    class: "nf",
  }, g);

  // the outer wall and the roof ring hide the near stands
  mk("path", { d: holed(shell, ringAt(P, oval(IA, IB), H)), class: "sil" }, g);
  let piers = "";
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    if (c / A + s / B < 0.0035) continue;
    piers += seg(P(66.5 * c, 47.5 * s, 1.5), P(72 * c, 52 * s, H - 5));
  }
  mk("path", { d: piers, class: "nf lo" }, g);
  mk("path", { d: open(oval(A - 1, B - 1).filter((q) => q.u / A + q.v / B > -0.9 && q.u / A ** 2 + q.v / B ** 2 > 0).sort((p, q) => (p.u - p.v) - (q.u - q.v)).map((q) => P(q.u, q.v, H - 1.6))), class: "nf" }, g);

  const halves = [-1, 1].map((side) => ({ side, sil: mk("path", { class: "sil" }, g), seams: mk("path", { class: "nf lo" }, g), lip: mk("path", { class: "nf" }, g) }));
  /** The shell's arch across the pitch at x. */
  function arch(x, n = 24) {
    const w = IB * Math.sqrt(Math.max(0, 1 - (x / IA) ** 2)), top = RISE * (1 - (x / IA) ** 2);
    return Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 2 - 1; return P(x, w * t, H + top * (1 - t * t)); });
  }
  const gap = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = 0;
  function draw() {
    if (gap.x === last) return;
    last = gap.x;
    const x0 = clamp(gap.x, 0.3, IA - 3);
    for (const h of halves) {
      const rim = Array.from({ length: 31 }, (_, i) => {
        const t = Math.acos(x0 / IA) * (1 - (i / 30) * 2);
        return P(h.side * IA * Math.cos(t), IB * Math.sin(t), H);
      });
      h.sil.setAttribute("d", poly(arch(h.side * x0).concat(rim)));
      h.seams.setAttribute("d", open(arch(h.side * lerp3(x0, 1))) + open(arch(h.side * lerp3(x0, 2))));
      h.lip.setAttribute("d", open(arch(h.side * Math.min(x0 + 2, IA - 1))));
    }
  }
  const lerp3 = (x, k) => x + ((IA - x) * k) / 3;

  const L = register(stage, (dt) => { const m = stepS(gap, dt); draw(); return m; });
  bag.add(L.unregister);
  function aim(p) {
    over = 0;
    gap.t = REST;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], H);
      if ((x / (A + 8)) ** 2 + (y / (B + 8)) ** 2 < 1) { over = x < 0 ? -1 : 1; gap.t = clamp(Math.abs(x) - 3, 0, OPEN); }
    }
    pitch.classList.toggle("hi", !over);
    halves.forEach((h) => h.sil.classList.toggle("hi", h.side === over));
    read.textContent = over ? `${Math.round(100 * (1 - gap.t / OPEN))}%` : "rest";
    L.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { gap.k = 100 * v; gap.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "stadium",
  means: "An oval stadium with a pitch and a roof ring: the two roof halves run in to where the pointer is, and close at the halfway line.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 140], [240, 160], [150, 115], null],
  mount,
});
