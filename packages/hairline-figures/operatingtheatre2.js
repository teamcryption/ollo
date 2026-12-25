/**
 * Operating theatre: an operating table on its column, and above it a ceiling
 * canopy with a central pole carrying two big surgical lamps, each a long arm,
 * a drop and a wide dome head with a sterile handle. The pointer's place on
 * the floor swings both arms round the pole so the two heads close in on that
 * spot from either side; the head nearer the pointer is bright. At rest the
 * heads hang apart over the table. The slider is how wide the two lamps stand.
 *
 * The pattern: a continuous aim per arm on a spring; the hit is on the floor.
 */
const { Cam, circ, facing, fit, hull, poly, prism, proj, rings, spring, stepS, unproj, disposer, mk, pointer, put, register, solid } = HL;

const D = Math.PI / 180, S = 2.05, ARM = 44, ZC = 116, RH = 17;
const ZA = [100, 92], ZH = [62, 56], REST = [128, 18];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let spread = value;
  const C = Cam(45, 0.5, S);
  const ext = [[0, 0, ZC + 4]];
  for (let a = 0; a < 360; a += 30) ext.push([(ARM + RH) * Math.cos(a * D), (ARM + RH) * Math.sin(a * D), ZH[1] - 8], [(ARM + RH) * Math.cos(a * D), (ARM + RH) * Math.sin(a * D), ZA[0]]);
  ext.push([-38, -12, 0], [38, 12, 0]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const ring = (r, cx, cy, z, n = 40) => circ(r, n).map((q) => P(cx + q.u, cy + q.v, z));
  const cyl = (s, cx, cy, r0, z0, r1, z1, cr) => { s.sil.setAttribute("d", poly(hull(ring(r0, cx, cy, z0).concat(ring(r1, cx, cy, z1))))); s.cr.setAttribute("d", cr ? poly(ring(r1 - cr, cx, cy, z1)) : ""); return s; };
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // the table: base, column, top with a head rest and a folded arm board
  box(-14, -9, 14, 9, 0, 3, 4, 1.2);
  cyl(solid(g), 0, 0, 4.5, 3, 4.5, 30, 0);
  box(-34, -10, 30, 10, 30, 34, 3, 1.2);
  box(-6, 10, 2, 24, 31, 33.5, 2, 0.8);
  box(-40, -7, -34, 7, 31, 34, 2.5, 0.9);
  box(-26, -8, 26, 8, 34, 36, 3.5, 1.1);
  // the ceiling: canopy and pole, as one group so it can be reordered
  const hub = mk("g", {}, g);
  cyl(solid(hub), 0, 0, 3.2, ZA[1] - 3, 3.2, ZC - 2, 0);
  cyl(solid(hub), 0, 0, 13, ZC - 2, 10, ZC + 4, 1.6);
  cyl(solid(hub), 0, 0, 5, ZA[0] - 3, 5, ZA[0] + 1, 1);
  const lamps = [0, 1].map((i) => {
    const grp = mk("g", {}, g);
    const L = { i, grp, sp: spring(REST[i]), last: NaN, key: 0 };
    L.handle = solid(grp); L.head = solid(grp); L.drop = solid(grp); L.arm = solid(grp);
    return L;
  });
  const bar = (s, a, z) => {
    const c = Math.cos(a), sn = Math.sin(a), pts = [];
    for (const t of [0, ARM]) pts.push(...ring(2.6, t * c, t * sn, z, 16), ...ring(2.6, t * c, t * sn, z - 3.4, 16));
    s.sil.setAttribute("d", poly(hull(pts)));
  };
  function draw(L) {
    const a = L.sp.x;
    if (Math.abs(a - L.last) < 0.05) return false;
    L.last = a;
    const r = a * D, hx = ARM * Math.cos(r), hy = ARM * Math.sin(r), z = ZA[L.i], zh = ZH[L.i];
    bar(L.arm, r, z);
    cyl(L.drop, hx, hy, 2.2, zh + 12, 2.2, z - 2, 0);
    cyl(L.head, hx, hy, RH, zh, 9, zh + 13, 2);
    cyl(L.handle, hx, hy, 3, zh - 7, 3, zh, 0);
    L.key = hx + hy;
    return true;
  }
  function order() {
    const items = [...lamps, { grp: hub, key: 0 }].sort((p, q) => p.key - q.key);
    for (const it of items) g.append(it.grp);
  }

  const B = register(stage, (dt) => {
    let m = false, re = false;
    for (const L of lamps) { if (stepS(L.sp, dt)) m = true; if (draw(L)) re = true; }
    if (re) order();
    return m;
  });
  bag.add(B.unregister);

  const wrap = (a) => a - 360 * Math.round(a / 360);
  let over = null;
  function retarget() {
    let near = 0;
    if (over) {
      const phi = Math.atan2(over[1], over[0]) / D, half = 70 * spread / 2;
      lamps.forEach((L, i) => { const aim = phi + (i ? half : -half); L.sp.t += wrap(aim - L.sp.t); });
      const d = lamps.map((L) => Math.hypot(over[0] - ARM * Math.cos(L.sp.t * D), over[1] - ARM * Math.sin(L.sp.t * D)));
      near = d[1] < d[0] ? 1 : 0;
    } else lamps.forEach((L, i) => { L.sp.t += wrap(REST[i] - L.sp.t); });
    lamps.forEach((L, i) => L.head.sil.classList.toggle("hi", i === near));
    read.textContent = over ? ((Math.round(lamps[0].sp.t) % 360) + 360) % 360 + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > ARM + RH + 24 || r < 3 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { spread = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "operatingtheatre2",
  means: "Two surgical lamps on ceiling arms above an operating table: both arms swing so the heads close in on the pointer from either side.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.6],
  tour: [[171, 209], [215, 300], [200, 260], null],
  mount,
});
