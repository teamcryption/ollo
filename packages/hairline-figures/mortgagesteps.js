/**
 * Mortgage: five stacks of coins standing as steps up to a house on its
 * plinth. The pointer picks a step: its coins rise apart, the steps beside it
 * less, spreading out from the pointer, and the top coin is bright. At rest
 * the steps climb and the house's roof is bright. The slider is how far apart
 * the coins rise.
 *
 * The pattern: one discrete choice along a row, staggered by distance; the hit
 * is the nearest step's rest centre by screen x.
 */
const {
  Cam, circ, facing, fillet, fit, hull, poly, prism, proj, rings, seg, tween, tset, tval, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 12, H = 3.6, COUNT = [2, 4, 6, 8, 10], YS = [66, 40, 14, -12, -38], HY = -76, HT = 43, FALL = [1, 0.5, 0.18, 0, 0, 0];
const shift = (i, j) => [Math.sin(i * 5 + j * 2.4) * 0.9, Math.cos(i * 3 + j * 1.9) * 0.9];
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

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, 1.72);
  fit(C, [[-24, -102, -6], [24, -102, -6], [24, 84, -6], [-24, 84, -6], [0, HY, HT + 46]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), W = at(0, HY), z = HT;
  body(g, P, 6).of(boxF(at(0, 0), -24, -102, 24, 84, -6, 0));
  // the house, the top step: plinth, walls, chimney, roof, door and windows
  const px = rings(-20, HY - 22, 20, HY + 20, 4, 1.4);
  put(solid(g), prism(P, front, px[0], px[1], 0, HT));
  const home = mk("g", {}, g);
  body(home, P).of(boxF(W, -14, -16, 14, 14, z, z + 19, [["+x", -5, z, 2, z + 13], ["+x", -13, z + 6, -8, z + 13], ["+x", 5, z + 6, 11, z + 13], ["+y", -9, z + 6, -2, z + 13], ["+y", 2, z + 6, 9, z + 13]]));
  body(home, P, 0.8).of(boxF(W, -8, -10, -3, -5, z + 24, z + 42));
  const roof = body(home, P).of(roofF(at(0, HY - 1, Math.PI / 2), -17.5, -16.5, 17.5, 16.5, z + 19, z + 36));
  body(home, P, 0.8).of(boxF(W, 14, -6.5, 18, 3.5, z, z + 2));

  const stacks = YS.map((y, i) => ({ i, y, tw: tween(0), drawn: NaN, coins: [] }));
  for (const s of [...stacks].reverse()) {
    const grp = mk("g", {}, g), n = COUNT[s.i];
    for (let j = 0; j < n; j++) {
      const [dx, dy] = shift(s.i, j), mv = (q) => ({ ...q, u: q.u + dx, v: q.v + s.y + dy }), c = solid(grp);
      put(c, prism(P, front, circ(R, 56).map(mv), circ(R - 1.5, 56).map(mv), 0, H));
      if (j === n - 1) mk("path", { class: "nf lo", d: poly(circ(R - 5, 40).map(mv).map((q) => P(q.u, q.v, H))) }, c.g);
      s.coins.push(c);
    }
  }
  const lift = tween(0), unit = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  let homeAt = NaN, over = -1, amt = value;

  function draw(now) {
    for (const s of stacks) {
      const t = tval(s.tw, now);
      if (t === s.drawn) continue;
      s.drawn = t;
      const gap = [6, 5, 4, 3.4, 2.8][s.i] * t;
      s.coins.forEach((c, j) => c.g.setAttribute("transform", `translate(0 ${(-unit * (j * H + (j + 0.6) * gap)).toFixed(2)})`));
    }
    const h = tval(lift, now);
    if (h !== homeAt) { homeAt = h; home.setAttribute("transform", `translate(0 ${(-unit * h * 7).toFixed(2)})`); }
  }
  const B = register(stage, (_, now) => { draw(now); return !tdone(lift, now) || stacks.some((s) => !tdone(s.tw, now)); });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now();
    for (const s of stacks) {
      const d = Math.abs(s.i - over);
      tset(s.tw, over < 0 ? 0 : FALL[d] * amt, now, over < 0 ? 0 : d * 50);
      s.coins.at(-1).sil.classList.toggle("hi", s.i === over);
    }
    tset(lift, over === 5 ? amt : 0, now, 0);
    roof.sil.classList.toggle("hi", over < 0 || over === 5);
    read.textContent = over < 0 ? "rest" : `${(over + 1) * 5} years`;
    B.wake();
  }
  const xs = [...YS, HY].map((y) => P(0, y, 0)[0]);
  bag.add(pointer(stage, {
    move: (p) => {
      over = xs.reduce((b, x, i) => (Math.abs(x - p[0]) < Math.abs(xs[b] - p[0]) ? i : b), 0);
      if (Math.abs(xs[over] - p[0]) > 52) over = -1;
      retarget();
    },
    leave: () => { over = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(0); retarget();
  return { set: (v) => { amt = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "mortgagesteps",
  means: "Coin stacks as steps up to a house: point at a step and its coins rise apart, the steps beside it less.",
  rules: [1, 2, 4, 5],
  range: [0.4, 1, 1.3],
  tour: [[110, 220], [190, 180], [280, 120], null],
  mount,
});
