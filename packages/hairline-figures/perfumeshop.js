/**
 * Perfume shop: a two-wall shop with a round three-tier island of bottles, a
 * tall arched mirror, and a giant atomiser in a niche. The bottles near the
 * pointer rise from the tiers on their plinths, the one under it highest. At
 * rest the great bottle on top stands a little raised, bright. The slider is
 * how high the bottles rise.
 *
 * The pattern: a field of springs; the hit takes the bottle whose resting
 * middle is nearest on screen.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect,
  seg, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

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

const CX = 63, CY = 60, TIER = [[42, 0, 9], [27.5, 9, 22], [13.5, 22, 35]];

function mount({ stage, svg, read }, value) {
  const S = 1.72, { P, g, X, Y, line, rect, oval, box, cyl, lathe } = kit(svg, S, 112, 108, 92);
  const arch = (M, u0, u1, v0, v1, m) => { const r = (u1 - u0) / 2 - m, c = (u0 + u1) / 2; return poly(Array.from({ length: 21 }, (_, i) => { const t = Math.PI - (i / 20) * Math.PI; return M(c + r * Math.cos(t), v1 - (u1 - u0) / 2 + r * Math.sin(t)); }).concat([M(u1 - m, v0 + m), M(u0 + m, v0 + m)])); };

  // the mirror on the left wall, with its glints
  line(g, arch(X(0), 30, 66, 14, 84, 0), "sil");
  line(g, arch(X(0), 30, 66, 14, 84, 3), "");
  line(g, seg(X(0)(40, 46), X(0)(54, 66)) + seg(X(0)(45, 43), X(0)(58, 61.5)) + seg(X(0)(41, 28), X(0)(47, 36.5)));
  for (const z of [32, 60]) for (const y of [22, 74]) {
    line(g, oval(X(0), y, z, 3, 4), "sil");
    const p = X(2)(y, z + 1);
    line(g, poly(circ(3.4 * S, 20).map((q) => [p[0] + q.u, p[1] + q.v])), "sil");
  }

  // the niche on the right wall and the great atomiser on its shelf
  line(g, arch(Y(0), 36, 90, 30, 84, 0), "sil");
  line(g, arch(Y(0), 36, 90, 30, 84, 2));
  box(g, 32, 0, 94, 18, 26, 30, 1.6, 0.9);
  lathe(g, 62, 9, [[8, 30], [13, 36], [13, 46], [5, 54], [3.4, 57]], 8);
  cyl(g, 62, 9, 4.2, 57, 62, 0.9);
  { const n = P(62, 9, 59.6), b = P(82, 9, 44);
    line(g, open(Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [n[0] + 4 * S + (b[0] - n[0] - 4 * S) * t, n[1] + (b[1] - n[1]) * t * t - 8 * Math.sin(t * Math.PI)]; })), "nf sil");
    line(g, poly(circ(1, 28).map((q) => [b[0] + q.u * 5 * S, b[1] + 6 * S + q.v * 6.4 * S])), "sil");
    line(g, open([[b[0] - 4.2 * S, b[1] + 3.4 * S], [b[0], b[1] + 4.6 * S], [b[0] + 4.2 * S, b[1] + 3.4 * S]])); }
  { const c = P(62, 9, 41); line(g, open(Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * Math.PI; return [c[0] + 12 * S * Math.cos(t), c[1] + 3.4 * S * Math.sin(t)]; }))); }

  // the bottles: square, round-shouldered, or tapering, each on a plinth that comes up with it
  const parts = [];
  const bottle = (x, y, z, kind, rest, fav) => {
    const a = mk("g", {}, g), stem = mk("g", {}, a), b = mk("g", {}, a), up = P(0, 0, 0)[1] - P(0, 0, 1)[1], k = fav ? 1.55 : 1;
    line(stem, poly(circ(4.6 * k, 24).map((q) => P(x + q.u, y + q.v, z))));
    const post = line(stem, "", "sil");
    let body;
    if (kind === 0) {
      body = box(b, x - 3.8, y - 3.8, x + 3.8, y + 3.8, z, z + 10, 1, 0.6).sil;
      line(b, rect(Y(y + 3.8), x - 2.2, z + 2.4, x + 2.2, z + 6.4, 0.4));
      cyl(b, x, y, 2, z + 10, z + 14, 0.6);
    } else if (kind === 1) {
      body = lathe(b, x, y, [[3.2 * k, z], [5 * k, z + 3 * k], [5 * k, z + 8 * k], [1.6 * k, z + 11 * k], [1.6 * k, z + 12 * k]], 5 * k);
      const p = P(x, y, z + 14 * k);
      line(b, poly(circ(2.6 * k * S, 22).map((q) => [p[0] + q.u, p[1] + q.v])), "sil");
      const c = P(x, y, z + 6 * k); line(b, open([[c[0] - 4.4 * k * S, c[1]], [c[0], c[1] + 2.4 * k], [c[0] + 4.4 * k * S, c[1]]]));
    } else {
      body = lathe(b, x, y, [[4.8, z], [2, z + 13], [1.6, z + 14]], 1.4);
      cyl(b, x, y, 2.2, z + 13.6, z + 17, 0.6);
    }
    const m = P(x, y, z + 7 * k);
    parts.push({
      at: m, rest, hi: [body], fav,
      draw(e) {
        b.setAttribute("transform", `translate(0 ${(-e * up).toFixed(2)})`);
        post.setAttribute("d", e < 0.3 ? "" : poly(hull(circ(3.1 * k, 20).flatMap((q) => [P(x + q.u, y + q.v, z), P(x + q.u, y + q.v, z + e)]))));
      },
    });
  };
  // the far bottles of a tier go before the tier above it, the near ones after, back to front
  const ring = (t, n, r, off) => Array.from({ length: n }, (_, i) => { const q = off + (i / n) * Math.PI * 2; return { x: CX + r * Math.cos(q), y: CY + r * Math.sin(q), z: TIER[t][2], i, n: t }; }).sort((p, q) => p.x + p.y - q.x - q.y);
  const low = ring(0, 12, 35, 0.262), mid = ring(1, 7, 20.6, 0.785), set = (q) => bottle(q.x, q.y, q.z, (q.i + q.n) % 3, [0, 2.5, 1, 4][(q.i * 3 + q.n) % 4], false);
  const step = (t) => cyl(g, CX, CY, TIER[t][0], TIER[t][1], TIER[t][2], 1.5), far = (q) => q.x + q.y < CX + CY;
  step(0); low.filter(far).forEach(set);
  step(1); mid.filter(far).forEach(set);
  step(2); bottle(CX, CY, TIER[2][2], 1, 6, true);
  mid.filter((q) => !far(q)).forEach(set);
  low.filter((q) => !far(q)).forEach(set);

  return field({ stage, svg, read, value, parts, fav: parts.findIndex((q) => q.fav), where: (p) => p, far: 0.25, unit: " cm", max: 19, span: 120, side: 0.8 });
}

hairline({
  name: "perfumeshop",
  means: "A perfume shop cut open: the bottle under the pointer rises from the round island, and those near it rise less.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.1],
  tour: [[159, 240], [244, 198], [201, 174], null],
  mount,
});
