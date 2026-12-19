/**
 * Blood donation centre: two padded donor chairs, each with a bag hanging from
 * its scale, a glass fridge of bags between them and a screen on the wall. The
 * chair under the pointer lies back, its leg rest coming up to level, and the
 * other gives a little. At rest one is upright and one is half back, bright.
 *
 * The pattern: pick by the chair's resting screen x; a falloff between the
 * two; one spring a chair turns back and leg rest together.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and the builders: boxes, drums, extruded profiles, panels and lines, all rounded, all opaque. */
function kit(svg, S, W, D, H) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-4, D, -4], [W, -4, -4], [W, D, -4], [-4, -4, H], [-4, D, H], [W, -4, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (to, d, cls = "nf lo") => mk("path", { class: cls, d }, to);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const s = solid(to), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (to, x, y, R, z0, z1) => {
    const s = solid(to);
    put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1));
    return s;
  };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => path(to, poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))), cls);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => path(to, poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))), cls);
  const line = (to, pts, cls) => path(to, open(pts.map((q) => P(...q))), cls);
  // a round ended profile between two points of a vertical plane, and its extrusion from a to b along the other axis
  const cap = (p, q, r) => hull([p, q].flatMap(([u, z]) => circ(r, 20).map((c) => [u + c.u, z + c.v])));
  const onto = (axis, a, pts) => pts.map(([u, z]) => (axis === "x" ? P(a, u, z) : P(u, a, z)));
  const slab = (s, axis, p, q, r, a, b) => put(s, {
    sil: poly(hull(onto(axis, a, cap(p, q, r)).concat(onto(axis, b, cap(p, q, r))))),
    crease: poly(onto(axis, b, cap(p, q, r - 0.8))),
  });
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 24).map((q) => [a + q.u, b + q.v]); };
  const rod = (to, pts, r, cls = "sil") => path(to, poly(hull(pts.flatMap((p) => ball(p, r)))), cls);
  const shell = () => {
    box(g, -4, -4, W, D, -4, 0, 2);
    box(g, -4, -4, 0, D, 0, H, 0.8);
    box(g, 0, -4, W, 0, 0, H, 0.8);
  };
  return { C, P, front, g, path, box, drum, onX, onY, line, cap, onto, slab, ball, rod, shell, at };
}
const CHAIRS = [{ x: 14, rest: 0.1 }, { x: 68, rest: 0.42 }], WIDE = 26, FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, path, box, drum, onX, onY, line, slab, rod, shell } = kit(svg, 1.94, 120, 104, 76);
  let reach = value;
  shell();
  // the screen on one wall, with its trace
  box(g, 0, 36, 3, 84, 34, 66, 1);
  onX(g, 3, 39, 37, 81, 63, 1.2, "nf lo");
  line(g, [[43, 48], [52, 48], [56, 57], [61, 41], [65, 48], [77, 48]].map(([y, z]) => [3, y, z]), "nf sil");
  // the glass fridge on the other, bags hung on its rails
  box(g, 42, 0, 68, 12, 0, 66, 1.5);
  onY(g, 12, 44.4, 6, 65.6, 63, 1.2);
  for (const z of [60, 41]) {
    line(g, [[45, 12, z], [65, 12, z]]);
    for (const x of [46.6, 52.8, 59]) onY(g, 12, x, z - 13, x + 4.8, z - 2, 1.4);
  }
  line(g, [[44.4, 12, 24], [65.6, 12, 24]]);
  onY(g, 0, 84, 36, 112, 64, 1.5, "sil");
  line(g, [[98, 0, 36], [98, 0, 64]]);
  line(g, [[84, 0, 50], [112, 0, 50]]);

  const chairs = CHAIRS.map(({ x, rest }) => {
    const c = mk("g", {}, g), x1 = x + WIDE;
    box(c, x + 3, 40, x1 - 3, 68, 0, 3, 4);
    box(c, x + 7, 47, x1 - 7, 61, 3, 13, 2);
    const back = solid(c), pillow = solid(c), seat = solid(c), leg = solid(c);
    slab(seat, "x", [43, 17], [66, 17], 3.4, x, x1);
    // the near arm rest, then the bag scale on its post
    rod(c, [[x1 + 2, 54, 14], [x1 + 2, 54, 27]], 1.2);
    slab(solid(c), "x", [42, 28.5], [66, 28.5], 1.8, x1 - 1, x1 + 5);
    drum(c, x1 + 10, 73, 5, 0, 2);
    rod(c, [[x1 + 10, 73, 2], [x1 + 10, 73, 41]], 1.1);
    box(c, x1 + 6, 69, x1 + 14, 77, 38, 43, 1.6);
    path(c, open(Array.from({ length: 17 }, (_, i) => { const t = i / 16; return P(x1 + 3 + 7 * t, lerp(60, 77, t), lerp(30.5, 19, t) - 17 * t * (1 - t)); })), "nf sil");
    onY(c, 77.4, x1 + 6, 19, x1 + 14, 34, 2.4, "sil");
    line(c, [[x1 + 6.4, 77.4, 28], [x1 + 13.6, 77.4, 28]]);
    line(c, [[x1 + 10, 77.4, 34], [x1 + 10, 77.4, 38]], "nf sil");
    return { x, x1, rest, back, pillow, seat, leg, sx: P(x + WIDE / 2, 54, 18)[0], t: spring(rest), last: NaN };
  });

  const B = register(stage, (dt) => {
    let m = false;
    for (const c of chairs) {
      if (stepS(c.t, dt)) m = true;
      if (c.t.x === c.last) continue;
      const t = (c.last = c.t.x), a = lerp(1.36, 0.2, t), b = lerp(1.35, 0.02, t), ca = Math.cos(a), sa = Math.sin(a);
      const on = (d, n) => [41 - d * ca + n * sa, 19.5 + d * sa + n * ca];
      slab(c.back, "x", on(2, 0), on(34, 0), 3.4, c.x, c.x1);
      slab(c.pillow, "x", on(26, 4), on(32, 4), 2, c.x + 5, c.x1 - 5);
      slab(c.leg, "x", [70 + 2 * Math.cos(b), 16 - 3 * Math.sin(b)], [70 + 22 * Math.cos(b), 17 - 13.6 * Math.sin(b)], 3, c.x + 1, c.x1 - 1);
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    let act = FAV;
    if (p) act = Math.abs(p[0] - chairs[0].sx) < Math.abs(p[0] - chairs[1].sx) ? 0 : 1;
    chairs.forEach((c, k) => {
      c.t.t = p ? (k === act ? reach : 0.18 * reach) : c.rest;
      for (const s of [c.back, c.seat, c.leg]) s.sil.classList.toggle("hi", k === act);
    });
    read.textContent = p ? Math.round(lerp(78, 11, chairs[act].t.t)) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "blooddonation",
  means: "A blood donation centre: the donor chair under the pointer lies back beside its bag scale, and the other gives a little.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1],
  tour: [[130, 180], [240, 220], [150, 200], null],
  mount,
});
