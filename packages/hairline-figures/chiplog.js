/**
 * Chip log: the hand reel of a ship's log, a wooden spool of knotted line on
 * an axle in a forked handle, and the triangular chip on its bridle out on the
 * water. The pointer is where the chip drifts: it trails there on a spring,
 * the line pays out and the spool thins, and the knots run out are counted.
 * At rest the chip lies off to one side with a few knots out, bright. The
 * slider is how quickly the chip follows (a stiffer or softer spring).
 *
 * The pattern: a continuous drift (terrain's spring, on a point); the hit is
 * on the water's plane, which never moves.
 */
const {
  Cam, fit, hull, open, poly, proj, seg, fillet, unproj, clamp, lerp, rad, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const ZR = 34, RF = 16, FX = 7, FW = 2.2, KS = 14, KK = 13;
const A0 = rad(58), A1 = rad(106), R0 = 34, R1 = 86, REST = [rad(84), 60];

/** A round bar from a to b, as the hull of its two end rings. */
function tube(P, a, b, r, n = 12) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, e = d.map((x) => x / L);
  const h = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]], pts = [];
  for (const c of [a, b]) for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, cs = Math.cos(t) * r, sn = Math.sin(t) * r;
    pts.push(P(c[0] + cs * u[0] + sn * v[0], c[1] + cs * u[1] + sn * v[1], c[2] + cs * u[2] + sn * v[2]));
  }
  return poly(hull(pts));
}

/** The line from the spool to the chip's bridle, for a chip at (x, y). */
function lineOf(x, y) {
  const rd = lerp(12.5, 8.5, clamp((Math.hypot(x, y) - R0) / (R1 - R0), 0, 1));
  const d0 = Math.hypot(x, y - rd) || 1, dx = -x / d0, dy = (rd - y) / d0;
  const Q = [x + dx * 19, y + dy * 19], S = [0, rd, ZR], Lh = Math.hypot(Q[0], Q[1] - rd);
  const at = (s) => [lerp(S[0], Q[0], s), lerp(S[1], Q[1], s), 0.6 + (ZR - 0.6) * Math.pow(1 - s, 2.4)];
  const knots = [];
  for (let s = KS; s < Lh - 14; s += KK) knots.push(at(1 - s / Lh));
  return { rd, dx, dy, Q, at, knots };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.85);
  const ext = [[-15, 0, ZR + RF], [15, 0, ZR + RF], [0, -RF, ZR + RF], [0, 0, 0], [15, RF, ZR - RF]];
  for (let k = 0; k <= 8; k++) { const a = lerp(A0, A1, k / 8); ext.push([(R1 + 12) * Math.cos(a), (R1 + 12) * Math.sin(a), 0]); }
  fit(C, ext, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const disc = (x, r, n = 36) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), ZR + r * Math.sin(t)); });
  const bar = (a, b, r) => mk("path", { class: "sil", d: tube(P, a, b, r) }, g);
  const flange = (x0, x1) => put(solid(g), { sil: poly(hull(disc(x0, RF).concat(disc(x1, RF)))), crease: poly(disc(x1, RF - 1.6)) });
  // far to near: the grip and fork, the far flange, the spool, the near flange, the near arm
  const ZB = ZR - 22;
  bar([0, 0, 1], [0, 0, ZB], 2.2);
  bar([-12, 0, ZB], [12, 0, ZB], 1.8);
  bar([-12, 0, ZB], [-12, 0, ZR], 1.8);
  bar([-14, 0, ZR], [-FX - FW, 0, ZR], 1.4);
  flange(-FX - FW, -FX);
  const drum = mk("path", { class: "sil" }, g), wind = mk("path", { class: "nf lo" }, g), inner = mk("path", { class: "nf" }, g);
  flange(FX, FX + FW);
  bar([12, 0, ZB], [12, 0, ZR], 1.8);
  bar([FX + FW, 0, ZR], [14, 0, ZR], 1.4);
  const outer = mk("path", { class: "nf" }, g);
  const chip = solid(g);
  chip.sil.classList.add("hi");
  const bridle = mk("path", { class: "nf" }, g), kg = mk("g", {}, g), knots = [];

  const opt = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const cx = spring(REST[1] * Math.cos(REST[0]), opt), cy = spring(REST[1] * Math.sin(REST[0]), opt);
  const T0 = Math.atan2(0.5, 0.61);
  let last = "";
  function draw() {
    const key = cx.x.toFixed(2) + "," + cy.x.toFixed(2);
    if (key === last) return;
    last = key;
    const x = cx.x, y = cy.x, L = lineOf(x, y), rd = L.rd;
    drum.setAttribute("d", poly(hull(disc(-FX, rd).concat(disc(FX, rd)))));
    let w = "";
    for (const wx of [-3.6, 0, 3.6]) {
      const pts = [];
      for (let i = 0; i <= 12; i++) { const t = T0 - 1.3 + (i / 12) * 2.6; pts.push(P(wx, (rd - 0.8) * Math.cos(t), ZR + (rd - 0.8) * Math.sin(t))); }
      w += open(pts);
    }
    wind.setAttribute("d", w);
    // the line: the stretch still inside the flanges is painted before the near one
    const pts = [];
    let split = 0;
    for (let i = 0; i <= 40; i++) {
      const p = L.at(i / 40);
      if (!split && p[1] * p[1] + (p[2] - ZR) ** 2 > (RF + 2) ** 2) split = i;
      pts.push(P(...p));
    }
    inner.setAttribute("d", open(pts.slice(0, split + 1)));
    outer.setAttribute("d", open(pts.slice(split)));
    // the chip: a triangle lying on the water, its point toward the reel
    const { dx, dy } = L, nx = -dy, ny = dx;
    const V = [[x + dx * 8, y + dy * 8], [x - dx * 9 + nx * 12, y - dy * 9 + ny * 12], [x - dx * 9 - nx * 12, y - dy * 9 - ny * 12]];
    const G = [(V[0][0] + V[1][0] + V[2][0]) / 3, (V[0][1] + V[1][1] + V[2][1]) / 3];
    const shrink = (f) => V.map((v) => [G[0] + (v[0] - G[0]) * f, G[1] + (v[1] - G[1]) * f]);
    const F = fillet(V, [1.5, 2.5, 2.5]), I = fillet(shrink(0.72), [1, 1.6, 1.6]);
    put(chip, {
      sil: poly(hull(F.map((q) => P(q[0], q[1], 0)).concat(F.map((q) => P(q[0], q[1], 1.8))))),
      crease: poly(I.map((q) => P(q[0], q[1], 1.8))),
    });
    const q = P(L.Q[0], L.Q[1], 0.6);
    bridle.setAttribute("d", shrink(0.86).map((v) => seg(q, P(v[0], v[1], 1.8))).join(""));
    while (knots.length < L.knots.length) knots.push(flatDot(kg, C, 1.3, "dot m"));
    while (knots.length > L.knots.length) knots.pop().remove();
    L.knots.forEach((p, i) => place(knots[i], P(...p)));
  }

  const B = register(stage, (dt) => { const a = stepS(cx, dt), b = stepS(cy, dt); draw(); return a || b; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const [a, r] = over ?? REST;
    cx.t = r * Math.cos(a); cy.t = r * Math.sin(a);
    read.textContent = over ? lineOf(cx.t, cy.t).knots.length + " kn" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y), a = Math.atan2(y, x);
      over = r < 12 || r > R1 + 40 || a < A0 - 0.6 || a > A1 + 0.6 ? null : [clamp(a, A0, A1), clamp(r, R0, R1)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { cx.k = cy.k = 100 * v; cx.c = cy.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "chiplog",
  means: "A ship's chip log: the chip drifts toward the pointer, line pays out from the reel and the knots run out are counted.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[104, 228], [266, 289], [190, 262], null],
  mount,
});
