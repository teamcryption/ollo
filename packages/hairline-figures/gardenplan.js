/**
 * Garden layout: a plot with a shed in the far corner, a patio with a round
 * table, stepping stones between them, a pond, two planted beds, and trees
 * and hedges along its back edges. The pointer is what they grow toward: the
 * plant nearest it stands tallest, the others less with distance. At rest
 * they stand at uneven heights, one bright. The slider is how far the growth
 * reaches.
 *
 * The pattern: a falloff round a point (terrain), one spring per plant, with
 * the hit on a fixed plane a little above the ground.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The camera and a few builders: boxes, posts, lying barrels, and outlines on a wall or a top. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), O = P(0, 0, 0);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const post = (p, x, y, r, z0, z1, b = 1) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const pts = (d) => d.map((q) => P(...q));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // a circle standing on the plane y = y, or on x = x
  const oy = (y, x, z, r) => circ(r, 28).map((q) => P(x + q.u, y, z + q.v));
  const ox = (x, y, z, r) => circ(r, 28).map((q) => P(x, y + q.u, z + q.v));
  // the [x, z] under a screen point on the standing plane y = y
  const onY = (p, y) => {
    const x = (p[0] - C.ox) / C.S / Math.SQRT1_2 + y, q = P(x, y, 0), u = P(x, y, 1);
    return [x, (p[1] - q[1]) / (u[1] - q[1])];
  };
  const shift = (el, x, y, z) => {
    const q = P(x, y, z);
    el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
  };
  return { C, P, front, g, line, box, post, pts, fy, fx, top, oy, ox, onY, shift };
}

const W = 132, D = 116, S = 1.62, LOW = 0.6, TALL = 1.75;
// trees, clipped hedges, cones and shrubs: [kind, x, y, full height at rest, rest share]
const PLANTS = [
  ["tree", 50, 11, 26, 1.0], ["hedge", 70, 8, 13, 0.8], ["tree", 91, 11, 28, 1.3], ["hedge", 109, 8, 13, 1.1], ["tree", 123, 22, 24, 0.85],
  ["tree", 11, 48, 27, 1.2], ["hedge", 8, 67, 13, 1.0], ["tree", 11, 86, 25, 0.9], ["hedge", 8, 104, 13, 0.75],
  ["cone", 30, 82, 17, 1.1], ["bush", 44, 82, 9, 0.9], ["cone", 58, 82, 17, 0.8],
  ["bush", 30, 101, 9, 1.2], ["cone", 44, 101, 17, 1.0], ["bush", 58, 101, 9, 1.0],
];
const FAV = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const { C, P, g, line, box, post, pts, fx, top } = kit(svg, S, [[0, D, -6], [W, 0, -6], [W, D, -6], [11, 11, 44], [91, 11, 50], [11, 48, 50]]);
  box(g, 0, 0, W, D, -6, 0, 3, 1.6);
  // the pond and its lilies
  const pond = (k) => poly(Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2, r = k * (1 + 0.13 * Math.cos(2 * a + 0.8) + 0.07 * Math.sin(3 * a)); return P(100 + 19 * r * Math.cos(a), 44 + 14 * r * Math.sin(a), 0); }));
  line(g, pond(1), ""); line(g, pond(0.84));
  for (const [x, y, r] of [[95, 41, 2.6], [103, 47, 3.2], [108, 40, 2]]) line(g, poly(ringAt(P, disc(x, y, r, 20), 0)));
  // the two beds, and the stepping stones from the shed to the patio
  for (const y of [74, 93]) { box(g, 20, y, 68, y + 16, 0, 2.6, 3, 1.4); }
  for (const [x, y, r] of [[43, 27, 4], [52, 34, 4.2], [60, 42.5, 4], [67, 52, 4.3], [74, 61, 4], [82, 69, 4.2]]) line(g, poly(ringAt(P, disc(x, y, r, 24), 0)), "");
  // the patio, paved, with a table and two stools
  box(g, 82, 76, 128, 112, 0, 2, 2, 1.2);
  line(g, [93.5, 105, 116.5].map((x) => seg(P(x, 77, 2), P(x, 111, 2))).join("") + [88, 100].map((y) => seg(P(83, y, 2), P(127, y, 2))).join(""));

  const items = [];
  // the shed: a box under a pitched roof, its door to the lawn
  {
    const el = mk("g", {}, g), y0 = 6, y1 = 32, m = 19;
    box(el, 8, y0, 36, y1, 0, 18, 0.8, 0);
    line(el, poly(pts([[36, y0, 0], [36, y1, 0], [36, y1, 18], [36, m, 31], [36, y0, 18]])), "sil");
    line(el, fx(36, 13, 0, 25, 17, 0.6), ""); line(el, seg(P(36, 19, 0), P(36, 19, 17)));
    line(el, poly(pts([[5, y1 + 3, 15.5], [39, y1 + 3, 15.5], [39, m, 32], [5, m, 32]])), "sil");
    line(el, [13, 22, 31].map((x) => seg(P(x, y1 + 3, 15.5), P(x, m, 32))).join(""));
    line(el, poly(pts([[39, m, 32], [39, y1 + 3, 15.5], [39, y1 + 3, 13.5], [39, m, 29.6], [39, y0 - 3, 13.5], [39, y0 - 3, 15.5]])), "");
    items.push({ el, d: 54 });
  }
  const set = mk("g", {}, g);
  post(set, 92, 99, 4, 2, 9, 1); post(set, 105, 94, 1.2, 2, 13, 0); post(set, 105, 94, 9, 13, 15, 1.2); post(set, 118, 88, 4, 2, 9, 1);
  items.push({ el: set, d: 199 });

  const K = Math.SQRT1_2 * S;
  const plants = PLANTS.map(([kind, x, y, h, rest], k) => {
    const el = mk("g", {}, g), p = { k, kind, x, y, h, rest, sp: spring(rest), last: NaN };
    if (kind === "tree") p.trunk = line(el, "", "");
    p.sil = line(el, "", "sil"); p.cr = line(el, "");
    items.push({ el, d: x + y });
    return p;
  });
  items.sort((a, b) => a.d - b.d).forEach((i) => g.appendChild(i.el));
  const orb = (c, r, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: 33 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 32; return [c[0] + r * K * Math.cos(a), c[1] + r * K * Math.sin(a)]; });
  function draw(p) {
    const f = p.sp.x;
    if (f === p.last) return;
    p.last = f;
    const { x, y } = p, h = p.h * f, z0 = y > 70 && x > 20 ? 2.6 : 0;
    if (p.kind === "hedge") {
      const along = y === 8, a = along ? [x - 9, 4, x + 9, 12] : [4, y - 9, 12, y + 9], [r, i] = rings(...a, 2.6, 1.4), s = prism(P, facing(C), r, i, 0, h);
      p.sil.setAttribute("d", s.sil); p.cr.setAttribute("d", s.crease);
    } else if (p.kind === "cone") {
      const r = 3.6 + 1.6 * f, t = P(x, y, z0 + h), q = disc(x, y, r);
      p.sil.setAttribute("d", poly(hull([...ringAt(P, q, z0), ...orb([t[0], t[1] + 1.4], 0.9)])));
      p.cr.setAttribute("d", [0.36, 0.66].map((u) => open(Array.from({ length: 13 }, (_, i) => { const a = (-0.2 + (i / 12) * 1.4 + 0.2) * 1.12, w = r * (1 - u * 0.9); return P(x + w * Math.cos(a), y + w * Math.sin(a), z0 + h * u); }))).join(""));
    } else {
      const tree = p.kind === "tree", r = tree ? 6 + 4.6 * f : 3.4 + 2.4 * f, c = P(x, y, tree ? h - r * 0.5 : z0 + r * 0.7 + (f - 0.6) * 4);
      if (tree) p.trunk.setAttribute("d", poly(hull([...ringAt(P, disc(x, y, 1.7, 16), 0), ...ringAt(P, disc(x, y, 1.2, 16), h - r * 0.6)])));
      p.sil.setAttribute("d", poly(orb(c, r)));
      p.cr.setAttribute("d", open(orb(c, r * 0.68, -1.35, 0.35)) + (tree ? open(orb([c[0] - r * 0.2 * K, c[1] + r * 0.25 * K], r * 0.42, 1.4, 3)) : ""));
    }
  }
  plants.forEach(draw);

  const L = register(stage, (dt) => { let m = false; for (const p of plants) { if (stepS(p.sp, dt)) m = true; draw(p); } return m; });
  bag.add(L.unregister);
  function aim(pt) {
    const q = pt && unproj(C, pt[0], pt[1], 8), on = q && q[0] > -22 && q[0] < W + 14 && q[1] > -22 && q[1] < D + 14;
    let near = null, bd = Infinity;
    for (const p of plants) {
      const d = on ? Math.hypot(q[0] - p.x, q[1] - p.y) : 0;
      if (on && d < bd) { bd = d; near = p; }
      p.sp.t = on ? LOW + (TALL - LOW) * Math.exp(-((d / reach) ** 2)) : p.rest;
    }
    for (const p of plants) p.sil.classList.toggle("hi", on ? p === near : p.k === FAV);
    read.textContent = on ? (near.h * near.sp.t * 0.12).toFixed(1) + " m" : "rest";
    L.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "gardenplan",
  means: "A garden plot with a shed, pond, beds and patio: trees and hedges grow tall near the pointer, less with distance.",
  rules: [1, 3, 5, 6],
  range: [28, 42, 60],
  tour: [[255, 130], [115, 150], [155, 215], null],
  mount,
});
