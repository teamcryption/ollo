/**
 * Maintenance mode: a browser window standing on a site slab, one of its page
 * blocks missing, with a scaffold and ladder against one end and cones in
 * front. A small tower crane holds the new block on its hook. The pointer is
 * where the jib should aim: it slews there on a spring, and aimed at the
 * window it sets the block into the gap. At rest the block hangs just in
 * front of its gap, bright. The page's other blocks stand proud while the
 * crane is away and settle as it comes in. The slider is how quickly the crane slews.
 *
 * The pattern: a continuous aim (spotlights); the hit is on the ground.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = -50, PY = 32, TOP = 92, REACH = 58, A0 = -31, A1 = 34, REST = 2;
const GW = 32, GH = 24, GX = PX + REACH * Math.cos(rad(A0)) - GW / 2, GZ = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[-64, -14, -5], [60, 64, -5], [60, -14, -5], [-64, 64, -5], [PX, PY, TOP + 14], [0, 0, TOP + 8]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const path = (cls, d, par = g) => mk("path", { class: cls, d: d || "" }, par);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 0.9, par = g) => {
    const s = solid(par);
    put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1));
    return s;
  };
  /** A rounded plate w × h × t in any frame M(a, b, c); its face is at c = t. */
  const slab = (M, w, h, t, r = 2, b = 1.2) => ({
    sil: poly(hull([0, t].flatMap((c) => rrect(0, 0, w, h, r, 4).map((q) => M(q.u, q.v, c))))),
    crease: poly(rrect(b, b, w - b, h - b, Math.max(r - b, 0.4), 4).map((q) => M(q.u, q.v, t))),
  });
  /** A round bar of radius r along a line of world points. */
  const K1 = Math.hypot(P(1, -1, 0)[0] - P(0, 0, 0)[0], 0) / Math.SQRT2;
  const tube = (w, r) => {
    const p = w.map((q) => P(...q)), L = [], R = [];
    p.forEach((c, i) => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / n) * r * K1, ny = ((b[0] - a[0]) / n) * r * K1;
      L.push([c[0] + nx, c[1] + ny]);
      R.push([c[0] - nx, c[1] - ny]);
    });
    return poly(L.concat(R.reverse()));
  };
  const bar = (a, b, r = 0.9) => path("", tube([a, b], r));
  box(-64, -14, 60, 64, -5, 0, 8, 1.6);

  // the window: a thick slab, its title bar, three buttons, and the page's blocks
  const face = (x, z, y = 0) => (a, b, c) => P(x + a, y + c, z + b);
  put(solid(g), slab(face(-48, 0, -8), 102, 78, 8, 5, 1.6));
  path("nf", seg(P(-46, 0, 66), P(52, 0, 66)));
  for (const x of [-41, -34, -27]) path("nf", poly(circ(2, 14).map((q) => P(x + q.u, 0, 71.5 + q.v))));
  path("nf lo", poly(rrect(-18, 69, 46, 74, 2.4, 4).map((q) => P(q.u, 0, q.v))));
  const tiles = [[-42, 46, 62, 14, 8], [-42, 8, 18, 32, 14]].map(([x, z, w, h, out]) => ({ x, z, w, h, out, s: solid(g) }));
  path("nf dash", poly(rrect(GX, GZ - 6, GX + GW, GZ + GH, 2, 4).map((q) => P(q.u, 0, q.v))));

  // the crane's mast, braced, left of the window
  box(PX - 8, PY - 8, PX + 8, PY + 8, 0, 5, 2, 1);
  box(PX - 3.5, PY - 3.5, PX + 3.5, PY + 3.5, 5, TOP - 4, 1, 0.6);
  const zig = [];
  for (let z = 8, k = 0; z < TOP - 14; z += 8, k++) zig.push(seg(P(PX + (k % 2 ? 3 : -3), PY + 3.5, z), P(PX + (k % 2 ? -3 : 3), PY + 3.5, z + 8)));
  path("nf lo", zig.join(""));

  // the hanging block goes here; the scaffold stands on the near side of it
  const cable = path("nf"), block = solid(g), marks = path("nf lo");
  for (const [x, y] of [[27, 6], [52, 6]]) bar([x, y, 0], [x, y, 84]);
  for (const z of [30, 58]) box(25, 4, 55, 24, z, z + 2.6, 1, 0.6);
  for (const [x, y] of [[27, 22], [52, 22]]) bar([x, y, 0], [x, y, 84]);
  bar([27, 22, 70], [52, 22, 70], 0.7);
  bar([33, 34, 0], [33, 22, 62]);
  bar([42, 34, 0], [42, 22, 62]);
  path("nf", Array.from({ length: 9 }, (_, i) => { const t = (i + 1) / 10.5; return seg(P(33, 34 - 12 * t, 62 * t), P(42, 34 - 12 * t, 62 * t)); }).join(""));
  for (const [x, y] of [[26, 54], [48, 50]]) {
    box(x - 5.5, y - 5.5, x + 5.5, y + 5.5, 0, 1.6, 1.5, 0.7);
    const ring = (r, z) => circ(r, 20).map((q) => P(x + q.u, y + q.v, z));
    path("sil", poly(hull(ring(4, 1.6).concat(ring(1, 15)))));
    path("nf lo", [[2.9, 6.5], [2.1, 10]].map(([r, z]) => poly(ring(r, z))).join(""));
  }
  const jib = mk("g", {}, g), cab = box(PX - 5, PY - 5, PX + 5, PY + 5, TOP - 4, TOP + 4, 2, 0.8);
  path("", tube([[PX, PY, TOP + 4], [PX, PY, TOP + 14]], 1), cab.g);
  const arm = path("sil", "", jib), lace = path("nf lo", "", jib), cw = solid(jib), stays = path("nf");

  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    const M = (u, v, w) => P(PX + u * c - v * s, PY + u * s + v * c, TOP + w);
    arm.setAttribute("d", poly(hull([[-22, -2], [72, -2], [72, 2], [-22, 2]].flatMap(([u, v]) => [M(u, v, 0), M(u, v, 3)]))));
    lace.setAttribute("d", Array.from({ length: 11 }, (_, i) => seg(M(5 + i * 6, i % 2 ? 2 : -2, 3), M(11 + i * 6, i % 2 ? -2 : 2, 3))).join(""));
    put(cw, slab((u, v, w) => M(-24 + u, -5 + v, -9 + w), 12, 10, 11, 1.5, 0.8));
    stays.setAttribute("d", seg(P(PX, PY, TOP + 14), M(60, 0, 3)) + seg(P(PX, PY, TOP + 14), M(-18, 0, 3)));
    // the page is drawn apart for the work, and closes up as the block goes home
    const apart = clamp((a - A0) / (A1 - A0), 0, 1);
    for (const t of tiles) put(t.s, slab(face(t.x, t.z), t.w, t.h, 3 + t.out * apart, 2));
    const x = PX + REACH * c, y = PY + REACH * s, z = GZ - 3 + lerp(0, 12, clamp((a - A0) / 30, 0, 1)), Q = (u, v, w) => P(x - GW / 2 + u, y - 2 + w, z + v);
    put(block, slab(Q, GW, GH, 5, 2));
    marks.setAttribute("d", seg(Q(6, 16, 5), Q(26, 16, 5)) + seg(Q(6, 11, 5), Q(26, 11, 5)) + seg(Q(6, 6, 5), Q(17, 6, 5)));
    const hook = P(x, y, z + GH + 12);
    cable.setAttribute("d", seg(P(x, y, TOP), hook) + seg(hook, Q(4, GH, 2)) + seg(hook, Q(GW - 4, GH, 2)));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);
  block.sil.classList.add("hi");

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], 0);
    ang.t = q ? clamp(Math.atan2(q[1] - PY, Math.max(q[0] - PX, 4)) * 180 / Math.PI, A0, A1) : REST;
    read.textContent = q ? Math.round(ang.t - A0) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "maintenancemode",
  means: "A web page under repair: the crane slews to the pointer and sets the missing page block into its gap.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 228], [260, 222], [298, 194], null],
  mount,
});
