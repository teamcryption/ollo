/**
 * Greengrocer: a shopfront with a glazed door, a window, a cornice and a
 * striped awning over two steps of fruit crates on the pavement. The crates
 * near the pointer tip forward on their front edges to show the fruit, the
 * one under it farthest. At rest one crate is already tipped, bright. The
 * slider is how far the crates tip.
 *
 * The pattern: a falloff over two rows, one spring per crate; the hit takes
 * each crate's own rest top, so a tipped one never hides the one behind.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect,
  seg, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The shopfront's camera and its few builders. X(x), Y(y), Z(z) are the three flat planes. */
function kit(svg, S, W, D, H) {
  const C = Cam(45, 0.5, S);
  fit(C, [[0, D, -4], [W, 0, -4], [W, D, -4], [0, 0, H], [0, 30, H], [W, 0, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
  const shape = (M, pts, r = 2) => poly(fillet(pts.map((q) => M(q[0], q[1])), pts.map(() => r), 5));
  const path = (M, pts) => open(pts.map((q) => M(q[0], q[1])));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a turned solid from its profile, [radius, height] from the foot up
  const lathe = (p, x, y, prof, r = 4) => {
    const c = P(x, y, 0), k = c[1] - P(x, y, 1)[1], f = prof[0], n = prof.length;
    const side = fillet(prof.map(([a, z]) => [c[0] + a * S, c[1] - z * k]).concat(prof.map(([a, z]) => [c[0] - a * S, c[1] - z * k]).reverse()),
      Array.from({ length: 2 * n }, (_, i) => (i === 0 || i === 2 * n - 1 ? 0 : r)), 6);
    const foot = Array.from({ length: 13 }, (_, i) => { const a = Math.PI - (i / 12) * Math.PI; return [c[0] + f[0] * S * Math.cos(a), c[1] - f[1] * k + f[0] * S * 0.5 * Math.sin(a)]; });
    return line(p, poly(side.concat(foot)), "sil");
  };
  return { C, P, front, g, X, Y, Z, line, rect, oval, shape, path, box, cyl, lathe };
}

/** One spring per part, its target a falloff from the pointer's place on the resting parts. */
function field({ stage, svg, read, value, parts, fav, where, far, unit, max, span, per = 1, side = 1 }) {
  const bag = disposer();
  let reach = value, last = null;
  for (const q of parts) q.s = spring(q.rest);
  const B = register(stage, (dt) => {
    let m = false;
    for (const q of parts) {
      if (stepS(q.s, dt)) m = true;
      if (q.s.x !== q.was) q.draw((q.was = q.s.x));
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    last = p;
    const w = p && where(p), d = parts.map((q) => (w ? Math.hypot(...q.at.map((v, i) => v - w[i])) : 0));
    const near = Math.min(...d), act = w ? d.indexOf(near) : fav;
    parts.forEach((q, i) => {
      q.s.t = w ? max * reach * (i === act ? 1 : clamp(side * (1 - (d[i] - near) / span), far, 1)) : q.rest;
      for (const e of q.hi) e.classList.toggle("hi", i === act);
    });
    read.textContent = w ? Math.round(parts[act].s.t * per) + unit : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

const FRONT = 30, CW = 21, CD = 19, CH = 8, ROWS = [[70, 8], [50, 24]];
// the fruit in each column: how many across and deep, and the size
const FRUIT = [[3, 3, 3], [2, 2, 4.6], [4, 3, 2.4], [3, 2, 3.5], [2, 2, 4.4], [3, 3, 2.9], [3, 2, 3.4], [4, 3, 2.4]];

function mount({ stage, svg, read }, value) {
  const S = 1.72, W = 124, D = 80, H = 98, { P, g, X, Y, line, rect, box, cyl } = kit(svg, S, W, D, H);
  const F = Y(FRONT);

  // the pavement, the shop and its cornice
  box(g, 0, 0, W, D, -4, 0, 3, 1.4);
  box(g, 2, 2, W - 2, FRONT, 0, H - 5, 1.6, 1);
  box(g, 0, 0, W, FRONT + 3, H - 5, H, 1.6, 1);
  line(g, rect(F, 8, 81, W - 8, 90, 1.4));
  // the side wall's window
  line(g, rect(X(W - 2), 8, 34, 24, 66), "sil");
  line(g, rect(X(W - 2), 10, 36, 22, 64) + seg(X(W - 2)(16, 36), X(W - 2)(16, 64)) + seg(X(W - 2)(10, 50), X(W - 2)(22, 50)));
  // the shop window and the door with its step
  line(g, rect(F, 7, 22, 90, 74), "sil");
  line(g, rect(F, 9, 24, 88, 72) + seg(F(35, 24), F(35, 72)) + seg(F(62, 24), F(62, 72)));
  box(g, 95, FRONT, 119, FRONT + 8, 0, 3, 1, 0.6);
  line(g, rect(F, 97, 3, 117, 76), "sil");
  line(g, rect(F, 100, 24, 114, 60) + rect(F, 100, 64, 114, 73) + rect(F, 100, 8, 114, 20) + seg(F(100, 42), F(114, 42)));
  line(g, seg(P(114.6, FRONT + 1.4, 34), P(114.6, FRONT + 1.4, 46)), "nf sil");
  // two steps of crates, the back one first
  const parts = [];
  for (const r of [1, 0]) {
    const [yf, z] = ROWS[r];
    box(g, 3, yf - CD - 1, 93, yf, 0, z, 1.2, 0.8);
    line(g, [0.36, 0.68].map((q) => seg(Y(yf)(6, z * q), Y(yf)(90, z * q))).join(""));
    for (let c = 0; c < 4; c++) {
      const x = 5 + c * 22, a = mk("g", {}, g), sil = line(a, "", "sil"), rim = line(a, ""), slat = line(a, ""), [nu, nv, R] = FRUIT[c + r * 4];
      const fruit = [];
      for (let j = nv - 1; j >= 0; j--) for (let i = 0; i < nu; i++) fruit.push({ u: 1.6 + (i + 0.5) * ((CW - 3.2) / nu), v: 1.6 + (j + 0.5) * ((CD - 3.2) / nv), el: line(a, poly(circ(R * S, 18).map((q) => [q.u, q.v])), "sil") });
      const ring = rrect(0, 0, CW, CD, 1.4, 4), inner = rrect(1.2, 1.2, CW - 1.2, CD - 1.2, 1, 4), fav = r === 0 && c === 2;
      parts.push({
        at: [x + CW / 2, yf - CD / 2], z: z + CH + 3, rest: fav ? 36 : [9, 14, 8, 12][(c + r) % 4], hi: [sil], fav,
        draw(deg) {
          const t = (deg * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t);
          const L = (u, v, w) => P(x + u, yf - v * co + w * si, z + v * si + w * co);
          sil.setAttribute("d", poly(hull(ring.flatMap((q) => [L(q.u, q.v, 0), L(q.u, q.v, CH)]))));
          rim.setAttribute("d", poly(inner.map((q) => L(q.u, q.v, CH))));
          slat.setAttribute("d", seg(L(1.4, 0, CH * 0.5), L(CW - 1.4, 0, CH * 0.5)) + seg(L(CW, 1.4, CH * 0.5), L(CW, CD - 1.4, CH * 0.5)));
          for (const f of fruit) { const p = L(f.u, f.v, CH - 0.5 + R * 0.35); f.el.setAttribute("transform", `translate(${p[0].toFixed(2)} ${p[1].toFixed(2)})`); }
        },
      });
    }
  }

  // a melon basket by the door
  cyl(g, 109, 62, 9, 0, 13, 1.2);
  for (const [u, v, z] of [[-3, -3, 15], [4, -2, 15], [0, 4, 15.5]]) { const p = P(109 + u, 62 + v, z); line(g, poly(circ(4.4 * S, 24).map((q) => [p[0] + q.u, p[1] + q.v])), "sil"); }

  // the awning: a striped slope with a scalloped hem
  const A = (x, t) => P(x, FRONT + 30 * t, 80 - 15 * t), N = 11, w = 88 / N, hem = (k) => Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * Math.PI, p = A(4 + k * w + (w / 2) * (1 - Math.cos(t)), 1); return [p[0], p[1] + (3 + 3.4 * Math.sin(t)) * S * 0.87]; });
  line(g, poly([A(4, 0), A(92, 0), A(92, 1)].concat(Array.from({ length: N }, (_, k) => hem(N - 1 - k).reverse()).flat(), [A(4, 1)])), "sil");
  line(g, seg(A(4, 1), A(92, 1)) + Array.from({ length: N - 1 }, (_, k) => seg(A(4 + (k + 1) * w, 0), A(4 + (k + 1) * w, 1))).join("") + Array.from({ length: 5 }, (_, k) => [0.33, 0.67].map((q) => seg(A(4 + (2 * k + 1 + q) * w, 0), A(4 + (2 * k + 1 + q) * w, 1))).join("")).join(""));

  // the crate whose resting middle is nearest on screen
  const mid = parts.map((q) => P(q.at[0], q.at[1], q.z));
  const where = (p) => parts[mid.reduce((b, m, i) => (Math.hypot(m[0] - p[0], m[1] - p[1]) < Math.hypot(mid[b][0] - p[0], mid[b][1] - p[1]) ? i : b), 0)].at;
  return field({ stage, svg, read, value, parts, fav: parts.findIndex((q) => q.fav), where, far: 0.3, unit: " kg", max: 62, span: 60, per: 0.2, side: 0.85 });
}

hairline({
  name: "grocerystore",
  means: "A greengrocer's shopfront: the fruit crate under the pointer tips forward under the awning, its neighbours less.",
  rules: [1, 3, 5, 6],
  range: [0.4, 1, 1.1],
  tour: [[145, 201], [143, 152], [199, 228], null],
  mount,
});
