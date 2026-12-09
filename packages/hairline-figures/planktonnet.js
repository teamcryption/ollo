/**
 * Plankton net: a conical mesh net behind a round steel mouth ring, towed by
 * a three-leg bridle, with a small collecting cup at its tail. The pointer
 * is the tow: the further it sits along the net, the faster the tow, and the
 * cone fills out, stretches and trails lower behind the ring. At rest the net
 * hangs half full, its mouth ring bright. The slider is how quickly the net
 * follows (a stiffer or softer spring).
 *
 * The pattern: a continuous fill (terrain's spring); the hit is a fixed
 * screen span along the net's rest pose, which never moves.
 */
const {
  Cam, clamp, fit, hull, lerp, open, poly, proj, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const MR = 20, MZ = 34, L0 = 78, L1 = 112, REST = 0.4, AX = 30, AY = 0;
// a ring in the plane across the tow line (x), centred on (x, y, z)
const hoop = (P, x, y, z, r, n = 40) => Array.from({ length: n }, (_, i) => {
  const t = (i / n) * Math.PI * 2;
  return P(x, y + r * Math.cos(t), z + r * Math.sin(t));
});

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[AX + 40, AY, MZ], [AX, AY - MR, MZ], [AX, AY + MR, MZ], [AX - L1, AY, MZ - 14], [AX, AY, MZ - MR], [AX, AY, MZ + MR]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const cup = mk("path", { class: "sil" }, g), cupTop = mk("path", { class: "nf lo" }, g);
  const net = mk("path", { class: "sil" }, g);
  const collar = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf hi", d: poly(hoop(P, AX, AY, MZ, MR)) }, g);
  // the bridle: three legs from the ring to a shackle, then the tow line
  const K = [AX + 30, AY, MZ];
  const legs = [0, 2.09, 4.19].map((t) => seg(P(AX, AY + MR * Math.cos(t), MZ + MR * Math.sin(t)), P(...K))).join("");
  mk("path", { class: "nf", d: legs + seg(P(...K), P(K[0] + 10, K[1], K[2] + 2)) }, g);

  const f = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = Math.round(f.x * 400) / 400;
    if (t === last) return;
    last = t;
    const len = lerp(L0, L1, t), sag = lerp(12, 6, t), belly = lerp(10, 15, t);
    const st = (s) => [AX - len * s, AY, MZ - sag * s * s];
    const prof = [[0, MR], [0.12, MR - 0.5], [0.45, belly], [0.8, lerp(6, 8, t)], [1, 4]];
    const pts = [];
    for (const [s, r] of prof) pts.push(...hoop(P, ...st(s), r, 24));
    net.setAttribute("d", poly(hull(pts)));
    collar.setAttribute("d", poly(hoop(P, ...st(0.12), MR - 0.5)));
    const e = st(1), cpts = hoop(P, e[0], e[1], e[2], 4.5, 20).concat(hoop(P, e[0] - 11, e[1], e[2] - 1, 5, 20));
    cup.setAttribute("d", poly(hull(cpts)));
    cupTop.setAttribute("d", poly(hoop(P, e[0] - 1.5, e[1], e[2], 4, 20)));
  }
  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(); return m; });
  bag.add(B.unregister);

  const a = P(AX + 20, AY, MZ), b = P(AX - L0, AY, MZ - 12);
  function set(t) {
    f.t = t === null ? REST : t;
    read.textContent = t === null ? "rest" : `${Math.round(lerp(20, 200, t))} m`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const t = (a[0] - sx) / (a[0] - b[0]), my = lerp(a[1], b[1], clamp(t, 0, 1));
      set(t < -0.2 || t > 1.3 || Math.abs(sy - my) > 60 ? null : clamp(t, 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { f.k = 100 * v; f.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "planktonnet",
  means: "A plankton net on its bridle: the further the pointer along the net, the faster the tow and the fuller, longer the cone trails.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[290, 190], [193, 151], [100, 115], null],
  mount,
});
