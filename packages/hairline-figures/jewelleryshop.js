/**
 * Jewellery shop: a two-wall shop with a necklace cabinet, three busts on a
 * shelf, a pendant lamp and three glass cases. The lid under the pointer lifts,
 * and its neighbours with it, less and less. At rest the middle case stands
 * open, bright. The slider is how far the lids lift.
 *
 * The pattern: a falloff along a row, one spring per lid; the hit is on the
 * plane of the closed lids.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect,
  seg, unproj, spring, stepS, disposer, mk, place, pointer, put, register, solid,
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
  return { C, P, front, g, X, Y, Z, line, rect, oval, shape, path, box, cyl, lathe };
}

/** One spring per part, its target a falloff from the pointer's place on the resting parts. */
function field({ stage, svg, read, value, parts, fav, where, far, unit, max, span }) {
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
      q.s.t = w ? max * reach * clamp(1 - (d[i] - near) / span, far, 1) : q.rest;
      for (const e of q.hi) e.classList.toggle("hi", i === act);
    });
    read.textContent = w ? Math.round(parts[act].s.t) + unit : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

const CASES = [8, 41, 74], LEN = 30, Y0 = 42, DEEP = 27, BED = 15, TOP = 29, REST = [6, 72, 14];

function mount({ stage, svg, read }, value) {
  const S = 1.84, { C, P, g, X, Y, Z, line, rect, oval, shape, path, box, cyl, lathe } = kit(svg, S, 110, 98, 82);
  const loop = (M, u, v, w, h) => open(Array.from({ length: 21 }, (_, i) => { const t = i / 10 - 1; return M(u + t * w * (1 - 0.18 * t * t), v - h * (1 - t * t)); }));
  const gem = (to, M, u, v, r) => line(to, shape(M, [[u - r, v + r * 0.4], [u - r * 0.5, v + r], [u + r * 0.5, v + r], [u + r, v + r * 0.4], [u, v - r]], 0.8) + path(M, [[u - r, v + r * 0.4], [u + r, v + r * 0.4]]), "");
  const bead = (to, p, r) => place(mk("circle", { r, class: "dot m" }, to), p);

  // the necklace cabinet on one wall
  box(g, 0, 30, 5, 90, 26, 72, 1.2);
  line(g, rect(X(5), 33, 29, 87, 69), "");
  line(g, path(X(5), [[36, 64], [84, 64]]), "nf");
  [[43, 5, 18], [60, 7, 25], [77, 5, 16]].forEach(([y, w, h], k) => {
    line(g, loop(X(5), y, 64, w, h), "nf");
    gem(g, X(5), y, 64 - h - 3.4, k === 1 ? 4 : 3);
  });
  // the far wall: three busts on a deep shelf, the middle one raised
  line(g, rect(Y(0), 26, 34, 104, 76, 3));
  box(g, 25, 0, 106, 17, 31, 34);
  [38, 66, 94].forEach((x, k) => {
    const z = k === 1 ? 40 : 34;
    if (k === 1) box(g, x - 10, 2, x + 10, 16, 34, 40);
    lathe(g, x, 9, [[8, z], [9.4, z + 9], [8.4, z + 14], [3.4, z + 17], [3, z + 26], [2.4, z + 27]], 9);
    const M = (u, v) => { const q = P(x, 9, v); return [q[0] + u * S, q[1] + 3]; };
    line(g, loop(M, 0, z + 18, 4.4, 8), "nf");
    for (const u of [-2.8, 2.8]) bead(g, M(u, z + 13), 1.3);
    gem(g, M, 0, z + 7.6, 2.8);
  });

  // a pendant lamp on a bracket in the corner
  box(g, 12.6, 0, 15.4, 16, 75, 77.4, 0.8, 0.5);
  line(g, seg(P(14, 14, 75), P(14, 14, 62)), "nf sil");
  lathe(g, 14, 14, [[11, 50], [9, 57], [4, 61], [1.2, 63]], 7);

  // the three glass cases, each with a lid hung on its back edge
  const parts = CASES.map((x, k) => {
    const c0 = mk("g", {}, g), x1 = x + LEN, y1 = Y0 + DEEP, mid = x + LEN / 2, ym = Y0 + DEEP / 2;
    box(c0, x, Y0, x1, y1, 0, BED, 1.6);
    line(c0, rect(Y(y1), x + 3, 3, x1 - 3, BED - 3));
    line(c0, open([P(x, y1, TOP), P(x, Y0, TOP), P(x1, Y0, TOP)]) + seg(P(x, Y0, BED), P(x, Y0, TOP)));
    const a = mk("g", {}, c0);
    box(a, x + 3, Y0 + 3, x1 - 3, y1 - 3, BED - 1, BED, 1.6);
    if (k === 0) for (const [u, v] of [[-8, -5], [7, -4], [-1, 7]]) {
      cyl(a, mid + u, ym + v, 4.4, BED, BED + 2);
      line(a, oval(Y(ym + v), mid + u, BED + 6, 3.4), "nf sil");
      gem(a, Y(ym + v), mid + u, BED + 11, 2.6);
    } else if (k === 1) {
      const R = (r) => oval(Z(BED + 1), mid, ym, r * 1.15, r * 0.9);
      line(a, R(11.5), ""); line(a, R(8.6), "");
      for (let i = 0; i < 9; i++) { const t = (i / 9) * Math.PI * 2; bead(a, P(mid + Math.cos(t) * 11.5, ym + Math.sin(t) * 9, BED + 1), 1.6); }
      gem(a, Y(ym), mid, BED + 5, 4.6);
    } else for (const u of [-7, 7]) {
      line(a, rect(Z(BED + 1), mid + u - 2.8, Y0 + 2, mid + u + 2.8, y1 - 2, 1.6), "");
      cyl(a, mid + u, ym, 5.4, BED + 1, BED + 3, 1);
      line(a, path(Z(BED + 3), [[mid + u, ym - 3], [mid + u, ym], [mid + u + 2.2, ym]]), "nf");
    }
    line(c0, poly(fillet([P(x, Y0, TOP), P(x, y1, TOP), P(x, y1, BED), P(x1, y1, BED), P(x1, Y0, BED), P(x1, Y0, TOP)], Array(6).fill(1.5), 3)) + open([P(x, y1, TOP), P(x1, y1, TOP), P(x1, Y0, TOP)]), "nf sil");
    const lid = line(c0, "", "sil"), pane = line(c0, ""), up = P(0, 0, 0)[1] - P(0, 0, 1)[1], ring = rrect(0, 0, LEN, DEEP, 1.8, 5);
    return {
      at: [mid], rest: REST[k], hi: [lid],
      draw(deg) {
        const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), L = (w) => (u, v) => P(x + u, Y0 + v * c - w * s, TOP + v * s + w * c);
        // the tray comes up with the lid
        a.setAttribute("transform", `translate(0 ${(-up * 16 * clamp((deg - 35) / 45, 0, 1)).toFixed(2)})`);
        // past 39 degrees the lid shows its under side
        const M = L(deg < 39 ? 2.4 : 0);
        lid.setAttribute("d", poly(hull([0, 2.4].flatMap((w) => ring.map((q) => L(w)(q.u, q.v))))));
        pane.setAttribute("d", rect(M, 2.6, 2.6, LEN - 2.6, DEEP - 2.6, 1) + seg(M(8, 8), M(15, 19)) + seg(M(13, 8), M(17, 14)));
      },
    };
  });

  // two round stools for the customers
  for (const x of [34, 72]) { cyl(g, x, 86, 5.5, 0, 1.4); cyl(g, x, 86, 1.4, 1.4, 12, 0); cyl(g, x, 86, 8.5, 11, 15, 1.4); }

  return field({ stage, svg, read, value, parts, fav: 1, where: (p) => [unproj(C, p[0], p[1], TOP)[0]], far: 0.12, unit: "°", max: 82, span: 52 });
}

hairline({
  name: "jewelleryshop",
  means: "A jewellery shop cut open: the glass lid under the pointer lifts and its neighbours rise a little with it.",
  rules: [1, 3, 5, 8],
  range: [0.45, 1, 1.15],
  tour: [[110, 180], [180, 200], [240, 220], null],
  mount,
});
