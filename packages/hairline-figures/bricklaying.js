/**
 * Bricklaying: the corner of a brick wall going up on its footing, each
 * course stepped back from the one below, a string line between two gauge
 * posts, a mortar board with its trowel and a pallet of loose bricks. The
 * pointer's height on the wall says how many courses to lay: bricks leave the
 * pallet and drop into their places, the nearest first, and the line goes up
 * with them. At rest three courses stand, the top one bright. The slider is
 * the stagger.
 *
 * The pattern: a discrete count, one tween per brick, staggered by distance.
 */
const {
  Cam, clamp, circ, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 16, W = 8, H = 6.8, N = 7, BASE = 3, ZF = 3;
// the bond: every brick's place, the corner brick turned on every other course
const BR = [];
for (let c = 0; c < N; c++) {
  const odd = c % 2, add = (x, y, w, d) => BR.push({ c, x, y, w, d });
  if (odd) add(0, 0, W, L); else add(0, 0, L, W);
  for (let x = odd ? W : L; x + L <= 80 - 8 * c + 0.1; x += L) add(x, 0, L, W);
  for (let y = odd ? L : W; y + L <= 72 - 8 * c + 0.1; y += L) add(0, y, W, L);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.98);
  fit(C, [[-7, -7, -4], [98, 98, -4], [98, -7, -4], [-7, 98, -4], [0, 0, ZF + N * H + 6]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const s = solid(par), [R, I] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, R, I, z0, z1)); return s; };
  const ln = (par, pts, cls = "nf lo") => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, par);
  const face = (par, pts, cls = "nf lo") => mk("path", { d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => 1.2), 3)), class: cls }, par);
  box(g, -7, -7, 98, 98, -4, 0, 5, 1.2);
  box(g, -3, -3, 88, 11, 0, ZF, 1, 0.7);
  box(g, -3, -3, 11, 80, 0, ZF, 1, 0.7);

  const wall = mk("g", {}, g);
  BR.forEach((b) => { b.home = mk("g", {}, wall); });
  // gauge posts and the string
  box(g, 85, 8, 88, 11, 0, 54, 0.5, 0.4);
  box(g, 8, 78, 11, 81, 0, 54, 0.5, 0.4);
  const string = mk("path", { class: "nf" }, g);
  // mortar board: legs, board, a heap and the trowel in it
  for (const [x, y] of [[24, 54], [42, 54], [24, 74], [42, 74]]) box(g, x, y, x + 3, y + 3, 0, 5, 0.5, 0.4);
  box(g, 20, 50, 49, 81, 5, 7, 1.5, 0.8);
  const heap = [[13, 0], [11, 3.5], [7, 7.5], [2.5, 9.5]].map(([r, z]) => ringAt(P, circ(r, 24).map((p) => ({ ...p, u: p.u + 32, v: p.v + 66 })), 7 + z));
  mk("path", { class: "sil", d: poly(hull(heap.flat())) }, g);
  ln(g, [[24, 72, 11], [30, 72, 13.5], [37, 70, 13]]);
  mk("path", { d: poly(fillet([P(36, 60, 17), P(45, 60, 11), P(40, 72, 11)], [1, 1, 1], 3)) }, g);
  ln(g, [[37, 62, 16], [34, 59, 21], [31, 55, 22]], "nf sil");
  // the pallet
  for (const y of [60, 73]) box(g, 46 + 5, y, 94, y + 4, 0, 2.5, 0.5, 0.4);
  box(g, 49, 58, 96, 79, 2.5, 4.5, 1, 0.6);
  const loose = BR.filter((b) => b.c >= BASE).reverse();
  const pile = mk("g", {}, g), fly = mk("g", {}, g);
  loose.forEach((b, i) => {
    const lv = Math.floor(i / 6), k = i % 6;
    b.s = [49.5 + (k % 3) * 15.5, 60 + Math.floor(k / 3) * 9, 4.5 + lv * H]; b.slot = mk("g", {}, pile);
  });
  BR.forEach((b) => { b.el = solid(b.slot || b.home); b.t = tween(b.slot ? 0 : 1); b.last = NaN; b.mid = P(b.x + b.w / 2, b.y + b.d / 2, ZF + (b.c + 0.5) * H); });

  function draw(b, t) {
    if (t === b.last) return;
    b.last = t;
    const z1 = ZF + b.c * H, q = b.s || [b.x, b.y, z1], w = lerp(L - 0.5, b.w, t), d = lerp(W, b.d, t);
    const x = lerp(q[0], b.x, t), y = lerp(q[1], b.y, t), z = lerp(q[2], z1, t) + Math.sin(Math.PI * t) * 26;
    const [r, i] = rings(x, y, x + w, y + d, 0.8, 0.8);
    put(b.el, prism(P, front, r, i, z, z + H));
    const par = t < 0.002 && b.slot ? b.slot : t > 0.985 ? b.home : fly;
    if (b.el.g.parentNode !== par) par.appendChild(b.el.g);
  }
  const line = tween(ZF + BASE * H);
  let lz = NaN;
  const B = register(stage, (_dt, now) => {
    let moving = !tdone(line, now);
    for (const b of BR) { draw(b, tval(b.t, now)); if (!tdone(b.t, now)) moving = true; }
    const z = tval(line, now);
    if (z !== lz) { lz = z; string.setAttribute("d", open([P(9.5, 81, z), P(9, 9, z), P(86, 9.5, z)])); }
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function lay(n, p) {
    if (n === act) return;
    const now = performance.now(), m = n < 0 ? BASE : n;
    act = n;
    for (const b of BR) {
      if (b.slot) tset(b.t, b.c < m ? 1 : 0, now, p ? Math.min(12, Math.hypot(b.mid[0] - p[0], b.mid[1] - p[1]) / 14) * stag : 0);
      b.el.sil.classList.toggle("hi", b.c === m - 1);
    }
    tset(line, ZF + m * H, now, 0);
    read.textContent = n < 0 ? "rest" : n + " courses";
    B.wake();
  }
  // the hit: the pointer's height on the wall's two faces, which never move
  const o = P(8, 8, 0), kz = o[1] - P(8, 8, 1)[1];
  function hit([sx, sy]) {
    const z = (o[1] + Math.abs(sx - o[0]) * 0.5 - sy) / kz;
    if (z < 0 || z > 62 || Math.abs(sx - o[0]) > 120) return -1;
    return clamp(4 + Math.floor((z - ZF) / 11), 4, N);
  }
  lay(-1);
  bag.add(pointer(stage, { move: (p) => lay(hit(p), p), leave: () => lay(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bricklaying",
  means: "A brick corner going up: the pointer's height says how many courses, and bricks leave the pallet to lay them, nearest first.",
  rules: [1, 2, 5, 6],
  range: [0, 35, 60],
  tour: [[160, 120], [240, 100], [200, 75], null],
  mount,
});
