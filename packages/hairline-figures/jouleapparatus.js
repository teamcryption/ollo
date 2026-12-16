/**
 * Joule apparatus: a lidded calorimeter on a long foot, a spindle rising out
 * of it to a drum with a crossbar, and two cords running from the drum over
 * pulleys on posts to a weight on each side. The pointer is how far the
 * weights have fallen: they drop on their cords, the drum and its crossbar
 * turn as the cords unwind, and the read-out gives the paddles' speed. At
 * rest the weights hang a little down, the near one bright. The slider is how
 * quickly the weights follow.
 *
 * The pattern: a continuous level (terrain's spring, on one drop); the hit is
 * on the apparatus's vertical plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RV = 18, ZV = 34, ZD0 = 60, ZD1 = 72, RD = 5, YP = 50, ZP = 62, RP = 7, YW = YP + RP, RW = 5, HW = 11;
const ZW0 = 54, ZW1 = 14, REST = 0.22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-24, -66, -4], [24, 66, -4], [24, -66, -4], [-24, 66, -4], [0, -YP, ZP + RP], [0, YP, ZP + RP], [0, 0, ZD1]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-24, -66, 24, 66, 7, 1.8);
  put(solid(g), prism(P, front, br, bi, -4, 0));
  const disc = (y) => circ(RW, 32).map((q) => ({ ...q, v: q.v + y }));
  const side = (s) => {
    const post = solid(g), [pr, pi] = rings(-2, s * YP - 2, 2, s * YP + 2, 1, 0.5);
    put(post, prism(P, front, pr, pi, 0, ZP));
    const wheel = Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(0, s * YP + RP * Math.cos(t), ZP + RP * Math.sin(t)); });
    mk("path", { class: "sil", d: poly(wheel) }, g);
    const cord = mk("path", { class: "nf" }, g), w = solid(g);
    return { s, cord, w };
  };
  const far = side(-1);
  mk("path", { class: "nf", d: seg(P(0, -RD, ZD1 - 3), P(0, -YP, ZP + RP)) }, g);
  const [vr, vi] = [circ(RV, 56), circ(RV - 1.6, 56)];
  put(solid(g), prism(P, front, vr, vi, 0, ZV));
  put(solid(g), prism(P, front, circ(1.6, 16), null, ZV, ZD0));
  const drum = solid(g);
  put(drum, prism(P, front, circ(RD, 32), circ(RD - 1, 32), ZD0, ZD1));
  const bar = mk("path", { class: "nf sil" }, g);
  mk("path", { class: "nf", d: seg(P(0, RD, ZD1 - 3), P(0, YP, ZP + RP)) }, g);
  const near = side(1);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const f = sp.x;
    if (Math.abs(f - drawn) < 1e-4) return;
    drawn = f;
    const zt = lerp(ZW0, ZW1, f);
    for (const sd of [far, near]) {
      const y = sd.s * YW;
      sd.cord.setAttribute("d", seg(P(0, y, ZP), P(0, y, zt)));
      put(sd.w, prism(P, front, disc(y), circ(RW - 1, 32).map((q) => ({ ...q, v: q.v + y })), zt - HW, zt));
    }
    const t = f * 7 + 0.6, c = Math.cos(t) * 7, s = Math.sin(t) * 7;
    bar.setAttribute("d", seg(P(c, s, ZD1 + 1), P(-c, -s, ZD1 + 1)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  // the pointer on the vertical plane x = 0, through posts, drum and weights
  const o = P(0, 0, 0), ay = P(0, 1, 0), az = P(0, 0, 1);
  const a1 = ay[0] - o[0], a2 = ay[1] - o[1], b1 = az[0] - o[0], b2 = az[1] - o[1], det = a1 * b2 - a2 * b1;
  const onPlane = (sx, sy) => { const dx = sx - o[0], dy = sy - o[1]; return [(dx * b2 - dy * b1) / det, (a1 * dy - a2 * dx) / det]; };

  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over;
    drum.sil.classList.toggle("hi", over !== null);
    near.w.sil.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : Math.round(over * 120) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [y, z] = onPlane(p[0], p[1]);
      over = Math.abs(y) > 80 || z < -14 || z > ZD1 + 20 ? null : clamp((ZW0 + 4 - z) / (ZW0 - ZW1), 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "jouleapparatus",
  means: "Joule's apparatus: the weights fall as low as the pointer, the cords unwind and the drum turns the paddles.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[121, 181], [200, 120], [290, 168], null],
  mount,
});
