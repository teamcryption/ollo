/**
 * Bathroom renovation: two walls and a floor, cut open. The left wall is
 * tiled to half height round a window; the right wall is bare studs with the
 * new pipes run up them to a shower head and mixer, a bath sits on two boards
 * and two piles of tiles wait on the floor. The pointer on the right wall
 * says how far to tile: tiles lift off the piles and fly flat onto the wall,
 * the nearest first, covering the pipes. At rest a few are up, the last
 * bright. The slider is the stagger.
 *
 * The pattern: a discrete count, one tween per tile, staggered by distance.
 */
const {
  Cam, clamp, circ, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const T = 16, TH = 14.5, NC = 6, NR = 4, Z0 = 2, REST = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-6, -6, -4], [104, 104, -4], [104, -6, -4], [-6, 104, -4], [-6, -6, 64]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const s = solid(par), [R, I] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, R, I, z0, z1)); return s; };
  const ln = (par, pts, cls = "nf lo") => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, par);
  const face = (par, pts, cls = "nf lo") => mk("path", { d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => 1.2), 3)), class: cls }, par);
  box(g, -6, -6, 104, 104, -4, 0, 4, 1.2);
  box(g, -6, -6, 0, 104, 0, 64, 1, 0.6);
  box(g, -6, -6, 104, 0, 0, 64, 1, 0.6);
  // left wall: tiles to half height, a window above
  let lt = "";
  for (let y = 4; y < 100; y += T) lt += seg(P(0, y, Z0), P(0, y, Z0 + 2 * TH));
  for (let z = Z0; z <= Z0 + 2 * TH + 0.1; z += TH) lt += seg(P(0, 4, z), P(0, 100, z));
  mk("path", { class: "nf lo", d: lt }, g);
  face(g, [[0, 52, 36], [0, 80, 36], [0, 80, 56], [0, 52, 56]], "nf");
  mk("path", { class: "nf lo", d: seg(P(0, 66, 36), P(0, 66, 56)) }, g);
  // right wall: studs, and the pipes up them
  let st = "";
  for (let x = 4; x < 100; x += 19) st += seg(P(x, 0, 0), P(x, 0, 64)) + seg(P(x + 3, 0, 0), P(x + 3, 0, 64));
  st += seg(P(0, 0, 32), P(100, 0, 32));
  mk("path", { class: "nf lo", d: st }, g);
  const pipe = (pts) => mk("path", { class: "sil", d: poly(hull(pts.flatMap(([x, z]) => [P(x - 1.2, 0.5, z - 1.2), P(x + 1.2, 0.5, z - 1.2), P(x - 1.2, 0.5, z + 1.2), P(x + 1.2, 0.5, z + 1.2)]))) }, g);
  pipe([[62, 0], [62, 28]]); pipe([[70, 0], [70, 28]]); pipe([[62, 28], [70, 28]]); pipe([[66, 28], [66, 54]]); pipe([[30, 0], [30, 12]]); pipe([[30, 12], [62, 12]]);

  const wall = mk("g", {}, g), pile = mk("g", {}, g);
  // the bath on its boards, along the left wall
  for (const y of [26, 74]) box(g, 4, y, 36, y + 5, 0, 4, 0.6, 0.5);
  const bath = box(g, 6, 22, 34, 84, 4, 22, 10, 2.2);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(10, 26, 30, 80, 8, 6), 22)) }, bath.g);
  // the shower head and mixer stay in front of the tiles
  const fixt = mk("g", {}, g);
  const fly = mk("g", {}, g);
  box(fixt, 62, 0, 70, 3, 24, 32, 1.5, 0.6);
  box(fixt, 65, 0, 67, 10, 53, 55, 0.6, 0.4);
  box(fixt, 61, 8, 71, 14, 49, 52, 2.5, 0.8);
  // a bucket of adhesive
  box(g, 82, 30, 94, 42, 0, 11, 5, 1);

  const tiles = [];
  for (let c = 0; c < NC; c++) for (let r = 0; r < NR; r++) tiles.push({ x: 2 + c * T, z: Z0 + r * TH, c, r });
  tiles.sort((a, b) => a.c - b.c || a.r - b.r).forEach((t, i) => {
    t.i = i;
    const q = i - REST;
    t.home = mk("g", {}, wall);
    if (q >= 0) { t.s = [q % 2 ? 72 : 46, 62 + (q % 2 ? 6 : 0), 1.2 * Math.floor(q / 2)]; t.slot = mk("g", {}, pile); }
    t.el = solid(t.slot || t.home); t.tw = tween(t.slot ? 0 : 1); t.last = NaN; t.mid = P(t.x + T / 2, 0, t.z + TH / 2);
  });
  tiles.filter((t) => t.slot).sort((a, b) => a.s[2] - b.s[2] || a.s[0] - b.s[0]).forEach((t) => pile.appendChild(t.slot));

  function draw(t, u) {
    if (u === t.last) return;
    t.last = u;
    const q = t.s || [t.x, 0, t.z], a = (Math.PI / 2) * u;
    const ox = lerp(q[0], t.x + 0.3, u), oy = lerp(q[1], 1.2, u) + Math.sin(Math.PI * u) * 18, oz = lerp(q[2], t.z, u) + Math.sin(Math.PI * u) * 10;
    const V = [0, -Math.cos(a) * (TH - 0.6), Math.sin(a) * (TH - 0.6)], N = [0, Math.sin(a) * 1.2, Math.cos(a) * 1.2], pts = [];
    for (const du of [0, T - 0.6]) for (const dv of [0, 1]) for (const dn of [0, 1]) pts.push(P(ox + du, oy + V[1] * dv + N[1] * dn + (u < 1 ? 0 : 0), oz + V[2] * dv + N[2] * dn));
    const h = hull(pts);
    t.el.sil.setAttribute("d", poly(fillet(h, h.map(() => 0.8), 3)));
    const par = u < 0.002 && t.slot ? t.slot : u > 0.985 ? t.home : fly;
    if (t.el.g.parentNode !== par) par.appendChild(t.el.g);
  }
  const B = register(stage, (_dt, now) => { let m = false; for (const t of tiles) { draw(t, tval(t.tw, now)); if (!tdone(t.tw, now)) m = true; } return m; });
  bag.add(B.unregister);

  let act = -2;
  function set(n, p) {
    if (n === act) return;
    const now = performance.now(), m = n < 0 ? REST : n;
    act = n;
    for (const t of tiles) {
      if (t.slot) tset(t.tw, t.i < m ? 1 : 0, now, p ? Math.min(14, Math.hypot(t.mid[0] - p[0], t.mid[1] - p[1]) / 12) * stag : 0);
      t.el.sil.classList.toggle("hi", t.i === m - 1);
    }
    read.textContent = n < 0 ? "rest" : n + " tiles";
    B.wake();
  }
  // the hit: on the right wall's plane, which never moves; the tile under it and all before it
  const o = P(0, 0, 0), ux = P(1, 0, 0), kz = o[1] - P(0, 0, 1)[1];
  function hit([sx, sy]) {
    const x = (sx - o[0]) / (ux[0] - o[0]), z = (o[1] + (ux[1] - o[1]) * x - sy) / kz;
    if (x < 0 || x > 100 || z < 0 || z > 64) return -1;
    const c = clamp(Math.floor((x - 2) / T), 0, NC - 1), r = clamp(Math.floor((z - Z0) / TH), 0, NR - 1);
    return Math.max(REST + 1, c * NR + r + 1);
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p), p), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "plumbingwall",
  means: "A bathroom half done: the pointer on the bare wall says how far to tile, and tiles fly off the piles to cover the pipes.",
  rules: [1, 2, 5, 6],
  range: [0, 35, 60],
  tour: [[240, 140], [290, 125], [326, 115], null],
  mount,
});
