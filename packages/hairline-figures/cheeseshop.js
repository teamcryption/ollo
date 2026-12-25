/**
 * Cheese shop: a two-wall shop with a ripening rack of cheese wheels on
 * pull-out boards, pear cheeses hung from a rail, and a counter with a holed
 * wedge and a glass bell. The boards near the pointer roll out with their
 * wheels, the one under it farthest. At rest one wheel with a wedge cut out
 * stands half out, bright. The slider is how far the boards roll.
 *
 * The pattern: a falloff over a rack, one spring per board; the hit is on the
 * plane of the rack's front.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect,
  seg, spring, stepS, disposer, mk, pointer, put, register, solid,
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

const DEEP = 23, LOW = 7, STEP = 25, PITCH = 24, Y0 = 8, R = 10;

function mount({ stage, svg, read }, value) {
  const S = 1.76, { on, P, front, g, X, Y, line, oval, box, cyl, lathe } = kit(svg, S, 108, 110, 86);

  // the right wall: a rail of pear cheeses on strings
  line(g, seg(P(34, 0, 78), P(34, 9, 78)) + seg(P(100, 0, 78), P(100, 9, 78)), "nf sil");
  box(g, 31, 8, 103, 10.4, 77, 79.4, 1, 0.5);
  [[42, 66], [58, 62], [75, 67], [92, 63]].forEach(([x, z], k) => {
    line(g, seg(P(x, 10, 77), P(x, 10, z)), "nf sil");
    lathe(g, x, 10, k % 2 ? [[2.4, z - 25], [7, z - 21], [7.4, z - 12], [2.6, z - 6], [3.4, z - 2], [0.8, z]] : [[3, z - 20], [7.6, z - 17], [7.8, z - 9], [2.6, z - 5], [3.2, z - 2], [0.8, z]], 6);
    const c = P(x, 10, z - 6);
    line(g, open([[c[0] - 2.6 * S, c[1]], [c[0], c[1] + 2], [c[0] + 2.6 * S, c[1]]]));
  });

  // the rack: far side, shelves from the floor up, near side
  const Y1 = Y0 + 4 * PITCH, parts = [], TOP = LOW + 3 * STEP - 5;
  box(g, 0, Y0 - 3, DEEP, Y0, 0, TOP, 1, 0.6);
  for (let r = 0; r < 3; r++) {
    const z = LOW + r * STEP;
    box(g, 0, Y0, DEEP, Y1, z - 3, z, 0.6, 0.5);
    for (let k = 0; k < 4; k++) {
      const a = mk("g", {}, g), y = Y0 + (k + 0.5) * PITCH, kind = (k + r * 2) % 4, fav = r === 1 && k === 2, marks = [];
      const board = box(a, 1, y - 10.6, DEEP + 1, y + 10.6, z, z + 1.8, 1, 0.6);
      const cx = DEEP - R, top = z + (kind === 2 ? 8 : 11);
      let body;
      if (fav) {
        // a wheel with a wedge out of its near side
        const A = 0.05, Bn = 1.15, ring = circ(R, 60), arc = Array.from({ length: 41 }, (_, i) => Bn + (i / 40) * (Math.PI * 2 - Bn + A)), at = (t, zz, q = R) => P(cx + q * Math.cos(t), y + q * Math.sin(t), zz);
        body = line(a, poly(hull(ring.flatMap((q) => [P(cx + q.u, y + q.v, z + 1.8), P(cx + q.u, y + q.v, top)]))), "sil");
        line(a, poly([P(cx, y, top)].concat(arc.map((t) => at(t, top)))), "");
        line(a, poly([P(cx, y, top), at(A, top), at(A, z + 1.8), P(cx, y, z + 1.8)]) + poly([P(cx, y, top), at(Bn, top), at(Bn, z + 1.8), P(cx, y, z + 1.8)]), "");
        line(a, [0.35, 0.7].map((q, i) => oval((u, v) => P(cx + u * Math.cos(Bn), y + u * Math.sin(Bn), v), R * q, z + 5 + i * 3, 1.2)).join(""));
      } else {
        const s = cyl(a, cx, y, R, z + 1.8, top, 1.1);
        body = s.sil;
        if (kind === 1) marks.push(poly(circ(4.6, 28).map((q) => P(cx + q.u, y + q.v, top))));
        if (kind === 2) { cyl(a, cx - 0.5, y, 7, top, top + 7, 1); }
        if (kind === 3) marks.push(seg(P(cx - 6, y, top), P(cx + 6, y, top)) + seg(P(cx, y - 6, top), P(cx, y + 6, top)));
        if (kind === 0) marks.push(oval((u, v) => P(cx + u, y + v, top), 0, 0, 2));
        line(a, marks.join(""));
      }
      parts.push({
        at: [y, z + 8], rest: fav ? 14 : [0, 3, 1, 5][(k * 3 + r) % 4], hi: [body, board.sil], fav,
        draw(e) { const o = P(0, 0, 0), q = P(e, 0, 0); a.setAttribute("transform", `translate(${(q[0] - o[0]).toFixed(2)} ${(q[1] - o[1]).toFixed(2)})`); },
      });
    }
  }
  const lid = solid(g);
  { const [a, i] = rings(0, Y0 - 3, DEEP, Y1 + 3, 1.2, 0.8); put(lid, prism(P, front, a, i, TOP, TOP + 3)); }
  // the near side, put under every pulled board's reach: it stands beyond them
  box(g, 0, Y1, DEEP, Y1 + 3, 0, TOP, 1, 0.6);

  // the counter
  box(g, 54, 46, 102, 72, 0, 27, 1.6);
  for (const x of [57.5, 72.5, 87.5]) line(g, poly(rrect(x, 4, x + 11.5, 22, 1, 4).map((q) => Y(72)(q.u, q.v))));
  box(g, 51, 43, 105, 75, 27, 31, 2, 1);
  // the glass bell over a small round
  cyl(g, 92, 58, 10.5, 31, 33, 1);
  cyl(g, 92, 58, 6.4, 33, 39, 1);
  { const c = P(92, 58, 33), w = 9 * S, h = 19 * S;
    line(g, poly(Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * Math.PI; return [c[0] + w * Math.cos(t), c[1] + w * 0.5 * Math.sin(t)]; }).concat(Array.from({ length: 25 }, (_, i) => { const t = Math.PI + (i / 24) * Math.PI; return [c[0] + w * Math.cos(t), c[1] - h * 0.35 + h * 0.65 * Math.sin(t)]; }))), "nf sil");
    line(g, poly(circ(2.2 * S, 20).map((q) => [c[0] + q.u, c[1] - h - 1.6 * S + q.v])), "sil"); }
  // the holed wedge: a triangle standing on its board, its cut face to the viewer
  box(g, 54.5, 49, 80, 71, 31, 32.6, 1.4, 0.7);
  { const a = [57, 68], b = [78, 68], d = [73, 51.5], z0 = 32.6, z1 = 47;
    line(g, poly(fillet(hull([a, b, d].flatMap((q) => [P(q[0], q[1], z0), P(q[0], q[1], z1)])), Array(6).fill(1.4), 3)), "sil");
    line(g, open([P(a[0] + 0.6, a[1], z1 - 0.4), P(b[0], b[1], z1 - 0.4), P(d[0] + 0.2, d[1], z1 - 0.4)]));
    const M = Y(68);
    line(g, oval(M, 63, 41, 2.5) + oval(M, 71.5, 38.5, 3.2) + oval(M, 66, 35.6, 1.4) + oval(M, 74.5, 44, 1.3), ""); }
  // two flat rounds stacked on the floor by the counter
  cyl(g, 64, 92, 10, 0, 8, 1.2); cyl(g, 64.6, 91.4, 8.4, 8, 15, 1.2);

  return field({ stage, svg, read, value, parts, fav: parts.findIndex((q) => q.fav), where: (p) => on(X(DEEP), p), far: 0.08, unit: " cm", max: 25, span: 50 });
}

hairline({
  name: "cheeseshop",
  means: "A cheese shop cut open: the wheel under the pointer rolls out of the rack on its board, and its neighbours ease out.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.1],
  tour: [[180, 109], [145, 160], [110, 141], null],
  mount,
});
