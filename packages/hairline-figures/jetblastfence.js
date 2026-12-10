/**
 * Jet blast fence: a long louvred screen on a footing, five deflector slats
 * held between two end posts. The pointer's height is how far the louvres
 * tilt up: every slat turns on its own spring toward the same angle. At rest
 * they stand a little uneven, a working fence, the top slat bright. The
 * slider is how quickly the slats follow (a stiffer or softer spring).
 *
 * The pattern: a continuous tilt, one spring per slat; the hit reads the
 * pointer's screen height, which never moves with the slats.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZS = [12, 24, 36, 48, 60], RESTS = [14, 20, 16, 24, 18], HW = 7, TH = 0.9, Y = 47, LO = 0, HI = 62;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-8, -56, 0], [8, 56, 0], [-8, 56, 0], [8, -56, 0], [-4, -54, 72], [-4, 54, 72], [8, 0, 68]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-9, -57, 9, 57, 3, 1.2);
  put(solid(g), prism(P, front, fr, fi, 0, 4));
  const post = (y) => { const [r, i] = rings(-3.5, y - 3.5, 3.5, y + 3.5, 1.6, 0.7); put(solid(g), prism(P, front, r, i, 4, 70)); };
  post(-Y - 4);
  const slats = ZS.map((z, k) => ({
    z, k, sil: mk("path", { class: k === ZS.length - 1 ? "sil hi" : "sil" }, g),
    edge: mk("path", { class: "nf lo" }, g), drawn: NaN,
    sp: spring(RESTS[k], { k: 100 * value, c: 18 * Math.sqrt(value) }),
  }));
  post(Y + 4);

  /** A slat's cross-section corners in x, z, turned up by a degrees about its axis. */
  function draw(s) {
    if (Math.abs(s.sp.x - s.drawn) < 1e-3) return;
    s.drawn = s.sp.x;
    const a = s.sp.x * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
    const cs = [[-HW, -TH], [HW, -TH], [HW, TH], [-HW, TH]].map(([x, z]) => [x * c - z * sn, x * sn + z * c]);
    const pts = [];
    for (const y of [-Y, Y]) for (const [x, z] of cs) pts.push(P(x, y, s.z + z));
    s.sil.setAttribute("d", poly(hull(pts)));
    const [x, z] = cs[2];
    s.edge.setAttribute("d", open([P(x, -Y + 1, s.z + z), P(x, Y - 1, s.z + z)]));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const s of slats) { if (stepS(s.sp, dt)) m = true; draw(s); }
    return m;
  });
  bag.add(B.unregister);
  const base = P(0, 0, 6)[1], top = P(0, 0, 66)[1];
  let over = null;

  function retarget() {
    slats.forEach((s, k) => { s.sp.t = over ?? RESTS[k]; });
    read.textContent = over == null ? "rest" : Math.round(over) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(y - x) > 200 || Math.abs(y + x) > 260 ? null : clamp(LO + ((base - p[1]) / (base - top)) * (HI - LO), LO, HI);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const s of slats) { s.sp.k = 100 * v; s.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "jetblastfence",
  means: "A jet blast fence: its deflector louvres tilt up to match the pointer's height, each slat on its own spring.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 157], [288, 192], [206, 116], null],
  mount,
});
