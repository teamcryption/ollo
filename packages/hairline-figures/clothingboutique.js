/**
 * Clothing boutique: a two-wall shop with a rail of clothes, an arched mirror,
 * a fitting cubicle with its curtain, folded jumpers and a dressed mannequin.
 * The garments slide apart to show the one under the pointer. At rest there is
 * a gap by the middle dress, bright. The slider is how wide the gap is.
 *
 * The pattern: a discrete choice, staggered tweens along a row; the hit is on
 * the resting places along the rail.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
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
  // a flat outline given a thickness: each edge from the near copy or the far one, by the side it faces
  const slab = (Mn, Mf, pts, r = 2) => {
    const at = (M) => fillet(pts.map((q) => M(q[0], q[1])), pts.map(() => r), 4);
    const a = at(Mn), b = at(Mf), v = [a[0][0] - b[0][0], a[0][1] - b[0][1]];
    const area = a.reduce((s, q, i) => { const n = a[(i + 1) % a.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0);
    let crease = "";
    const out = a.flatMap((q, i) => {
      const j = (i + 1) % a.length, n = ((a[j][1] - q[1]) * v[0] - (a[j][0] - q[0]) * v[1]) * Math.sign(area);
      if (n > 0) return [q, a[j]];
      crease += seg(q, a[j]);
      return [b[i], b[j]];
    });
    return { sil: poly(out), crease };
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  // the pointer on a wall plane: [y, z] on x = x, or [x, z] on y = y
  const o = P(0, 0, 0), kx = P(1, 0, 0)[0] - o[0], ky = P(1, 0, 0)[1] - o[1], kz = o[1] - P(0, 0, 1)[1];
  const onY = (p, y) => { const x = y + (p[0] - o[0]) / kx; return [x, (o[1] + (x + y) * ky - p[1]) / kz]; };
  return { C, P, front, g, X, Y, Z, line, rect, oval, shape, path, box, cyl, lathe, slab, onY };
}

const RAIL = 64, RY = 21, X0 = 13, X1 = 100, TIGHT = 4.6, FAV = 4;
const REST = [13, 22, 31, 40, 49, 67, 77, 86, 96];
/** Half outlines, from the collar round to the hem, as [half width, drop from the rail]. */
const CUT = {
  dress: [[3, -5], [8, -6], [6.4, -14], [5.4, -21], [13, -45]],
  shirt: [[4, -5], [9, -7], [14.5, -20], [10.5, -22], [8.4, -16], [8.6, -34]],
  coat: [[4, -5], [10, -7], [13.6, -32], [9.8, -32], [9, -18], [11, -49]],
  skirt: [[6.5, -7], [7, -11], [13, -38]],
};
const ROW = ["coat", "shirt", "dress", "shirt", "dress", "coat", "skirt", "shirt", "dress"];
/** Where the garments go when a is chosen: those before it pack to the left end, those after to the right. */
const apart = (a, gap) => {
  const n = ROW.length, left = X0 + a * TIGHT, right = X1 - (n - 2 - a) * TIGHT, spare = Math.max(0, right - left - gap) / 2;
  return ROW.map((_, i) => (i <= a ? X0 + i * (TIGHT + (a ? spare / a : 0)) : X1 - (n - 1 - i) * (TIGHT + (a < n - 2 ? spare / (n - 2 - a) : 0))));
};

function mount({ stage, svg, read }, value) {
  const S = 1.84, bag = disposer();
  const { P, g, X, Y, line, rect, path, box, cyl, lathe, slab, onY } = kit(svg, S, 108, 98, 80);
  let gap = value, over = null;

  // an arched mirror on one wall, a picture ledge on the other
  const arch = (r) => poly([[22 + r, 8 + r], ...Array.from({ length: 15 }, (_, i) => { const t = Math.PI - (i / 14) * Math.PI; return [30 + (8 - r) * Math.cos(t), 58 + (8 - r) * Math.sin(t)]; }), [38 - r, 8 + r]].map((q) => X(0.5)(...q)));
  line(g, arch(0), "sil");
  line(g, arch(2) + path(X(0.5), [[26.5, 38], [33.5, 54]]) + path(X(0.5), [[30, 36], [33.5, 44]]));

  // the fitting cubicle: its curtain drawn half across, a stool behind it
  box(g, 0, 58, 22, 96, 0, 70, 1.6, 2);
  line(g, rect(X(22), 61, 2, 93, 64), "");
  line(g, path(X(22), [[65, 63], [65, 7], [92, 7]]));
  line(g, path(X(22), [[68, 18], [68, 8]]) + path(X(22), [[77, 18], [77, 8]]), "nf");
  line(g, rect(X(22), 66, 18, 79, 21, 1), "");
  const hem = Array.from({ length: 31 }, (_, i) => [76 + (i * 19) / 30, 5 + 1.3 * Math.cos((i / 6) * Math.PI * 2)]);
  line(g, poly([[78, 61], ...hem, [94, 61]].map((q) => X(23)(...q))), "sil");
  for (let i = 1; i < 5; i++) line(g, path(X(23), [[78 + i * 3.1, 60], [76 + i * 3.8, 6.5]]));
  line(g, path(X(23), [[60, 61.5], [95, 61.5]]), "nf sil");

  // the rail on its two posts, the clothes hung across it
  const post = (x) => { box(g, x - 1.6, RY - 12, x + 1.6, RY + 12, 0, 2.4, 1.4, 0.6); cyl(g, x, RY, 1.2, 2.4, RAIL + 1, 0); };
  post(6);
  line(g, poly(hull([6, 105].flatMap((x) => circ(1.1, 12).map((q) => P(x, RY + q.u, RAIL + q.v))))), "sil");
  const items = ROW.map((kind, i) => {
    const h = CUT[kind], pts = h.concat(h.slice().reverse().map(([u, z]) => [-u, z]));
    if (kind !== "skirt") pts.push([0, -9]);
    const e = mk("g", {}, g);
    return { kind, pts: pts.map(([u, z]) => [RY + u, RAIL + z]), hook: line(e, "", "nf"), s: solid(e), trim: line(e, ""), x: tween(REST[i]), last: NaN };
  });
  post(105);

  function draw(it, x) {
    it.last = x;
    const a = X(x + 1.4), m = X(x), L = (...q) => path(a, q.map(([u, z]) => [RY + u, RAIL + z]));
    put(it.s, slab(a, X(x - 1.4), it.pts, 2.6));
    it.hook.setAttribute("d", path(m, Array.from({ length: 9 }, (_, i) => { const t = Math.PI * (1.1 - i * 0.15); return [RY + 1.9 * Math.cos(t), RAIL + 0.6 + 1.9 * Math.sin(t)]; }).concat([[RY, RAIL - 3], [RY, RAIL - 7]])));
    it.trim.setAttribute("d", it.kind === "dress" ? L([-5.4, -21], [5.4, -21]) + L([-2, -24], [-5, -43]) + L([2, -24], [5, -43])
      : it.kind === "skirt" ? L([-7, -11], [7, -11]) + L([-3, -14], [-5, -36]) + L([3, -14], [5, -36])
        : L([0, -9], [0, it.kind === "coat" ? -48 : -33]) + (it.kind === "coat" ? L([3, -32], [8, -32]) + L([-8, -32], [-3, -32]) : L([2.5, -17], [6, -17])));
  }
  const B = register(stage, (dt, now) => {
    let m = false;
    for (const it of items) {
      const x = tval(it.x, now);
      if (x !== it.last) draw(it, x);
      if (!tdone(it.x, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);

  // a low table of folded jumpers, and the dressed mannequin before it all
  box(g, 66, 50, 100, 68, 0, 10, 2);
  for (const [x, n] of [[75, 3], [91, 2]]) for (let i = 0; i < n; i++) box(g, x - 6.5, 53, x + 6.5, 65, 10 + i * 3.6, 13.6 + i * 3.6, 2.4, 1.2);
  cyl(g, 60, 85, 8, 0, 2, 1.2);
  cyl(g, 60, 85, 1, 2, 20, 0);
  lathe(g, 60, 85, [[13, 16], [5.4, 36], [8, 46], [7.6, 50], [2.6, 53], [2.4, 58]], 8);
  lathe(g, 60, 85, [[2, 58], [4.4, 62], [4.4, 66], [2.6, 70], [0.6, 71]], 5);
  const M = (u, v) => { const q = P(60, 85, v); return [q[0] + u * S, q[1] + 3]; };
  line(g, path(M, [[-5.6, 37], [0, 35.6], [5.6, 37]]), "nf");
  line(g, path(M, [[-2, 33], [-5, 13]]) + path(M, [[2, 33], [5, 13]]) + path(M, [[-5, 52], [0, 47], [5, 52]]));

  function aim(p) {
    over = p;
    let act = FAV;
    // the last garment has nothing after it to part from, so the choice stops one short
    if (p) { const x = onY(p, RY)[0]; REST.slice(0, -1).forEach((r, i) => { if (Math.abs(r - x) < Math.abs(REST[act] - x)) act = i; }); }
    const to = p ? apart(act, gap) : REST, now = performance.now();
    items.forEach((it, i) => { tset(it.x, to[i], now, Math.abs(i - act) * 35); it.s.sil.classList.toggle("hi", i === act); });
    read.textContent = p ? Math.round((to[act + 1] - to[act]) * 2) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gap = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "clothingboutique",
  means: "A clothing boutique cut open: the garments slide apart on the rail to show the one under the pointer.",
  rules: [1, 2, 5, 8],
  range: [24, 46, 54],
  tour: [[210, 110], [250, 130], [290, 150], null],
  mount,
});
