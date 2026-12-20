/**
 * Therapy room: two armchairs with a low round table between them, a chaise
 * along the wall under a clock, a tall window and a big plant in the corner.
 * Towards the middle of the room the armchairs turn to face each other; away
 * from it they turn out again. At rest both look into the room, each a little
 * askew, one bright. The slider is how far round they turn.
 *
 * The pattern: one nearness, read on the floor's plane, which never moves; a
 * spring a chair; paint order within a chair follows its angle.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and the builders: boxes, turned boxes, drums, wall panels, lines and rods, all rounded, all opaque. */
function kit(svg, S, W, D, H) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-4, D, -4], [W, -4, -4], [W, D, -4], [-4, -4, H], [-4, D, H], [W, -4, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (to, d, cls = "nf lo") => mk("path", { class: cls, d }, to);
  const set = (s, T, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, T(a), T(b), z0, z1));
    return s;
  };
  const box = (to, ...q) => set(solid(to), (r) => r, ...q);
  // a box in a frame of its own, turned by a and standing at cx, cy
  const turn = (cx, cy, a) => (ring) => {
    const c = Math.cos(a), s = Math.sin(a);
    return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const tube = (s, x, y, R, z0, z1) => { put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1)); return s; };
  const drum = (to, ...q) => tube(solid(to), ...q);
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => path(to, poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))), cls);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => path(to, poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))), cls);
  const line = (to, pts, cls) => path(to, open(pts.map((q) => P(...q))), cls);
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 24).map((q) => [a + q.u, b + q.v]); };
  const rodD = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const rod = (to, pts, r, cls = "sil") => path(to, rodD(pts, r), cls);
  const shell = () => {
    box(g, -4, -4, W, D, -4, 0, 2);
    box(g, -4, -4, 0, D, 0, H, 0.8);
    box(g, 0, -4, W, 0, 0, H, 0.8);
  };
  return { C, P, front, g, path, set, box, turn, at, tube, drum, onX, onY, line, rodD, rod, shell };
}
const DEG = Math.PI / 180, MID = [62, 66];
const CH = [{ x: 34, y: 84, out: 62, to: -38, rest: 48 }, { x: 89, y: 47, out: 30, to: 142, rest: 34 }];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, path, set, box, turn, drum, onX, line, rod, shell } = kit(svg, 1.94, 118, 108, 78);
  let reach = value;
  shell();
  // the window and the long curtains
  onX(g, 0, 46, 18, 92, 68, 1.2, "sil"); onX(g, 0, 48.4, 20.4, 89.6, 65.6, 0.8, "nf lo");
  line(g, [[0, 69, 20], [0, 69, 66]]); line(g, [[0, 48, 50], [0, 90, 50]]);
  for (const [a, b] of [[36, 50], [88, 102]]) {
    const w = (z) => Array.from({ length: 33 }, (_, i) => P(3 + 1.6 * Math.sin((i / 32) * Math.PI * 8), lerp(a, b, i / 32), z));
    path(g, poly([...w(70), ...w(3).reverse()]), "sil");
    for (let k = 0; k < 4; k++) { const y = lerp(a, b, (k + 0.25) / 4); line(g, [[4.6, y, 5], [4.6, y, 69]]); }
  }
  rod(g, [[3, 33, 71], [3, 105, 71]], 1);
  // the clock
  const face = (r, cls) => path(g, poly(circ(r, 48).map((q) => P(82 + q.u, 0, 60 + q.v))), cls);
  face(11.5, "sil"); face(9.6);
  line(g, [[82, 0, 66.6], [82, 0, 60], [87, 0, 57.6]], "nf sil");
  for (let k = 0; k < 4; k++) { const c = Math.cos(k * 90 * DEG), s = Math.sin(k * 90 * DEG); line(g, [[82 + 7.4 * c, 0, 60 + 7.4 * s], [82 + 8.8 * c, 0, 60 + 8.8 * s]]); }
  // the plant: pot and broad leaves
  const leaf = (x, y, z, len, up, dir, w) => {
    const c = Math.cos(dir * DEG), s = Math.sin(dir * DEG), mid = (t) => [x + c * len * t, y + s * len * t, z + up * Math.sin(t * 1.9)];
    const side = (k) => Array.from({ length: 13 }, (_, i) => { const t = i / 12, m = mid(t), v = k * w * Math.sin(Math.PI * Math.pow(t, 0.8)); return P(m[0] - s * v, m[1] + c * v, m[2]); });
    path(g, poly([...side(1), ...side(-1).reverse()]), "sil");
    path(g, open(Array.from({ length: 13 }, (_, i) => P(...mid((i / 12) * 0.92)))));
  };
  const px = 17, py = 18;
  for (const a of [[14, 40, 225, 5], [14, 30, 160, 5], [14, 30, 290, 5]]) leaf(px, py, 18, ...a);
  for (const a of [[12, 36, 135, 5], [12, 36, -45, 5], [18, 22, 110, 5], [18, 22, -20, 5]]) leaf(px, py, 18, ...a);
  drum(g, px, py, 8, 0, 15); drum(g, px, py, 9, 15, 19);
  leaf(px, py, 19, 14, 26, 45, 5.5);
  // the chaise along the wall: legs, seat, the raised head end and a bolster
  for (const [x, y] of [[50, 24], [107, 8], [107, 24]]) rod(g, [[x, y, 0.8], [x, y, 5]], 1.2);
  box(g, 46, 5, 111, 28, 5, 11, 3); box(g, 47, 5, 110, 28, 11, 17, 3);
  path(g, poly(hull([5, 28].flatMap((y) => [[45, 17], [40, 31], [43, 34], [47, 33], [64, 17.4]].map(([x, z]) => P(x, y, z))))), "sil");
  line(g, [[47, 5, 33], [47, 28, 33], [64, 28, 17.4]]);
  rod(g, [[52, 9, 32], [52, 24, 32]], 3);
  // the rug, the chairs, the table with its box of tissues and a glass
  path(g, poly(circ(1, 72).map((q) => P(MID[0] + 43 * q.u, MID[1] + 37 * q.v, 0))));
  const chairs = CH.map((c, k) => {
    const G = mk("g", {}, g), [back, l, r, seat, cush] = [0, 0, 0, 0, 0].map(() => solid(G));
    return { ...c, k, G, back, l, r, seat, cush, sp: spring(c.rest), last: NaN };
  });
  drum(g, ...MID, 6, 0, 1.6); drum(g, ...MID, 1.8, 1.6, 12); drum(g, ...MID, 11, 12, 14);
  box(g, 57, 60, 66, 66, 14, 18.6, 1);
  path(g, poly([[59.4, 18.6], [58.6, 23.4], [61.6, 21.6], [64.4, 24], [63.8, 18.6]].map(([x, z]) => P(x, 63, z))), "sil");
  drum(g, 66, 72, 1.9, 14, 19);

  function draw(c) {
    if (c.sp.x === c.last) return;
    c.last = c.sp.x;
    const a = c.last * DEG, T = turn(c.x, c.y, a);
    set(c.seat, T, -10, -9, 12, 9, 3, 11, 1.5);
    set(c.cush, T, -10, -8.6, 13, 8.6, 11, 15.5, 2.6);
    set(c.back, T, -16, -13, -9, 13, 3, 35, 3);
    set(c.l, T, -10, -14, 11, -8.6, 3, 21, 2.4);
    set(c.r, T, -10, 8.6, 11, 14, 3, 21, 2.4);
    // within the chair the far parts are painted first, whichever way it faces
    const rightNear = Math.cos(a) - Math.sin(a) > 0, toUs = Math.cos(a) + Math.sin(a) > 0, key = (rightNear ? 1 : 0) + (toUs ? 2 : 0);
    if (key === c.key) return;
    c.key = key;
    const mid = [rightNear ? c.l : c.r, c.seat, c.cush, rightNear ? c.r : c.l];
    c.G.append(...(toUs ? [c.back, ...mid] : [...mid, c.back]).map((s) => s.g));
  }
  const B = register(stage, (dt) => { let m = false; for (const c of chairs) { if (stepS(c.sp, dt)) m = true; draw(c); } return m; });
  bag.add(B.unregister);
  function aim(p) {
    let on = 0, t = 0;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 8);
      t = clamp(1.35 - Math.hypot(x - MID[0], y - MID[1]) / 62, 0, 1) * reach;
      on = Math.hypot(x - CH[0].x, y - CH[0].y) < Math.hypot(x - CH[1].x, y - CH[1].y) ? 0 : 1;
    }
    for (const c of chairs) {
      c.sp.t = p ? lerp(c.out, c.to, t) : c.rest;
      for (const s of [c.back, c.l, c.r, c.cush]) s.sil.classList.toggle("hi", c.k === on);
    }
    read.textContent = p ? Math.round(t * 100) + "°" : "rest";
    B.wake();
  }
  aim(null);
  chairs.forEach(draw);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "counsellingroom",
  means: "A therapy room: two armchairs turn to face each other as the pointer nears the table between them, and turn out as it leaves.",
  rules: [1, 3, 5, 6],
  range: [0.4, 1, 1],
  tour: [[190, 224], [330, 220], [140, 215], null],
  mount,
});
