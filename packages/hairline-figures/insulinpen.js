/**
 * Insulin pen: a pen lying on the desk, a needle and hub at its far end, a
 * dose window near its back, and a ribbed dose dial at its near end. The
 * nearer the pointer comes to the dial, the further the dial twists out on
 * its sleeve, its ribs turning as it goes. At rest a small dose is dialled.
 * The slider is how far the dial reads the pointer from.
 *
 * The pattern: a continuous extension on a spring, picked by screen distance
 * to the dial's rest end, which never moves.
 */
const {
  Cam, clamp, fit, hull, lerp, poly, proj, rad, rrect, ringAt, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const R = 7, Z = 7, B0 = -55, B1 = 26, E0 = 4, E1 = 26, KL = 13, MAXU = 60;
// a ring round the x axis at x, radius r: points as [sx, sy]
const ringX = (P, x, r, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), Z + r * Math.sin(t)); });
const tube = (P, x0, x1, r) => poly(hull(ringX(P, x0, r).concat(ringX(P, x1, r))));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[B0 - 16, -R, 0], [B0 - 16, R, 0], [B1 + E1 + KL, -R, 0], [B1 + E1 + KL, R, 2 * R + 1]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "nf", d: seg(P(B0 - 7, 0, Z), P(B0 - 16, 0, Z)) }, g);
  mk("path", { class: "sil", d: tube(P, B0 - 7, B0, 4.2) }, g);
  mk("path", { class: "sil", d: tube(P, B0, B1, R) }, g);
  // the crease along the top of the barrel, and the dose window
  mk("path", { class: "nf lo", d: seg(P(B0 + 2, 1.2, Z + R - 0.4), P(B1 - 2, 1.2, Z + R - 0.4)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(B1 - 16, -2.6, B1 - 6, 2.6, 2, 3), Z + R)) }, g);
  const sleeve = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil hi" }, g);
  const ribs = mk("path", { class: "nf lo" }, g), face = mk("path", { class: "nf lo" }, g);

  const ex = spring(E0), tip = P(B1 + E0 + KL, 0, Z);
  let last = NaN;
  function draw() {
    const e = ex.x;
    if (Math.abs(e - last) < 0.01) return;
    last = e;
    const k0 = B1 + e, k1 = k0 + KL, phi = e * 0.35;
    sleeve.setAttribute("d", tube(P, B1 - 0.5, k0 + 0.5, R - 1.4));
    knob.setAttribute("d", tube(P, k0, k1, R + 0.6));
    let d = "";
    for (let i = 0; i < 8; i++) {
      const t = phi + (i / 8) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      if (0.61 * c + 0.5 * s < 0.25) continue;
      const r = R + 0.6;
      d += seg(P(k0 + 2, r * c, Z + r * s), P(k1 - 2, r * c, Z + r * s));
    }
    ribs.setAttribute("d", d);
    face.setAttribute("d", poly(ringX(P, k1, R - 1.5)));
  }
  const B = register(stage, (dt) => { const m = stepS(ex, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const d = p ? Math.hypot(p[0] - tip[0], p[1] - tip[1]) : Infinity, over = d < reach;
    ex.t = over ? lerp(E0 + 3, E1, clamp(1 - d / reach, 0, 1)) : E0;
    read.textContent = over ? Math.round((ex.t / E1) * MAXU) + " u" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "insulinpen",
  means: "An insulin pen on a desk: the nearer the pointer comes to its dose dial, the further the dial twists out.",
  rules: [1, 3, 5, 8],
  range: [80, 140, 220],
  tour: [[190, 150], [255, 185], [296, 203], null],
  mount,
});
