/**
 * Sounding machine: a ship's wire sounding machine, a spoked, flanged wire
 * drum with its crank, cantilevered from a pedestal on a foot plate, an arm
 * reaching out to a small sheave and the lead sinker hanging from the wire.
 * The pointer's height is the depth: the drum turns, paying out line, and
 * the sinker drops. At rest it hangs a little way down, the drum bright. The
 * slider is how deep the line can run.
 *
 * The pattern: a continuous depth on a spring; the hit is the pointer's
 * screen height inside a fixed band, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, circ, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DZ = 58, RF = 19, RB = 12, AX = 50, AZ = 82, TOPZ = 70, LOW = 6, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-16, -28, 0], [16, -6, 0], [-RF, 6, DZ - RF], [-RF, 6, DZ + RF], [AX + 5, -15, AZ + 4], [AX + 5, -15, 0], [RF, 9, DZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (y, r, n = 36) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(r * Math.cos(t), y, DZ + r * Math.sin(t)); });
  const at = (ring, du, dv) => ring.map((q) => ({ ...q, u: q.u + du, v: q.v + dv }));

  const [fr, fi] = rings(-15, -28, 15, -6, 4, 1.4);
  put(solid(g), prism(P, front, fr, fi, 0, 4));
  const [pr, pi] = rings(-5, -21, 5, -13, 3, 1);
  put(solid(g), prism(P, front, pr, pi, 4, DZ + 2));
  // the arm, from the pedestal head out to the sheave
  const [ar, ai] = rings(-4, -17.5, AX, -13.5, 1.6, 0.6);
  put(solid(g), prism(P, front, ar, ai, AZ - 3, AZ));
  mk("path", { class: "nf", d: seg(P(0, -17, DZ + 2), P(0, -17, AZ - 3)) + seg(P(0, -15, DZ + 2), P(12, -15, AZ - 3)) }, g);
  const sheave = [];
  for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; sheave.push(P(AX + 4 * Math.cos(t), -15, AZ + 4 * Math.sin(t))); }
  mk("path", { class: "", d: poly(sheave) }, g);
  const wire = mk("path", { class: "nf lo" }, g);
  // the drum: far flange, barrel, near flange with its spokes and crank
  mk("path", { class: "", d: poly(hull(disc(-13, RF).concat(disc(-11, RF)))) }, g);
  mk("path", { class: "", d: poly(hull(disc(-11, RB).concat(disc(3, RB)))) }, g);
  const drum = solid(g);
  put(drum, { sil: poly(hull(disc(3, RF).concat(disc(5, RF)))), crease: poly(disc(5, RF - 2.6)) });
  drum.sil.classList.add("hi");
  const spokes = mk("path", { class: "nf" }, drum.g), crank = mk("path", { class: "nf" }, g), knob = mk("path", { class: "" }, g);
  const sinker = solid(g);

  const depth = spring(REST);
  let last = NaN;
  function draw() {
    const u = depth.x;
    if (u === last) return;
    last = u;
    const zs = TOPZ - u * (TOPZ - LOW) * 0.82 - 12, ang = 0.4 - u * 9;
    wire.setAttribute("d", open([P(6, -6, DZ + RB), P(AX - 2, -15, AZ + 4)]) + open([P(AX + 4, -15, AZ), P(AX + 4, -15, zs + 12)]));
    let d = "";
    for (let k = 0; k < 6; k++) {
      const a = ang + (k / 6) * Math.PI * 2;
      d += seg(P(3.5 * Math.cos(a), 5, DZ + 3.5 * Math.sin(a)), P((RF - 2.6) * Math.cos(a), 5, DZ + (RF - 2.6) * Math.sin(a)));
    }
    spokes.setAttribute("d", d + poly(disc(5, 3.5, 14)));
    const ca = [11 * Math.cos(ang), DZ + 11 * Math.sin(ang)];
    crank.setAttribute("d", seg(P(0, 6, DZ), P(ca[0], 6, ca[1])) + seg(P(ca[0], 6, ca[1]), P(ca[0], 12, ca[1])));
    const kn = [];
    for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; kn.push(P(ca[0] + 1.6 * Math.cos(t), 12, ca[1] + 1.6 * Math.sin(t))); }
    knob.setAttribute("d", poly(kn));
    put(sinker, prism(P, front, at(circ(2.6, 16), AX + 4, -15), at(circ(1.6, 16), AX + 4, -15), zs, zs + 12));
  }

  const B = register(stage, (dt) => { const m = stepS(depth, dt); draw(); return m; });
  bag.add(B.unregister);

  const yTop = P(AX + 4, -15, TOPZ)[1], yLow = P(AX + 4, -15, LOW)[1], xL = P(-RF, 10, DZ)[0] - 10, xR = P(AX + 8, -15, 0)[0] + 20;
  function aim(t) {
    depth.t = t == null ? REST : t;
    read.textContent = t == null ? "rest" : Math.round(t * 120) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => aim(sx < xL || sx > xR || sy < yTop - 30 || sy > yLow + 20 ? null : clamp((sy - yTop) / (yLow - yTop), 0, 1) * reach),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "soundingmachine",
  means: "A wire sounding machine: as the pointer goes lower the spoked drum turns, paying out wire, and the sinker drops.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[295, 180], [295, 270], [295, 120], null],
  mount,
});
