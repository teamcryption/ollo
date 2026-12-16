/**
 * Crookes tube: a pear-shaped glass tube on a stand, the cathode stub at its
 * narrow end, an anode on top and a hinged cross standing inside. The pointer
 * is the voltage: held along the tube, the cathode beam reaches out toward
 * it on a spring, and once it passes the cross the cross's shadow falls on
 * the wide end. At rest the beam is short and the cross is bright. The
 * slider is how quickly the beam follows.
 *
 * The pattern: a continuous reach (spotlights' spring); the hit is the
 * tube's fixed axis on screen.
 */
const {
  Cam, clamp, fillet, fit, hull, lerp, open, poly, proj, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const S = 2.3, H = 40, CX = -52, XC = 18, XE = 57, REST = -24;
const CROSS = fillet([[-2, 10], [2, 10], [2, 2], [10, 2], [10, -2], [2, -2], [2, -10], [-2, -10], [-2, -2], [-10, -2], [-10, 2], [-2, 2]], Array(12).fill(0.7), 2);

function lathe(P, c, d, prof, n = 28) {
  const a = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
  const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return prof.map(([o, r]) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * o + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  }));
}
const outline = (rs) => poly(hull(rs.flat()));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-73, 0, H], [62, 0, H], [0, -18, H + 26], [0, 18, H - 18], [-16, -16, 0], [16, 16, 0]], 200, 166);
  const P = proj(C), up = [0, 0, 1], ax = [1, 0, 0], c0 = [0, 0, H];
  const g = mk("g", {}, svg);
  const foot = lathe(P, [0, 0, 0], up, [[0, 16], [4, 16]], 40);
  mk("path", { d: outline(foot), class: "sil" }, g);
  mk("path", { d: poly(lathe(P, [0, 0, 0], up, [[4, 14.5]], 40)[0]), class: "nf lo" }, g);
  mk("path", { d: outline(lathe(P, [0, 0, 0], up, [[4, 2.2], [H - 12, 2.2]], 16)), class: "sil" }, g);
  mk("path", { d: outline(lathe(P, c0, ax, [[-73, 3], [-69, 3]], 16)), class: "sil" }, g);
  mk("path", { d: outline(lathe(P, c0, ax, [[-70, 1.8], [-60, 1.8]], 14)), class: "sil" }, g);
  const tube = lathe(P, c0, ax, [[-62, 1], [-60, 6], [-54, 11], [-30, 14], [38, 18], [50, 17], [57, 12], [61, 3]], 40);
  mk("path", { d: outline(tube), class: "sil" }, g);
  mk("path", { d: poly(lathe(P, c0, ax, [[CX, 5]], 24)[0]), class: "nf lo" }, g);
  const beam = [0, 1, 2, 3].map(() => mk("path", { class: "nf lo" }, g));
  const tip = mk("path", { class: "nf lo" }, g);
  mk("path", { d: seg(P(XC, 0, H - 16), P(XC, 0, H - 10)), class: "nf lo" }, g);
  const cross = mk("path", { d: poly(CROSS.map(([a, b]) => P(XC, a, H + b))), class: "sil" }, g);
  const shadow = mk("path", { class: "nf dash" }, g);
  mk("path", { d: outline(lathe(P, [-12, 0, 0], up, [[H + 13, 1.8], [H + 21, 1.8]], 14)), class: "sil" }, g);
  mk("path", { d: outline(lathe(P, [-12, 0, 0], up, [[H + 20, 3], [H + 24, 3]], 16)), class: "sil" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const K = (XE - CX) / (XC - CX);
  let last = NaN, act = false;

  function draw() {
    const bx = sp.x;
    if (Math.abs(bx - last) < 0.02) return;
    last = bx;
    const rb = 4 + (bx - CX) * 0.1;
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([a, b], i) => {
      beam[i].setAttribute("d", open([P(CX, a * 3, H + b * 3), P(bx, a * rb * 0.7, H + b * rb * 0.7)]));
    });
    tip.setAttribute("d", poly(lathe(P, [bx, 0, H], ax, [[0, rb]], 24)[0]));
    shadow.setAttribute("d", bx > XC + 4 ? poly(CROSS.map(([a, b]) => P(XE - 3, a * K * 0.75, H + b * K * 0.75))) : "");
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const A = P(CX, 0, H), E = P(XE, 0, H), dx = E[0] - A[0], dy = E[1] - A[1], L2 = dx * dx + dy * dy;

  function retarget(t) {
    act = t != null;
    sp.t = act ? lerp(CX + 14, XE - 3, t) : REST;
    cross.classList.toggle("hi", !act);
    [...beam, tip].forEach((b) => { b.classList.toggle("hi", act); b.classList.toggle("lo", !act); });
    read.textContent = act ? Math.round(5 + 25 * t) + " kV" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const t = ((sx - A[0]) * dx + (sy - A[1]) * dy) / L2, d = Math.abs((sx - A[0]) * dy - (sy - A[1]) * dx) / Math.sqrt(L2);
      retarget(d < 22 * S && t > -0.2 && t < 1.2 ? clamp(t, 0, 1) : null);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "crookestube",
  means: "A Crookes tube: the cathode beam reaches toward the pointer along the tube and, past the cross, throws its shadow on the end.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 122], [230, 157], [290, 187], null],
  mount,
});
