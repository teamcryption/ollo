/**
 * Cul-de-sac: a round close of five gabled houses on their own plots, a
 * turning circle with a tree on its island, and the road in. The pointer says
 * where on the circle the car is: it drives round on a spring, and the plots
 * rise as it passes, the nearest most. At rest the car is part way round and
 * the plots already step. The slider is how far the plots rise.
 *
 * The pattern: a continuous aim (an angle on a spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 86, RD = 33, RC = 22, RH = 60, HOUSES = [225, 170, 280, 115, 335], REST = 292, D = Math.PI / 180;
const SIZE = [[25, 27, 14, 12], [22, 24, 12, 10], [22, 24, 17, 9], [21, 25, 11, 9], [22, 23, 13, 11]];
const at = (cx, cy, a = 0) => (x, y, z) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a), z];
/** The faces of a box in the local frame T; `marks` are outlines lying on one face, by its name. The top may be inset by `i`. */
function boxF(T, x0, y0, x1, y1, z0, z1, marks = [], i = 0) {
  const q = (n, ...p) => ({ n, p: p.map((v) => T(...v)) });
  const a = [x0, y0, z0], b = [x1, y0, z0], c = [x1, y1, z0], d = [x0, y1, z0];
  const A = [x0 + i, y0 + i, z1], B = [x1 - i, y0 + i, z1], D = [x0 + i, y1 - i, z1], E = [x1 - i, y1 - i, z1];
  const fs = [q("top", A, B, E, D), q("+x", b, c, E, B), q("-x", a, d, D, A), q("+y", c, d, D, E), q("-y", a, b, B, A)];
  for (const [n, u0, v0, u1, v1] of marks) {
    const f = fs.find((g) => g.n === n), w = { "+x": x1, "-x": x0, "+y": y1, "-y": y0 }[n];
    (f.m ??= []).push([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => (n[1] === "x" ? T(w, u, v) : T(u, w, v))));
  }
  return fs;
}
/** A convex body: one silhouette, the dim creases between the faces that show (never a vertical one), the marks on them. */
function body(par, P, r = 1.2) {
  const g = mk("g", {}, par), sil = mk("path", { class: "sil" }, g), cr = mk("path", { class: "nf lo" }, g), mark = mk("path", { class: "nf" }, g);
  const draw = (faces) => {
    const all = faces.flatMap((f) => f.p), mid = [0, 1, 2].map((j) => all.reduce((s, q) => s + q[j], 0) / all.length);
    const h = hull(all.map((q) => P(...q))), seen = new Map(), lines = [], marks = [];
    for (const { p, m } of faces) {
      const [u, v] = [1, 2].map((j) => p[j].map((c, t) => c - p[0][t]));
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const out = Math.sign(n.reduce((s, c, t) => s + c * (p[0][t] - mid[t]), 0));
      if (out * (n[0] * 0.612 + n[1] * 0.612 + n[2] * 0.5) <= 1e-6) continue;
      for (const o of m ?? []) marks.push(poly(o.map((q) => P(...q))));
      p.forEach((s, j) => {
        const e = p[(j + 1) % p.length], k = [s, e].map((q) => q.map((c) => c.toFixed(1)).join()).sort().join("|");
        if (seen.has(k) && Math.hypot(s[0] - e[0], s[1] - e[1]) > 2) lines.push(seg(P(...s), P(...e)));
        seen.set(k, 1);
      });
    }
    sil.setAttribute("d", poly(fillet(h, h.map(() => r))));
    cr.setAttribute("d", lines.join("")); mark.setAttribute("d", marks.join(""));
  };
  return { g, sil, draw, of: (faces) => { draw(faces); return { g, sil }; } };
}
/** The faces of a gable roof, its ridge along the local x. */
function roofF(T, x0, y0, x1, y1, z0, z1) {
  const m = (y0 + y1) / 2, q = (...p) => ({ p: p.map((v) => T(...v)) });
  const a = [x0, y0, z0], b = [x1, y0, z0], c = [x1, y1, z0], d = [x0, y1, z0], e = [x0, m, z1], f = [x1, m, z1];
  return [q(a, b, f, e), q(d, c, f, e), q(b, c, f), q(a, d, e)];
}
const turn = (ring, a, x, y) => ring.map((q) => {
  const c = Math.cos(a), s = Math.sin(a);
  return { u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c };
});
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 1.8, C = Cam(45, 0.5, S);
  fit(C, [...circ(RB, 24).map((q) => [q.u, q.v, -6]), [-42, -42, 52]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RB, 96), circ(RB - 1.8, 96), -6, 0));
  // the road: a keyhole, its stem running to the near edge
  const key = [], on = (a, r) => P(r * Math.cos(a * D), r * Math.sin(a * D), 0), w = 10.5 / Math.SQRT2;
  for (let a = 66; a <= 384; a += 6) key.push(on(a, RD));
  key.push(P(59 + w, 59 - w, 0), P(59 - w, 59 + w, 0));
  mk("path", { class: "nf", d: poly(fillet(key, key.map((_, i) => (i === 0 || i === 53 ? 3 : 0.5)))) }, g);
  mk("path", { class: "nf lo", d: [30, 39, 48].map((t) => seg(P(t, t, 0), P(t + 4, t + 4, 0))).join("") }, g);
  const tree = (par, x, y, z, h, r) => {
    mk("path", { class: "nf sil", d: seg(P(x, y, z), P(x, y, z + h)) }, par);
    const c = P(x, y, z + h + r * 0.7);
    mk("ellipse", { class: "sil", cx: c[0], cy: c[1], rx: r * S, ry: r * S * 1.15 }, par);
  };
  for (const [a, r] of [[252, 72], [198, 72]]) tree(g, r * Math.cos(a * D), r * Math.sin(a * D), 0, 8, 6);

  const plots = HOUSES.map((deg, k) => {
    const a = deg * D, x = RH * Math.cos(a), y = RH * Math.sin(a), T = at(x, y, a + Math.PI), [w0, d0, h, rh] = SIZE[k];
    const grp = mk("g", {}, g), [pr, pi] = rings(-19, -17, 18, 17, 5, 1.2), pad = solid(grp), top = mk("g", {}, grp);
    const X = w0 / 2, Y = d0 / 2, row = (n, e) => [-e * 0.5, e * 0.5].map((u) => [n, u - 2.6, h * 0.4, u + 2.6, h * 0.78]);
    mk("path", { class: "nf lo", d: [-2.5, 2.5].map((u) => seg(P(...T(X, u, 0)), P(...T(18, u, 0)))).join("") }, top);
    body(top, P).of(boxF(T, -X, -Y, X, Y, 0, h, [["+x", -2.4, 0, 2.4, h * 0.66], ...row("+x", d0 * 0.62), ...row("-x", d0 * 0.5), ...row("+y", w0 * 0.5), ...row("-y", w0 * 0.5)]));
    if (k % 2) body(top, P).of(roofF(T, -X - 1.8, -Y - 1.8, X + 1.8, Y + 1.8, h, h + rh));
    else body(top, P).of(roofF(at(x, y, a + Math.PI * 1.5), -Y - 1.8, -X - 1.8, Y + 1.8, X + 1.8, h, h + rh));
    return { a, pad, top, pr: turn(pr, a + Math.PI, x, y), pi: turn(pi, a + Math.PI, x, y), sp: spring(2), drawn: NaN };
  });
  put(solid(g), prism(P, front, circ(10, 48), circ(8.8, 48), 0, 2));
  const isle = mk("g", {}, g), car = mk("g", {}, g);
  tree(isle, 0, 0, 2, 9, 8);
  const low = body(car, P, 2), cab = body(car, P, 1.6);
  for (const [a, r] of [[82, 66], [8, 66], [66, 70], [24, 70]]) tree(g, r * Math.cos(a * D), r * Math.sin(a * D), 0, 4, 4);
  low.sil.classList.add("hi"); cab.sil.classList.add("hi");
  const ang = spring(REST * D);
  let drawn = NaN, over = null, amt = value;

  function draw() {
    for (const p of plots) {
      if (Math.abs(p.sp.x - p.drawn) < 0.01) continue;
      p.drawn = p.sp.x;
      put(p.pad, prism(P, front, p.pr, p.pi, 0, p.sp.x));
      p.top.setAttribute("transform", `translate(0 ${(P(0, 0, p.sp.x)[1] - P(0, 0, 0)[1]).toFixed(2)})`);
    }
    if (Math.abs(ang.x - drawn) < 1e-4) return;
    drawn = ang.x;
    const T = at(RC * Math.cos(drawn), RC * Math.sin(drawn), drawn + Math.PI / 2);
    low.draw(boxF(T, -8.5, -4.4, 8.5, 4.4, 1, 5.4));
    cab.draw(boxF(T, -6, -3.8, 4, 3.8, 5.4, 9.4, [], 1.3));
    const behind = Math.cos(drawn) + Math.sin(drawn) < 0;
    if (behind !== (car.nextSibling === isle)) { if (behind) isle.before(car); else isle.after(car); }
  }
  const B = register(stage, (dt) => {
    let m = stepS(ang, dt);
    for (const p of plots) if (stepS(p.sp, dt)) m = true;
    draw();
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    const a = over ?? REST * D;
    ang.t += wrap(a - ang.t);
    for (const p of plots) p.sp.t = 2 + amt * 17 * Math.exp(-((wrap(a - p.a) / (44 * D)) ** 2));
    read.textContent = over === null ? "rest" : `${Math.round(((a / D) + 360) % 360)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y); over = r > RB + 22 ? null : r < 3 ? over : Math.atan2(y, x); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amt = clamp(v, 0, 1.3); retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "culdesac",
  means: "A cul-de-sac of five houses: the car drives round the turning circle to the pointer, and the plots it passes rise.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.3],
  tour: [[108, 142], [200, 90], [205, 215], null],
  mount,
});
