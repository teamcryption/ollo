/**
 * Tyre shop: a service bay with a car on jack stands, a rack of new tyres
 * on one wall, an air compressor and its hose on the other, and stacks of
 * tyres on the floor. Under the pointer the car goes up on its stands and the
 * near wheels roll off it, the chosen one farthest, baring the hubs. At
 * rest one wheel is a little off its hub, bright. The slider is how far the
 * wheels may come.
 *
 * The pattern: a pull with a falloff between two parts, picked by resting
 * screen x.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The room's camera and its few builders: boxes, rounds, tubes, wheels, marks on a wall or a top. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const path = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const disc = (x, y, r) => circ(r, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const tube = (p, pts, r, cls = "sil") => line(p, poly(hull(pts.flatMap((a, k) => ball(a, r[k] ?? r)))), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  // a circle standing in a wall's plane: "x" faces +x, "y" faces +y
  const loop = (ax, x, y, z, r) => circ(r, 40).map((q) => (ax === "x" ? P(x, y + q.u, z + q.v) : P(x + q.u, y, z + q.v)));
  // a tyre on its rim, its near face w in front of (x, y, z)
  const wheel = (p, ax, x, y, z, R, w, rim = 0.6) => {
    const n = ax === "x" ? [x + w, y, z] : [x, y + w, z];
    line(p, poly(hull(loop(ax, x, y, z, R).concat(loop(ax, ...n, R)))), "sil");
    line(p, poly(loop(ax, ...n, R - 0.9)));
    line(p, poly(loop(ax, ...n, R * rim)), "");
    return n;
  };
  // a profile pushed along y, convex
  const slabY = (p, pts, y0, y1, cls = "sil") => line(p, poly(hull(pts.flatMap(([x, z]) => [P(x, y0, z), P(x, y1, z)]))), cls);
  const shift = (el, dx, dy, dz) => { const a = P(0, 0, 0), b = P(dx, dy, dz); el.setAttribute("transform", `translate(${(b[0] - a[0]).toFixed(2)} ${(b[1] - a[1]).toFixed(2)})`); };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, line, path, box, cyl, tube, fy, fx, loop, wheel, slabY, shift };
}

const CX = 24, LIFT = 4.8, YA = 30, YB = 66, WX = [41, 89], REST = [0, 6], FAV = 1, FULL = 28;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, path, box, cyl, tube, fx, loop, wheel, slabY, shift } = kit(svg, 1.74, 116, 108, 84);
  let reach = value;
  const stack = (x, y, n, r = 10) => { for (let k = 0; k < n; k++) cyl(g, x, y, r, k * 5.6, k * 5.6 + 5.2, 1); line(g, poly(circ(r * 0.58, 32).map((q) => P(x + q.u, y + q.v, n * 5.6 - 0.4))), ""); };

  // the tyre rack: two rails, a row of tyres along them, each free to slide out
  box(g, 14, 0, 112, 8, 48, 50, 0.8, 0.5);
  for (const x of [24, 43.5, 63, 82.5, 102]) wheel(g, "y", x, 1, 60, 9.4, 6, 0.58);
  for (const x of [14, 110]) box(g, x, 6, x + 2, 8, 0, 72, 0.5, 0.4);
  // the compressor and the hose reel above it
  for (const y of [24, 50]) box(g, 5, y, 15, y + 3, 0, 4, 0.6, 0.4);
  tube(g, [[10, 26, 11], [10, 51, 11]], 7); path(g, [[15.4, 30, 15], [15.4, 48, 15]]);
  box(g, 5, 31, 15, 44, 18, 27, 1.6); cyl(g, 10, 48, 1.6, 18, 23, 0);
  wheel(g, "x", 0, 64, 56, 12, 6, 0.74); line(g, poly(loop("x", 6, 64, 56, 3)), "");
  path(g, Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [6, 76 - 2 * t, 56 - 44 * Math.sin(t * Math.PI * 0.5) * (1 - 0.1 * t)]; }), "nf");
  tube(g, [[6, 74, 16], [6, 74, 10]], 1.2);

  // the car on its stands: body, cabin, glass, lamps, arches with their hubs
  for (const x of [58, 72]) { box(g, x, YB - 12, x + 7, YB - 5, 0, 2, 1); tube(g, [[x + 3.5, YB - 8.5, 2], [x + 3.5, YB - 8.5, LIFT + 14]], [2.4, 1.3]); }
  const pts = (a) => a.map(([x, z]) => [x + CX, z + LIFT]);
  const car = mk("g", {}, g);
  slabY(car, pts([[0, 8], [1, 5], [81, 5], [83, 8], [82, 16], [72, 20], [4, 21], [0, 17]]), YA, YB);
  path(car, pts([[1, 14], [81.6, 14]]).map(([x, z]) => [x, YB, z]));
  const roof = (y0, y1) => poly(hull([[8, y0, 20.6], [66, y0, 20.2], [8, y1, 20.6], [66, y1, 20.2], [18, y0 + 4, 34], [44, y0 + 4, 34], [18, y1 - 4, 34], [44, y1 - 4, 34]].map(([x, y, z]) => P(x + CX, y, z + LIFT))));
  line(car, roof(YA + 1, YB - 1), "sil");
  // glass: y leans in with height
  const lean = (z) => YB - 1 - 4 * clamp((z - 20.4) / 13.6, 0, 1), glass = (q) => line(car, poly(fillet(q.map(([x, z]) => P(x + CX, lean(z), z + LIFT)), [1.6, 1.6, 1.6, 1.6], 3)), "");
  glass([[13.4, 22], [30, 22], [30, 32], [20, 32]]); glass([[32.4, 22], [59, 22], [44.4, 32], [32.4, 32]]);
  line(car, poly(fillet([[62.6, YA + 4, 22], [62.6, YB - 4, 22], [46.6, YB - 7, 32.6], [46.6, YA + 7, 32.6]].map(([x, y, z]) => P(x + CX, y, z + LIFT)), [1.6, 1.6, 1.6, 1.6], 3)), "");
  for (const y of [YA + 3, YB - 10]) line(car, fx(CX + 82.6, y, LIFT + 10.6, y + 7, LIFT + 14.4, 1.6), "");
  line(car, fx(CX + 82.8, YA + 12, LIFT + 7.6, YB - 12, LIFT + 12, 1)); path(car, [[CX + 31.2, YB, LIFT + 8], [CX + 31.2, YB, LIFT + 20]]); path(car, [[CX + 25, YB, LIFT + 17], [CX + 29, YB, LIFT + 17]], "nf");
  const ZW = LIFT + 5, R = 9.4;
  const wheels = WX.map((x, k) => {
    line(car, open(circ(11, 48).filter((q) => q.v >= 0).sort((a, b) => a.u - b.u).map((q) => P(x + q.u, YB, ZW + q.v))) + "Z", "");
    line(car, poly(hull(loop("y", x, YB - 3, ZW, 4.6).concat(loop("y", x, YB, ZW, 4.6)))), ""); line(car, poly(loop("y", x, YB, ZW, 1.8)));
    const guide = line(car, "", "nf dash"), el = mk("g", {}, g);
    const n = wheel(el, "y", x, YB - 4, ZW, R, 6.4, 0.64), y = n[1];
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 + 0.3, c = Math.cos(a), s = Math.sin(a); path(el, [[x + 1.8 * c, y, ZW + 1.8 * s], [x + 5.8 * c, y, ZW + 5.8 * s]], "nf"); }
    line(el, poly(loop("y", x, y, ZW, 1.8)), "");
    return { el, sil: el.firstChild, sp: spring(REST[k]), sx: P(x, YB, ZW)[0], last: NaN };
  });
  // stacks of tyres in the near corner and by the wall
  stack(13, 92, 4);

  const rise = spring(0);
  let lastZ = NaN;
  const B = register(stage, (dt) => {
    let m = false;
    for (const w of wheels) {
      if (stepS(w.sp, dt)) m = true;
      if (w.sp.x === w.last) continue;
      shift(w.el, 0, w.last = w.sp.x, 0);
    }
    if (stepS(rise, dt)) m = true;
    if (rise.x !== lastZ) shift(car, 0, 0, lastZ = rise.x);
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    let act = FAV;
    if (p) act = Math.abs(p[0] - wheels[0].sx) < Math.abs(p[0] - wheels[1].sx) ? 0 : 1;
    wheels.forEach((w, k) => {
      w.sp.t = p ? FULL * reach * (k === act ? 1 : 0.55) : REST[k];
      w.sil.classList.toggle("hi", k === act);
    });
    rise.t = p ? 13 * reach : 0;
    read.textContent = p ? Math.round(wheels[act].sp.t * 3) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "tyreshop",
  means: "A tyre shop: the car goes up on its stands and its wheels roll off toward the pointer, the nearer one farthest.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.9, 1],
  tour: [[150, 200], [235, 245], [190, 220], null],
  mount,
});
