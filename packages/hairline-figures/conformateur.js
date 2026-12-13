/**
 * Conformateur: a hatter's head-measuring frame, an oval band with a ring of
 * sliding keys hanging from it, their tips tracing the crown of a head, an
 * arched bridge over the top with the card plate, and a wing key on the band
 * that sets the ring. The pointer is the head's size: toward the rim the wing
 * key turns and the keys slide out, opening the crown wider, on a spring; at
 * the centre it closes in. At rest the crown sits mid-size, bright. The
 * slider is how quickly it follows.
 *
 * The pattern: a continuous falloff on one size; the hit is on the band's
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, circ, rings, ringAt, unproj, spring, stepS,
  disposer, flatDot, mk, open, place, pointer, put, register, solid,
} = HL;

const A = 36, Bb = 28, IA = 31, IB = 23, BZ = 22, N = 20, TIP = 6, LO = 0.55, HI = 0.94, REST = 0.72;
const disc = (x, y, r, n = 12) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const ell = (a, b, n = 64) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [a * Math.cos(t), b * Math.sin(t)]; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.6);
  fit(C, [[-A, -Bb, TIP], [A, Bb, TIP], [A, -Bb, TIP], [-A, Bb, TIP], [0, 0, 36], [A + 6, 0, 34], [-A, 0, BZ + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const flat = (pts, z) => pts.map(([x, y]) => P(x, y, z));
  // the band: its far and near walls as outlines, open in the middle
  mk("path", { class: "nf sil", d: poly(hull(flat(ell(A, Bb), BZ).concat(flat(ell(A, Bb), BZ + 4)))) }, g);
  mk("path", { class: "nf lo", d: poly(flat(ell(IA, IB), BZ + 4)) + poly(flat(ell(A - 1, Bb - 1), BZ + 4)) }, g);
  const keys = Array.from({ length: N }, (_, i) => { const t = (i / N) * Math.PI * 2 + 0.08; return { c: Math.cos(t), s: Math.sin(t), d: Math.cos(t) * A + Math.sin(t) * Bb }; });
  keys.sort((p, q) => p.d - q.d);
  const crown = mk("path", { class: "nf hi" }, g);
  for (const k of keys) { k.slide = mk("path", { class: "nf lo" }, g); k.pin = solid(g); }
  // the bridge and card plate over the top
  const rod = (a, b, r = 1.4) => mk("path", { class: "sil", d: poly(hull(ringAt(P, disc(a[0], a[1], r), a[2]).concat(ringAt(P, disc(b[0], b[1], r), b[2])))) }, g);
  rod([-A + 2, 0, BZ + 4], [-10, 0, 34]);
  rod([-10, 0, 34], [10, 0, 34]);
  rod([10, 0, 34], [A - 2, 0, BZ + 4]);
  put(solid(g), prism(P, front, ...rings(-8, -8, 8, 8, 2.5, 1), 34, 36));
  place(flatDot(g, C, 1.2, "dot m"), P(0, 0, 36));
  // the wing key on the band's end
  put(solid(g), prism(P, front, disc(A + 2, 0, 1.4), null, BZ + 2, BZ + 10));
  const wing = mk("path", { class: "sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const s = sp.x;
    if (Math.abs(s - last) < 1e-4) return;
    last = s;
    const tips = [];
    for (const k of keys) {
      const x = k.c * IA * s, y = k.s * IB * s;
      put(k.pin, prism(P, front, disc(x, y, 1.3), null, TIP, BZ + 2));
      k.slide.setAttribute("d", open([P(x, y, BZ + 2), P(k.c * IA, k.s * IB, BZ + 3)]));
    }
    for (let i = 0; i <= 48; i++) { const t = (i / 48) * Math.PI * 2; tips.push(P(Math.cos(t) * IA * s, Math.sin(t) * IB * s, TIP)); }
    crown.setAttribute("d", poly(tips));
    const w = (s - LO) * 6, wx = 5 * Math.cos(w), wy = 5 * Math.sin(w);
    wing.setAttribute("d", poly(hull(ringAt(P, disc(A + 2 - wx, -wy, 1.8), BZ + 10).concat(ringAt(P, disc(A + 2 + wx, wy, 1.8), BZ + 10), ringAt(P, disc(A + 2, 0, 1.8), BZ + 12)))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let out = "rest";
    sp.t = REST;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], BZ), n = Math.hypot(x / A, y / Bb);
      if (n < 1.45) {
        sp.t = clamp(LO + (HI - LO) * (n / 1.1), LO, HI);
        out = Math.round(48 + ((sp.t - LO) / (HI - LO)) * 16) + " cm";
      }
    }
    read.textContent = out;
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "conformateur",
  means: "A hatter's conformateur: toward the rim the pointer turns the wing key and the ring of keys slides out, opening the crown wider.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 140], [215, 173], [220, 206], null],
  mount,
});
