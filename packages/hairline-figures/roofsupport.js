/**
 * Roof support shield: a longwall shield, two base pontoons, a caving shield
 * sloping down at the back, two hydraulic legs (a cylinder and its ram) and
 * the long canopy over them. The pointer raises the canopy by how high it is:
 * the rams run out of their cylinders and the shield swings up with it. At
 * rest the canopy sits part way, bright. The slider is how quickly.
 *
 * The pattern: a continuous level on a spring; the hit is the pointer's height
 * against two resting heights of the canopy, which never move.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H0 = 30, H1 = 62, REST = 40, LEGS = [-10, 10], LB = 2, LT = 10, CYL = 20;
const shift = (ring, dx, dy) => ring.map((q) => ({ ...q, u: q.u + dx, v: q.v + dy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-48, -16, 12], [-34, -16, H1 + 5], [40, 16, H1 + 5], [40, 16, H0], [26, 16, 0], [-38, 16, 0], [24, -16, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const pontoon = (y0, y1) => { const [a, b] = rings(-38, y0, 24, y1, 4, 1.2); put(solid(g), prism(P, front, a, b, 0, 8)); };

  // far pontoon, the caving shield, the far leg, near pontoon, near leg, canopy
  pontoon(-16, -4);
  const shield = solid(g);
  const legs = [];
  const mkLeg = (y) => legs.push({ y, cyl: mk("path", {}, g), ram: mk("path", {}, g) });
  mkLeg(LEGS[0]);
  pontoon(4, 16);
  mkLeg(LEGS[1]);
  const canopy = solid(g);
  canopy.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const tube = (x0, y, z0, x1, _y, z1, rr) => poly(hull(ringAt(P, shift(circ(rr, 20), x0, y), z0).concat(ringAt(P, shift(circ(rr, 20), x1, y), z1))));
  function draw() {
    if (sp.x === last) return;
    const h = (last = sp.x);
    // the shield: a thick plate from the canopy's tail down to the base's tail
    const zb = 12 + (h - H0) * 0.15, xb = -46 + (h - H0) * 0.1;
    const pl = [[-34, -15, h], [-34, 15, h], [xb, 15, zb], [xb, -15, zb]];
    shield.sil.setAttribute("d", poly(hull(pl.concat(pl.map(([x, y, z]) => [x, y, z - 3])).map((p) => P(...p)))));
    shield.cr.setAttribute("d", seg(P(-34, 15, h), P(xb, 15, zb)) + seg(P(xb, -6, zb - 3), P(-34, -6, 6)) + seg(P(xb, 6, zb - 3), P(-34, 6, 6)));
    // the legs: a fixed-length cylinder leaning toward the face, the ram out of it
    const dx = LT - LB, dz = h - 8, n = Math.hypot(dx, dz), cx = LB + (dx * CYL) / n, cz = 8 + (dz * CYL) / n;
    for (const l of legs) {
      l.cyl.setAttribute("d", tube(LB, l.y, 8, cx, l.y, cz, 4.5));
      l.ram.setAttribute("d", tube(cx - 0.4, l.y, cz - 1, LT, l.y, h, 2.8));
    }
    const [a, b] = rings(-34, -16, 40, 16, 4, 1.4);
    put(canopy, prism(P, front, a, b, h, h + 5));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const [cx0, y0] = P(4, 0, H0 + 5), y1 = P(4, 0, H1 + 5)[1];
  function hit([sx, sy]) {
    if (Math.abs(sx - cx0) > 150 || sy > y0 + 90 || sy < y1 - 40) return null;
    return clamp(H0 + ((y0 - sy) / (y0 - y1)) * (H1 - H0), H0, H1);
  }
  function aim(h) {
    sp.t = h ?? REST;
    read.textContent = h === null ? "rest" : Math.round(h * 5) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => aim(hit(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "roofsupport",
  means: "A longwall roof support shield: the higher the pointer, the further the legs push the canopy up.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[235, 230], [235, 139], [205, 70], null],
  mount,
});
