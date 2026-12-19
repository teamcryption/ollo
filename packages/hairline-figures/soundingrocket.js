/**
 * Sounding rocket: a slim finned rocket on a launch rail, the rail pivoted on
 * a pedestal over a pad and held by a ram. The pointer's height sets the
 * elevation: the rail swings up on a spring and the rocket rides with it. At
 * rest the rail sits low, the rocket bright. The slider is the steepest
 * elevation.
 *
 * The pattern: one part turning on a pivot (open), read from the pointer's
 * screen height, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 30, RL = 104, RB = 3, RR = 5.5, U0 = 14, U1 = 80, NOSE = 20, MINA = 12, REST = 40;

/** A ring of radius r round axis direction d, centred at c, projected. */
function ring3(P, c, d, r, n = 22) {
  const ref = Math.abs(d[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, k = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(k(0), k(1), k(2));
  });
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 1.85);
  const tip = (a) => [Math.cos(rad(a)) * (U1 + NOSE) - Math.sin(rad(a)) * 9, 0, PZ + Math.sin(rad(a)) * (U1 + NOSE) + 9];
  fit(C, [[-30, -26, 0], [70, 26, 0], [70, -26, 0], [-30, 26, 0], tip(MINA), tip(90), [RL, 0, PZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-30, -26, 70, 26, 6, 2);
  put(solid(g), prism(P, front, pr, pi, 0, 6));
  const [sr, si] = rings(-9, -11, 9, 11, 3, 1.2);
  put(solid(g), prism(P, front, sr, si, 6, PZ - 2));
  const farFin = mk("path", {}, g), ram = mk("path", {}, g), rail = mk("path", { class: "sil" }, g);
  const body = mk("path", { class: "sil hi" }, g), seam = mk("path", { class: "nf lo" }, g);
  const topFin = mk("path", {}, g), nearFin = mk("path", {}, g);
  const ang = spring(REST);
  let last = NaN;

  function draw(a) {
    if (a === last) return;
    last = a;
    const d = [Math.cos(rad(a)), 0, Math.sin(rad(a))], n = [-d[2], 0, d[0]];
    const ax = (u, off = 0) => [d[0] * u + n[0] * off, 0, PZ + d[2] * u + n[2] * off];
    rail.setAttribute("d", poly(hull(ring3(P, ax(-8), d, RB, 14).concat(ring3(P, ax(RL), d, RB, 14)))));
    const m = ax(46, -RB), base = [44, 0, 6];
    const rd = [m[0] - base[0], 0, m[2] - base[2]], rl = Math.hypot(...rd);
    ram.setAttribute("d", poly(hull(ring3(P, base, rd.map((x) => x / rl), 2.4, 12).concat(ring3(P, m, rd.map((x) => x / rl), 2.4, 12)))));
    const off = RB + RR + 0.5, c0 = ax(U0, off), c1 = ax(U1, off), tp = ax(U1 + NOSE, off);
    body.setAttribute("d", poly(hull(ring3(P, c0, d, RR).concat(ring3(P, c1, d, RR), [P(...tp)]))));
    seam.setAttribute("d", open([P(...ax(U0 + 2, off + RR * 0.6)), P(...ax(U1, off + RR * 0.6))]));
    const fin = (e) => {
      const at = (u, r) => { const q = ax(u, off); return P(q[0] + e[0] * r, q[1] + e[1] * r, q[2] + e[2] * r); };
      return poly([at(U0, RR), at(U0 + 13, RR), at(U0 + 2, RR + 6), at(U0 - 2, RR + 6)]);
    };
    farFin.setAttribute("d", fin([0, -1, 0]));
    nearFin.setAttribute("d", fin([0, 1, 0]));
    topFin.setAttribute("d", fin(n));
  }

  const B = register(stage, (dt) => { const mv = stepS(ang, dt); draw(ang.x); return mv; });
  bag.add(B.unregister);

  const pv = P(0, 0, PZ), yLow = P(...tip(0))[1], yHigh = P(...tip(90))[1];
  let tgt = null, lastP = null;
  function aim(p) {
    lastP = p;
    let a = REST, on = false;
    if (p && p[0] > pv[0] - 80 && p[0] < pv[0] + 190 && p[1] < pv[1] + 70) {
      on = true;
      a = clamp(lerp(0, 90, (yLow - p[1]) / (yLow - yHigh)), MINA, maxA);
    }
    a = Math.round(a);
    read.textContent = on ? a + "°" : "rest";
    if (a === tgt) return;
    tgt = a;
    ang.t = a;
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; tgt = null; aim(lastP); }, destroy: bag.dispose };
}

hairline({
  name: "soundingrocket",
  means: "A sounding rocket on its launch rail: the rail swings up as the pointer rises, and the rocket rides with it.",
  rules: [1, 3, 5, 8],
  range: [50, 75, 88],
  tour: [[215, 200], [210, 150], [180, 70], null],
  mount,
});
