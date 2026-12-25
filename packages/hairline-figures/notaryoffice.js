/**
 * Law office: a two-wall office with a wall of law books, a pedestal desk
 * carrying the balance scales, a high-backed chair, an arched window and a
 * sealed certificate. The books near the pointer slide out of the wall, the
 * one under it farthest. At rest one volume stands half pulled, bright. The
 * slider is how far the books slide.
 *
 * The pattern: a falloff over a wall, one spring per book; the hit is on the
 * plane of the resting spines.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, prism, proj, rings, rrect, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The shop's shell and its few builders. X(x), Y(y), Z(z) are the three flat planes. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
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
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  // the pointer on an upright plane: y held (walls running along x) or x held
  const on = (M, p) => { const o = M(0, 0), a = M(1, 0), b = M(0, 1), u = (p[0] - o[0]) / (a[0] - o[0]); return [u, (p[1] - o[1] - u * (a[1] - o[1])) / (b[1] - o[1])]; };
  return { on, C, P, front, g, X, Y, Z, line, rect, oval, shape, path, box, cyl, lathe };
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

const FACE = 14, SHELF = [27, 45, 63], BW = [6.6, 5.4, 7.4, 6, 6.8, 5.4, 7.2], TALL = [14, 15.2, 12.6, 14.6, 13.6, 15, 13];

function mount({ stage, svg, read }, value) {
  const S = 1.8, { on, P, front, g, X, Y, line, rect, oval, path, box, cyl, lathe } = kit(svg, S, 112, 98, 86);

  // the left wall: an arched window and the certificate with its seal
  const arch = (m) => [...Array.from({ length: 17 }, (_, i) => { const t = Math.PI - (i / 16) * Math.PI; return [74 + (14 - m) * Math.cos(t), 56 + (14 - m) * Math.sin(t)]; }), [88 - m, 24 + m], [60 + m, 24 + m]];
  line(g, poly(arch(0).map((q) => X(0)(q[0], q[1]))), "sil");
  line(g, poly(arch(2.4).map((q) => X(0)(q[0], q[1]))) + seg(X(0)(74, 27), X(0)(74, 67)) + seg(X(0)(63, 40), X(0)(85, 40)) + seg(X(0)(63, 55), X(0)(85, 55)));
  box(g, 0, 57, 5, 91, 21, 24, 1, 0.6);
  line(g, rect(X(0), 22, 40, 46, 70, 1.4), "sil");
  line(g, rect(X(0), 25, 43, 43, 67) + seg(X(0)(29, 62), X(0)(39, 62)) + seg(X(0)(28, 58), X(0)(40, 58)) + seg(X(0)(28, 54.5), X(0)(40, 54.5)));
  line(g, oval(X(0), 37, 48.5, 2.6), "");

  // the bookcase: cupboards below, three open shelves above
  box(g, 24, 0, 106, FACE, 0, 80, 1.6, 1);
  for (const x of [27, 46.3, 65.6, 85]) line(g, rect(Y(FACE), x, 3, x + 18, 22) + oval(Y(FACE), x + 15, 13, 0.9));
  for (const z of SHELF) line(g, rect(Y(FACE), 27, z, 103, z + 16, 0.8));

  const parts = [];
  SHELF.forEach((z, r) => {
    let x = 28;
    for (let k = 0; k < 13; k++) {
      const n = (k * (r + 2) + r * 3) % 7, w = BW[n], h = TALL[n], x0 = x;
      x += w + 0.4;
      if (x > 103.4) break;
      const b = mk("g", {}, g), s = solid(b), marks = line(b, "");
      const fav = r === 1 && k === 5;
      parts.push({
        at: [x0 + w / 2, z + h / 2], rest: fav ? 13 : [0.8, 3.5, 0.8, 1.6][(k + r) % 4], hi: [s.sil], fav,
        draw(e) {
          const f = FACE + e, [a, i] = rings(x0, FACE, x0 + w, f + 0.6, Math.min(1, e / 2), Math.min(0.6, e / 3));
          put(s, prism(P, front, a, i, z + 0.4, z + h));
          const M = Y(f + 0.6), bar = (v) => seg(M(x0 + 0.9, z + v), M(x0 + w - 0.9, z + v));
          marks.setAttribute("d", bar(2.6) + bar(h - 2.4) + rect(M, x0 + 1.5, z + h - 7.6, x0 + w - 1.5, z + h - 4, 0.5));
        },
      });
    }
  });

  // the high-backed chair behind the desk
  box(g, 44, 28, 64, 33, 12, 48, 3, 1);
  line(g, rect(Y(33), 47, 24, 61, 45, 2));
  box(g, 43, 33, 65, 46, 12, 17, 2.4, 1);

  // the desk: two pedestals and a broad top
  for (const x of [27, 69]) {
    box(g, x, 53, x + 20, 77, 0, 24, 1.4);
    for (const z of [3, 10, 17]) line(g, rect(Y(77), x + 2.5, z, x + 17.5, z + 5.4, 0.8) + seg(Y(77)(x + 8, z + 2.8), Y(77)(x + 12, z + 2.8)));
  }
  box(g, 23, 49, 93, 81, 24, 28, 2, 1.1);

  // an open ledger with its ribbon
  line(g, poly(rrect(30, 58, 52, 74, 1, 4).map((q) => P(q.u, q.v, 29.2))), "sil");
  line(g, seg(P(41, 58, 29.2), P(41, 74, 29.2)) + [62, 65.5, 69].map((y) => seg(P(32.5, y, 29.2), P(38.5, y, 29.2)) + seg(P(43.5, y, 29.2), P(49.5, y, 29.2))).join(""));

  // the balance scales
  const bx = 73, by = 65, bz = 63;
  cyl(g, bx, by, 8, 28, 31, 1);
  lathe(g, bx, by, [[4.6, 31], [1.6, 35], [1.2, 52], [2, 55], [1, bz]], 3);
  line(g, oval(Y(by), bx, bz + 2.4, 2.6), "sil");
  line(g, poly(fillet([Y(by)(bx - 18, bz - 2.4), Y(by)(bx, bz + 0.8), Y(by)(bx + 18, bz - 2.4), Y(by)(bx + 18, bz - 0.6), Y(by)(bx, bz + 3), Y(by)(bx - 18, bz - 0.6)], Array(6).fill(1), 3)), "sil");
  for (const u of [-17, 17]) {
    const c = P(bx + u, by, 41), R = 7.6 * S;
    line(g, path(Y(by), [[bx + u - 5.4, 41.6], [bx + u, bz - 2], [bx + u + 5.4, 39]]) + seg(P(bx + u, by, bz - 2), P(bx + u - 3, by + 6, 41)), "nf sil");
    line(g, poly(Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * Math.PI; return [c[0] + R * Math.cos(t), c[1] + R * 0.8 * Math.sin(t)]; }).concat(Array.from({ length: 25 }, (_, i) => { const t = Math.PI + (i / 24) * Math.PI; return [c[0] + R * Math.cos(t), c[1] + R * 0.42 * Math.sin(t)]; }))), "sil");
    line(g, open(Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * Math.PI; return [c[0] + R * Math.cos(t), c[1] + R * 0.42 * Math.sin(t)]; })));
  }

  return field({ stage, svg, read, value, parts, fav: parts.findIndex((q) => q.fav), where: (p) => on(Y(FACE), p), far: 0.3, unit: " cm", max: 29, span: 62, side: 0.62 });
}

hairline({
  name: "notaryoffice",
  means: "A law office cut open: the law book under the pointer slides out of the wall and its neighbours ease out with it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.1],
  tour: [[257, 133], [211, 83], [301, 186], null],
  mount,
});
