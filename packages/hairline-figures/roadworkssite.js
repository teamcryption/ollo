/**
 * Roadworks: a length of street between kerbs, fresh asphalt tipped along it
 * in uneven heaps, cones down the near side, a striped barrier across the end
 * and a tandem roller. The pointer says how far the roller has come: it drives
 * there on a spring and what it has passed lies flat. At rest it is part way.
 * The slider is how high the asphalt stands before it is rolled.
 *
 * The pattern: a continuous place along one axis; the hit is on the road's
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 82, N = 13, STEP = 10.6, X0 = -70, FLAT = 1.4, REST = -14;
const RAW = [5, 7, 4.5, 8, 6, 9, 5.5, 8.5, 6.5, 10, 7, 9, 5.5];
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

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, 1.72);
  fit(C, [[-L, -36, -6], [L, -36, -6], [L, 36, -6], [-L, 36, -6], [-50, -14, 50]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), W = at(0, 0);
  body(g, P, 4).of(boxF(W, -L, -36, L, 36, -6, 0));
  body(g, P, 1.5).of(boxF(W, -L + 1, -35, L - 1, -23, 0, 3));
  mk("path", { class: "nf lo", d: [-54, -27, 0, 27, 54].map((x) => seg(P(x, -35, 3), P(x, -23, 3))).join("") }, g);
  const layer = mk("g", {}, g);
  const bands = RAW.map((raw, i) => {
    const x = X0 + i * STEP, [r, n] = rings(x, -20, x + STEP, 20, 3.5, 1.3);
    return { x: x + STEP / 2, raw, r, n, s: solid(layer), drawn: NaN };
  });
  // the roller, in its own frame: two drums, the body over them, the posts and the canopy
  const car = mk("g", {}, layer), drum = () => ({ s: mk("path", { class: "sil" }, car), f: mk("path", { class: "nf" }, car) });
  const d0 = drum(), d1 = drum(), chassis = body(car, P, 2.5), seat = body(car, P, 1.4), wheel = mk("path", { class: "nf" }, car), posts = mk("path", { class: "nf sil" }, car), roof = body(car, P, 2);

  body(g, P, 1.5).of(boxF(W, -L + 1, 24, L - 1, 35, 0, 3));
  for (const x of [-64, -32, 0, 32, 64]) {
    const y = 29.5, c = (r, h) => circ(r, 20).map((q) => P(x + q.u, y + q.v, 3 + h));
    put(solid(g), prism(P, front, rings(x - 5, y - 5, x + 5, y + 5, 1.5, 0.6)[0], null, 3, 4.4));
    mk("path", { class: "sil", d: poly(hull(c(3.8, 1.4).concat(c(0.9, 15)))) }, g);
    // the near halves of its two bands
    for (const [r, h] of [[2.75, 6], [1.9, 10]]) { const q = c(r, h); mk("path", { class: "nf", d: open(q.slice(-3).concat(q.slice(0, 8))) }, g); }
  }
  // the barrier across the end: two feet, two posts, a striped board
  for (const y of [-15, 15]) { body(g, P, 1).of(boxF(W, 70, y - 2, 81, y + 2, 0, 2.5)); body(g, P, 0.6).of(boxF(W, 74.5, y - 1.2, 77, y + 1.2, 2.5, 12)); }
  body(g, P, 1).of(boxF(W, 74, -21, 77.5, 21, 11, 20));
  mk("path", { class: "nf", d: [-18, -10, -2, 6, 14].map((y) => seg(P(77.5, y, 11.5), P(77.5, y + 4, 19.5))).join("") }, g);

  const sp = spring(REST);
  let drawn = NaN, over = null, amt = value, slot = -1;
  const cyl = (d, x) => {
    const r = 10, e = (y, q) => circ(q, 40).map((o) => P(x + o.u, y, FLAT + r + o.v));
    d.s.setAttribute("d", poly(hull(e(-15, r).concat(e(15, r)))));
    d.f.setAttribute("d", poly(e(15, r - 1.6)) + poly(e(15, 2.4)));
  };
  function draw(force) {
    const X = sp.x;
    if (!force && Math.abs(X - drawn) < 0.02) return;
    drawn = X;
    for (const b of bands) {
      const z = lerp(FLAT, Math.max(FLAT + 0.6, b.raw * amt), clamp((b.x - X - 17) / 9, 0, 1));
      if (!(Math.abs(z - b.drawn) < 0.01)) { b.drawn = z; put(b.s, prism(P, front, b.r, b.n, 0, z)); }
    }
    cyl(d0, X - 15); cyl(d1, X + 15);
    const T = at(X, 0);
    chassis.draw(boxF(T, -23, -11.5, 23, 11.5, 16, 27, [["+y", -18, 19, -6, 24], ["+x", -8, 19, 8, 24]], 0.8));
    seat.draw(boxF(T, -9, -5, -2, 5, 27, 35, [], 0.6));
    wheel.setAttribute("d", seg(P(X + 8, 0, 27), P(X + 5, 0, 35)) + poly(circ(3.4, 20).map((q) => P(X + 5 + q.u, q.v, 35))));
    posts.setAttribute("d", [[-12, -9], [12, -9], [-12, 9], [12, 9]].map(([x, y]) => seg(P(X + x, y, 27), P(X + x, y, 46))).join(""));
    roof.draw(boxF(T, -16, -12.5, 16, 12.5, 46, 49.5, [], 0.6));
    const k = bands.filter((b) => b.x < X + 20).length;
    if (k !== slot) { slot = k; if (k < N) bands[k].s.g.before(car); else layer.append(car); }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(false); return m; });
  bag.add(B.unregister);
  for (const b of [chassis, roof]) b.sil.classList.add("hi");

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over === null ? "rest" : `${Math.round((sp.t + 50) / 2)} m`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 12); over = Math.abs(y) > 75 || Math.abs(x) > L + 25 ? null : clamp(x, -50, 42); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(true); retarget();
  return { set: (v) => { amt = v; draw(true); retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "roadworkssite",
  means: "Roadworks: the roller drives to the pointer, and the heaped asphalt lies flat behind it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.3],
  tour: [[110, 130], [250, 200], [180, 165], null],
  mount,
});
