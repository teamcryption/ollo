/**
 * Sectional house model: an architect's model house cut down the middle,
 * each half on its own plate on a long base with two runners. The halves
 * slide apart the nearer the pointer comes, on a spring, and the cut face of
 * the far half shows the section: two floors of rooms, a stair and the attic
 * under the gable. At rest they stand a little apart, the cut half bright.
 * The slider is the widest gap.
 *
 * The pattern: one gap answering the pointer's distance (a spring); the hit
 * is the base's plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 30, Y0 = 4, Y1 = 36, ZB = 3, HW = 27, HR = 44, REST = 16, YM = (Y0 + Y1) / 2, RC = 7, DZ = 0.8165 * RC;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let full = value;
  const C = Cam(45, 0.5, 1.98);
  fit(C, [[-62, -4, -6], [62, 46, -6], [62, -4, -6], [-62, 46, -6], [-40, YM, ZB + HR + 2], [40, YM, ZB + HR + 2]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [br, bi] = rings(-62, -4, 62, 46, 4, 1.6);
  put(solid(g), prism(P, front, br, bi, -6, 0));
  mk("path", { class: "nf lo", d: seg(P(-58, 12, 0), P(58, 12, 0)) + seg(P(-58, 28, 0), P(58, 28, 0)) }, g);
  const half = () => ({ plate: solid(g), sil: mk("path", { class: "sil" }, g), lo: mk("path", { class: "nf lo" }, g), mk: mk("path", { class: "nf" }, g) });
  const far = half(), near = half();
  far.sil.classList.add("hi");
  const rd = (pts, r = 0.8) => poly(fillet(pts, pts.map(() => r), 3));

  function house(h, xa, xb, xe) {
    const q = (x, y, z) => P(x, y, z + ZB), [o, i] = rings(Math.min(xa, xb) - 2, Y0 - 2, Math.max(xa, xb) + 2, Y1 + 2, 1.6, 0.8);
    put(h.plate, prism(P, front, o, i, 0, ZB));
    const pts = [];
    for (const x of [xa, xb]) pts.push(q(x, Y0, 0), q(x, Y1, 0), q(x, Y0 - 1.5, HW - 1), q(x, Y1 + 1.5, HW - 1), q(x, YM, HR));
    h.sil.setAttribute("d", poly(fillet(hull(pts), Array(10).fill(1.2), 2)));
    // the end that faces the viewer (xe) carries the gable lines; the front carries the eave
    const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb);
    return { q, x0, x1, eave: open([q(x0, Y1 + 1.5, HW - 1), q(x1, Y1 + 1.5, HW - 1)]) + open([q(xe, Y1, HW - 2), q(xe, Y1 + 1.5, HW - 1), q(xe, YM, HR), q(xe, Y0 - 1.5, HW - 1)]) + seg(q(x0, YM, HR), q(x1, YM, HR)) };
  }
  const win = (q, x, a, b, s, t) => rd([q(x, a, s), q(x, b, s), q(x, b, t), q(x, a, t)], 0.5);
  const fwin = (q, a, b, s, t) => rd([q(a, Y1, s), q(b, Y1, s), q(b, Y1, t), q(a, Y1, t)], 0.5);

  let last = NaN;
  function draw(gp) {
    if (gp === last) return;
    last = gp;
    const xc = -gp / 2, xn = gp / 2;
    const F = house(far, xc - L, xc, xc), q = F.q;
    // the section on the cut face: rooms as openings, each with its far corner seen inside
    const room = (a, b, s, t) => {
      let d = rd([q(xc, a, s), q(xc, b, s), q(xc, b, t), q(xc, a, t)], 0.6);
      d += open([q(xc, a, s), q(xc, a + RC, s + DZ), q(xc, b, s + DZ)]) + seg(q(xc, a + RC, s + DZ), q(xc, a + RC, t));
      return d;
    };
    let fl = F.eave + room(Y0 + 2, YM - 1, 2, 12) + room(YM + 1, Y1 - 2, 2, 12) + room(Y0 + 2, Y1 - 2, 14.5, HW - 3);
    fl += rd([q(xc, YM - 7, HW - 0.5), q(xc, YM + 7, HW - 0.5), q(xc, YM, HR - 6)], 0.8);
    const st = [];
    for (let k = 0; k <= 6; k++) st.push(q(xc, Y1 - 3 - k * 2, 2 + k * 2), q(xc, Y1 - 5 - k * 2, 2 + k * 2));
    fl += open(st.slice(0, 11));
    far.lo.setAttribute("d", fl);
    far.mk.setAttribute("d", fwin(q, xc - 24, xc - 17, 6, 13) + fwin(q, xc - 12, xc - 5, 6, 13) + fwin(q, xc - 24, xc - 17, 17, 23) + fwin(q, xc - 12, xc - 5, 17, 23) +
      rd([q(xc, Y1 - 12, 14.5), q(xc, Y1 - 4, 14.5), q(xc, Y1 - 4, 18), q(xc, Y1 - 12, 18)], 0.6));
    const N = house(near, xn, xn + L, xn + L), n = N.q, xe = xn + L;
    near.lo.setAttribute("d", N.eave);
    near.mk.setAttribute("d", fwin(n, xn + 6, xn + 12, 0, 14) + fwin(n, xn + 17, xn + 24, 6, 13) + fwin(n, xn + 17, xn + 24, 17, 23) +
      win(n, xe, Y0 + 6, Y0 + 13, 6, 13) + win(n, xe, Y1 - 13, Y1 - 6, 6, 13) + win(n, xe, YM - 3, YM + 3, 29, 35) + win(n, xe, Y0 + 6, Y0 + 13, 17, 23) + win(n, xe, Y1 - 13, Y1 - 6, 17, 23));
  }
  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 3, 52)); return m; });
  bag.add(B.unregister);
  function aim(p) {
    const [x, y] = p ? unproj(C, p[0], p[1], 0) : [0, 0], on = !!p && Math.abs(x) < 66 && y > -8 && y < 50;
    sp.t = on ? 6 + (full - 6) * clamp(1.3 - Math.hypot(x, y - YM) / 56, 0, 1) : REST;
    read.textContent = on ? Math.round(sp.t / 2) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { full = v; }, destroy: bag.dispose };
}

hairline({
  name: "scalemodelcut",
  means: "A model house cut down the middle on two sliding plates: near the pointer the halves part and the section of its rooms shows.",
  rules: [1, 3, 5, 6],
  range: [28, 44, 52],
  tour: [[201, 186], [148, 129], [290, 200], null],
  mount,
});
