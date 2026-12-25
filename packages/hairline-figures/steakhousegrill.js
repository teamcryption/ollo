/**
 * Grill restaurant: an open kitchen with a brick charcoal hearth under a big
 * hood, two grates of steaks hung on chains from a winding shaft, an ageing
 * cabinet, and a counter with stools. The grate the pointer is over winds up
 * off the coals, its chains and hand wheel with it; the other follows less. At
 * rest one hangs a little higher than the other, bright. The slider is how
 * high they wind.
 *
 * The pattern: one spring per grate, chosen by the pointer's x on screen and
 * raised by its height there; nothing that moves is hit-tested.
 */
const {
  Cam, circ, clamp, disposer, facing, fillet, fit, hull, mk, open, pointer, poly, prism, proj,
  put, register, ringAt, rings, rrect, run, seg, solid, spring, stepS,
} = HL;

/** The base slab, with two back walls when H is given, and the few builders; every one is rounded and opaque. */
function kit(svg, S, W, D, H, top, cy, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], ...(H ? [[-T, -T, H], [-T, D, H], [W, -T, H]] : []), ...top], 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const wire = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const at = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.7) => {
    const s = solid(p);
    put(s, prism(P, front, at(x, y, r), r > b * 2 ? at(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a solid whose top is smaller than its foot: [x0, y0, x1, y1] for each
  const taper = (p, f, t, z0, z1, r = 1.5, b = 0.9) => {
    const s = solid(p), a = rrect(...f, r, 4), c = rrect(...t, r, 4), i = rrect(t[0] + b, t[1] + b, t[2] - b, t[3] - b, r, 4);
    put(s, { sil: poly(hull(ringAt(P, a, z0).concat(ringAt(P, c, z1)))), crease: open(ringAt(P, run(i, front), z1)) });
    return s;
  };
  // a solid of revolution: the hull of its rings [r, z]
  const turn = (p, x, y, prof, cls = "sil") => line(p, poly(hull(prof.flatMap(([r, z]) => ringAt(P, at(x, y, r), z)))), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const fz = (z, x0, y0, x1, y1, r = 0.8) => poly(rrect(x0, y0, x1, y1, r, 4).map((q) => P(q.u, q.v, z)));
  box(g, -T, -T, W, D, -4, 0, 4, 1.4);
  if (H) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  return { C, P, front, g, line, wire, at, box, cyl, taper, turn, fx, fy, fz };
}

const Z0 = 31, RISE = 36, SHAFT = 82;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, wire, box, cyl, taper, turn, fx, fy, fz } = kit(svg, 1.68, 112, 104, 84, [[40, 0, 104]], 166);
  let reach = value, last = null;

  // the ageing cabinet on the left wall, three cuts hanging in it
  box(g, 0, 50, 9, 96, 12, 72, 1.4);
  line(g, fx(9, 53, 16, 72, 68, 1) + fx(9, 74, 16, 93, 68, 1) + seg(P(9, 70, 36), P(9, 70, 46)) + seg(P(9, 76, 36), P(9, 76, 46)) );
  for (const [y, z, a] of [[62.5, 45, 5.6], [83.5, 43, 6.4]]) {
    const f = (q, k) => P(9, y + q.u * a * k * (1 - q.v * 0.28), z + q.v * 13 * k);
    line(g, poly(circ(1, 36).map((q) => f(q, 1))), "");
    line(g, seg(P(9, y, z + 13), P(9, y, 68)));
  }

  // the hearth: brick, a bed of coals sunk in its top
  box(g, 18, 2, 96, 38, 0, 26, 1.4);
  line(g, [[22, 18], [35, 18], [28, 12], [83, 18], [77, 12], [84, 6]].map(([x, z]) => fy(38, x, z, x + 12, z + 5.2, 0.7)).join(""));
  for (const x of [22, 59]) {
    line(g, fz(26, x, 7, x + 33, 34, 2), "");
    for (const [u, v] of [[6, 22], [12, 17], [10, 24], [18, 21], [17, 13], [24, 23], [25, 15], [29, 20]]) line(g, poly(fillet(hull(circ(2.6, 6).map((q) => P(x + u + q.u, 7 + v + q.v, 26))), Array(6).fill(1), 3)), "lo");
  }

  // the hood's chimney throat stands on the wall; the frame and its shaft carry the grates
  for (const x of [17, 95]) box(g, x, 18, x + 3, 22, 26, SHAFT, 0.8);
  const gr = [22, 59].map((x, k) => ({ k, x, e: mk("g", {}, g), s: spring(k ? 0 : 5), rest: k ? 0 : 5, was: NaN }));
  for (const q of gr) {
    q.chain = line(q.e, "", "nf"); q.sil = line(q.e, "", "sil"); q.bars = line(q.e, "");
    q.cuts = [0, 1, 2, 3].map(() => [line(q.e, "", ""), line(q.e, "")]);
    q.flame = line(g, "", "lo"); q.e.before(q.flame);
  }
  const shaft = mk("g", {}, g);
  box(shaft, 15, 18.6, 100, 21.4, SHAFT - 1, SHAFT + 2, 1);
  const wheel = line(shaft, "", ""), spokes = line(shaft, "", "nf");
  box(g, 20, 0, 96, 24, 86, 90, 1.6);
  taper(g, [22, 0, 94, 22], [44, 0, 72, 11], 90, 104, 2, 1);

  // the counter, its plates and glasses, and the stools
  box(g, 14, 70, 104, 80, 0, 22, 1.2); box(g, 11, 66, 107, 84, 22, 25, 2, 1);
  for (const x of [28, 59, 90]) {
    cyl(g, x, 75, 6, 25, 26);   }
  for (const x of [28, 59, 90]) { cyl(g, x, 94, 4.4, 0, 1.2); cyl(g, x, 94, 1.1, 1.2, 14); cyl(g, x, 94, 5.6, 14, 17); }

  function draw(q) {
    const z = Z0 + q.s.x, x0 = q.x, x1 = x0 + 33;
    q.sil.setAttribute("d", poly(hull(ringAt(P, rrect(x0, 6, x1, 35, 1.4, 4), z).concat(ringAt(P, rrect(x0, 6, x1, 35, 1.4, 4), z + 2)))));
    let d = fz(z + 2, x0 + 1.4, 7.4, x1 - 1.4, 33.6, 0.9);
    for (let i = 1; i < 9; i++) d += seg(P(x0 + i * 3.67, 7.6, z + 2), P(x0 + i * 3.67, 33.4, z + 2));
    q.bars.setAttribute("d", d);
    q.cuts.forEach(([a, b], i) => {
      const cx = x0 + 9 + (i % 2) * 15, cy = i < 2 ? 14 : 27, r = (k, h) => ringAt(P, circ(1, 24).map((e) => ({ u: cx + e.u * 6 * k * (1 + 0.18 * e.v), v: cy + e.v * 4.6 * k - e.u * k })), z + h);
      a.setAttribute("d", poly(hull(r(1, 2).concat(r(1, 3.8)))));
      b.setAttribute("d", [-2.4, 0, 2.4].map((u) => seg(P(cx + u - 1.4, cy - 2.4, z + 3.8), P(cx + u + 1.4, cy + 2.2, z + 3.8))).join(""));
    });
    q.chain.setAttribute("d", [x0 + 3, x1 - 3].map((x) => open([P(x, 8, z + 2), P(x, 20, Math.min(SHAFT, z + 13)), P(x, 33, z + 2)]) + seg(P(x, 20, Math.min(SHAFT, z + 13)), P(x, 20, SHAFT))).join(""));
    const f = q.s.x * 0.74;
    q.flame.setAttribute("d", [6, 16.5, 27].map((u, i) => { const h = f * [0.75, 1, 0.82][i], b = (a, v) => P(x0 + u + a, 30, 26 + v); return poly(fillet([b(-3.4, 0), b(-5, h * 0.34), b(-2.6, h * 0.62), b(-1.6, h), b(1.2, h * 0.74), b(2, h * 0.52), b(4.2, h * 0.66), b(5, h * 0.3), b(3.4, 0)], [2, 4, 3, 0.5, 4, 2, 0.5, 4, 2])); }).join(""));
    const a = (gr[0].s.x + gr[1].s.x) * 0.09, c = (t, r) => P(102, 20 + r * Math.cos(t), SHAFT - 14 + r * Math.sin(t));
    wheel.setAttribute("d", poly(circ(8, 40).map((e) => P(102, 20 + e.u, SHAFT - 14 + e.v))));
    spokes.setAttribute("d", [0, 1, 2].map((i) => seg(c(a + i * Math.PI / 3, 8), c(a + i * Math.PI / 3 + Math.PI, 8))).join("") + seg(P(102, 20, SHAFT - 14), P(98, 20, SHAFT)));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const q of gr) { if (stepS(q.s, dt)) m = true; if (q.s.x !== q.was) { q.was = q.s.x; draw(q); } }
    return m;
  });
  bag.add(B.unregister);

  const mid = (P(38, 20, Z0)[0] + P(75, 20, Z0)[0]) / 2, low = P(57, 20, 26)[1];
  function aim(p) {
    last = p;
    const act = p ? (p[0] < mid ? 0 : 1) : 0, h = p ? RISE * reach * clamp(0.7 + (low - p[1]) / 90, 0.3, 1) : 0;
    for (const q of gr) { q.s.t = !p ? q.rest : q.k === act ? h : h * 0.92; q.sil.classList.toggle("hi", q.k === act); }
    read.textContent = p ? Math.round(h * 1.5) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

hairline({
  name: "steakhousegrill",
  means: "A grill restaurant cut open: the grate of steaks under the pointer winds up off the coals on its chains.",
  rules: [1, 3, 5, 8],
  range: [0.6, 0.9, 1],
  tour: [[200, 140], [262, 146], [198, 100], null],
  mount,
});
