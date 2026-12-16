/**
 * Phone shop: a glass shopfront on one side, a giant phone and a wall of cases
 * on the other, and two long tables of phones and tablets. A device the
 * pointer comes to lifts off its table on its tether and tips its screen up
 * to be looked at; its neighbours stir, less with distance. At rest they lie
 * on their stands and one tablet is propped up, bright. The slider is how high
 * they lift.
 *
 * The pattern: a falloff over a field (terrain), two springs per device; the
 * hit is the nearest resting place on the table tops' plane.
 */
const {
  Cam, circ, clamp, disposer, facing, fillet, fit, hull, lerp, mk,
  open, pointer, poly, prism, proj, put, rad, register, rings, rrect,
  seg, solid, spring, stepS, unproj,
} = HL;

const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** A ring turned by a about the origin, then stood at (cx, cy). */
const spin = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

/** The room: a slab and two back walls, and its few builders, all rounded and all opaque. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const wire = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a soft solid: the hull of balls [x, y, z, r]
  const soft = (balls) => poly(hull(balls.flatMap(([x, y, z, r]) => { const c = P(x, y, z); return circ(r * S, 28).map((q) => [c[0] + q.u, c[1] + q.v]); })));
  const loaf = (p, balls, cls = "sil") => line(p, soft(balls), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, line, wire, box, cyl, soft, loaf, fy, fx };
}
const TOP = 24, FAV = 5;
// each device on its table: its middle, half its width, half its length
const TABLES = [[28, 52], [68, 92]];
const ROW = [[[26, 5.6, 9.6], [46, 8.6, 9.6], [66, 5.6, 9.6], [86, 8.6, 9.6]], [[25, 5.6, 9.6], [45, 8.6, 9.6], [67, 8.6, 9.6], [87, 5.6, 9.6]]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, wire, box, fy, fx } = kit(svg, 1.8, 110, 104, 80);
  let reach = value;

  // the glass front: two panes, a pair of doors, a blank fascia
  line(g, fx(0, 5, 67, 99, 76, 1), "");
  for (const [a, b] of [[5, 27], [29, 45], [46, 62], [64, 99]]) line(g, fx(0, a, 2, b, 64, 1), "");
  for (const y of [43, 48]) box(g, 0, y - 0.8, 2.2, y + 0.8, 22, 42, 0.7, 0.4);
  for (const [y, z, l] of [[9, 40, 14], [13, 40, 10], [70, 34, 22], [75, 34, 17]]) wire(g, [[0, y, z], [0, y + l * 0.7, z + l]]);
  // the giant phone on its panel, and the wall of cases
  box(g, 12, 0, 46, 3, 14, 74, 1.2);
  line(g, fy(3, 17, 18, 41, 70, 4), "sil");
  line(g, fy(3, 19, 20.5, 39, 67.5, 2.6));
  line(g, fy(3, 25.5, 63, 32.5, 65, 1)); line(g, fy(3, 25, 22.5, 33, 23.6, 0.5));
  box(g, 54, 0, 104, 2, 30, 74, 1.2);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const x = 58 + i * 11.4, z = 33 + j * 20;
    line(g, fy(2, x, z, x + 8, z + 16, 1.8), ""); line(g, fy(2, x + 1.2, z + 10, x + 4.2, z + 14.4, 1));
  }

  // a table, then its devices; the farther table first
  const all = [];
  TABLES.forEach(([y0, y1], t) => {
    for (const [x, y] of [[14, y0], [95, y0], [14, y1 - 4], [95, y1 - 4]]) box(g, x, y, x + 4, y + 4, 0, TOP - 4, 0.9);
    box(g, 12, y0 - 1.5, 101, y1 + 1.5, TOP - 4, TOP, 2, 1);
    const y = (y0 + y1) / 2;
    for (const [x, w] of ROW[t]) line(g, poly(rrect(x - w * 0.6, y - 5, x + w * 0.6, y + 4, 1.4, 4).map((q) => P(q.u, q.v, TOP))));
    for (const [x, w, l] of ROW[t]) {
      const p = mk("g", {}, g), rest = all.length === FAV ? 48 : 12;
      all.push({ x, y, w, l, rest, cord: line(p, "", "nf"), sil: line(p, "", "sil"), face: line(p, "", "nf"), mark: line(p, ""), h: spring(0), a: spring(rest), last: "" });
    }
  });

  function draw(d) {
    const key = d.h.x.toFixed(2) + "," + d.a.x.toFixed(2);
    if (key === d.last) return;
    d.last = key;
    const c = Math.cos(rad(d.a.x)), s = Math.sin(rad(d.a.x)), z = TOP + 0.4 + d.h.x;
    // u across, v from the near edge up the screen, n out of it
    const at = (u, v, n) => P(d.x + u, d.y + d.l - v * c + n * s, z + v * s + n * c), L = 2 * d.l;
    const ring = (b, r, n) => rrect(-d.w + b, b, d.w - b, L - b, r, 5).map((q) => at(q.u, q.v, n));
    d.sil.setAttribute("d", poly(hull(ring(0, 2, 0).concat(ring(0, 2, 1.6)))));
    d.face.setAttribute("d", poly(ring(1.3, 1.4, 1.6)));
    d.mark.setAttribute("d", seg(at(-1.8, L - 3, 1.6), at(1.8, L - 3, 1.6)) + seg(at(-2.2, 2.8, 1.6), at(2.2, 2.8, 1.6)));
    d.cord.setAttribute("d", open([P(d.x, d.y - 1, TOP), at(0, d.l, 0)]));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const d of all) { const a = stepS(d.h, dt), b = stepS(d.a, dt); m = a || b || m; draw(d); }
    return m;
  });
  bag.add(B.unregister);

  function pick(p) {
    const o = p && unproj(C, p[0], p[1], TOP), far = (d) => Math.hypot(o[0] - d.x, (o[1] - d.y) * 0.8);
    const act = o ? all.reduce((a, d, i) => (far(d) < far(all[a]) ? i : a), 0) : FAV;
    all.forEach((d, i) => {
      const near = !o ? 0 : i === act ? 1 : 0.72 * clamp(1 - Math.hypot(d.x - all[act].x, d.y - all[act].y) / 62, 0, 1);
      d.h.t = 25 * reach * near;
      d.a.t = o ? lerp(12, 56, near) : d.rest;
      d.sil.classList.toggle("hi", i === act);
    });
    read.textContent = o ? Math.round(all[act].h.t) + " cm" : "rest";
    B.wake();
  }
  pick(null);
  bag.add(pointer(stage, { move: pick, leave: () => pick(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "phoneshop",
  means: "A phone shop cut open: phones and tablets lift off the display tables on their tethers to face the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.35, 0.85, 1],
  tour: [[170, 170], [270, 190], [200, 230], null],
  mount,
});
