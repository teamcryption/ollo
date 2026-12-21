/**
 * Woodwork class: four joiner's benches in two rows, each with a vice on its
 * front, a plank on its top and a tool beside it, a wall of hung tools and a
 * stand of timber against the other wall. Every plank slides along its bench
 * with the pointer, and the vice of the bench under it winds shut while the
 * others stand open. At rest one plank is run half out, bright. The slider is
 * how far a plank may run.
 *
 * The pattern: a continuous place along x for all four, hit on the benches'
 * fixed tops.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The camera and the few builders everything here is made with. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const boxAt = (s, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => {
    const [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, 0.3 * Math.min(x1 - x0, y1 - y0)));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const box = (p, ...a) => boxAt(solid(p), ...a);
  const cyl = (p, x, y, r, z0, z1, b = 0.8, n = 36) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r, n), disc(x, y, r - b, n), z0, z1)); return s; };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (p, a, b, r, cls = "") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  // flat shapes on the planes y = y and x = x
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const shape = (pts, r = 2) => poly(fillet(pts.map((q) => P(...q)), Array(pts.length).fill(r), 4));
  return { C, P, front, g, line, box, boxAt, cyl, ball, pill, fy, fx, shape };
}

/** A floor slab with two back walls on it. */
const roomBox = (W, D, H, T = 4) => [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H]];
function room({ P, g, box }, W, D, H, T = 4) {
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
}

const W = 128, D = 108, H = 76, BL = 41, BD = 22, TOP = 21, PL = 30, RUN = 24, GAP = 8;
const XS = [13, 70], YS = [26, 71], REST = [4, 17, 12, 1], OPEN = [7, 3, 5, 8], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let run = value, over = null;
  const k = kit(svg, 1.68, roomBox(W, D, H)), { C, P, g, line, box, boxAt, pill, fy, shape } = k;
  room(k, W, D, H);

  // the tool wall: a handsaw, a mallet, a try square, a bow saw, three chisels
  line(g, fy(0, 12, 32, 120, 70, 1.6), "sil"); line(g, fy(0, 14, 34, 118, 68, 1));
  const w = (pts, r, cls = "") => line(g, shape(pts.map(([x, z]) => [x, 0, z]), r), cls);
  w([[20, 63], [30, 65], [31, 52], [21, 51]], 4); w([[23, 60], [27.6, 61], [28, 55.6], [23.6, 55]], 2, "nf lo");
  w([[30, 64], [58, 58], [58, 53], [30, 51.6]], 1);
  w([[64, 65], [79, 65], [79, 57], [64, 57]], 2); w([[70, 57], [73.4, 57], [73.4, 38], [70, 38]], 1.4);
  w([[84, 64], [88, 64], [88, 42], [104, 42], [104, 38.4], [84, 38.4]], 0.8);
  for (const x of [22, 30, 38]) { w([[x - 1.6, 48], [x + 1.6, 48], [x + 1.6, 42], [x - 1.6, 42]], 1.2); w([[x - 1, 42], [x + 1, 42], [x + 1, 36], [x - 1, 36]], 0.5); }
  w([[94, 64], [112, 64], [112, 61.6], [94, 61.6]], 0.8); w([[94, 50], [112, 50], [112, 48.8], [94, 48.8]], 0.4);
  line(g, seg(P(96, 0, 61.6), P(96, 0, 49)) + seg(P(110, 0, 61.6), P(110, 0, 49)), "nf");

  // timber stood on end against the other wall, every board its own height
  [[12, 40, 8], [21, 46, 7], [29, 34, 9], [39, 44, 6], [46, 50, 8], [55, 30, 9], [65, 40, 7], [73, 46, 8], [82, 34, 8]].forEach(([y, h, t], i) => box(g, 0.4, y, 3 + (i % 3) * 1.2, y + t, 0, h, 0.7, 0.5));

  // what lies on each bench: a saw, a plane, a mallet, a saw
  function tool(grp, x, y, i) {
    const t = (pts, r, cls = "") => line(grp, shape(pts.map(([a, b]) => [x + a, y + b, TOP + 0.3]), r), cls);
    if (i === 0 || i === 3) { t([[12, 1.6], [36, 4], [36, 6.6], [12, 7.4]], 0.8); t([[4, 1.4], [13, 1], [13, 8], [5, 8]], 3); t([[6.6, 3], [10.6, 3], [10.6, 6], [7, 6]], 1.4, "nf lo"); }
    else if (i === 1) { box(grp, x + 8, y + 2, x + 24, y + 7, TOP, TOP + 3.4, 1, 0.7); pill(grp, [x + 11, y + 4.5, TOP + 4], [x + 11, y + 4.5, TOP + 7], 1.3); pill(grp, [x + 20, y + 4.5, TOP + 4], [x + 20, y + 4.5, TOP + 5.4], 1.5); }
    else { pill(grp, [x + 12, y + 4.6, TOP + 1.4], [x + 28, y + 4.6, TOP + 1.4], 0.9); box(grp, x + 6, y + 1, x + 12, y + 8.4, TOP, TOP + 4.6, 1, 0.7); }
  }
  const benches = [];
  for (const y of YS) for (const x of XS) {
    const i = benches.length, grp = mk("g", {}, g);
    for (const [a, b] of [[4, 4], [BL - 4, 4], [4, BD - 4], [BL - 4, BD - 4]]) box(grp, x + a - 2, y + b - 2, x + a + 2, y + b + 2, 0, TOP - 4, 0.8, 0.5);
    box(grp, x + 3, y + 4, x + BL - 3, y + BD - 3, 5, 7.4, 0.8, 0.5);
    box(grp, x, y, x + BL, y + BD, TOP - 4.6, TOP, 1.4, 0.9);
    tool(grp, x, y, i);
    const bench = { i, x, y, plank: solid(grp), jaw: mk("g", {}, grp), p: spring(REST[i], { eps: 0.02 }), v: spring(OPEN[i], { eps: 0.02 }), last: NaN, shut: NaN };
    bench.screw = line(bench.jaw, "", "nf sil"); bench.face = solid(bench.jaw); bench.bar = line(bench.jaw, "", "nf sil");
    benches.push(bench);
  }

  function draw(b) {
    const p = clamp(b.p.x, 0, RUN), v = clamp(b.v.x, 0, GAP);
    if (p !== b.last) { b.last = p; boxAt(b.plank, b.x + 2 + p, b.y + 10, b.x + 2 + p + PL, b.y + 19.4, TOP, TOP + 3.2, 1, 0.8); }
    if (v !== b.shut) {
      b.shut = v;
      const x = b.x + 6, y = b.y + BD + 0.6 + v;
      b.screw.setAttribute("d", seg(P(x + 7, b.y + BD, 14.6), P(x + 7, y, 14.6)) + seg(P(x + 2.6, b.y + BD, 12), P(x + 2.6, y, 12)) + seg(P(x + 11.4, b.y + BD, 12), P(x + 11.4, y, 12)));
      boxAt(b.face, x, y, x + 14, y + 2.8, 9, 20, 0.8, 0.6);
      b.bar.setAttribute("d", seg(P(x + 7, y + 2.8, 14.6), P(x + 7, y + 5, 14.6)) + seg(P(x + 3.4, y + 5, 17.6), P(x + 10.6, y + 5, 11.6)));
    }
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const b of benches) { const a = stepS(b.p, dt), c = stepS(b.v, dt); if (a || c) m = true; draw(b); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    const hit = over ? benches[(over[1] > (YS[0] + BD + YS[1]) / 2 + 3 ? 2 : 0) + (over[0] > (XS[0] + BL + XS[1]) / 2 + 3 ? 1 : 0)] : null;
    // the place along the bench under the pointer is every plank's place along its own
    const u = hit ? clamp((over[0] - hit.x - 8) / (BL - 10), 0, 1) : 0;
    for (const b of benches) {
      b.p.t = hit ? u * run * RUN * (b === hit ? 1 : 0.8) : REST[b.i];
      b.v.t = hit ? (b === hit ? 0 : GAP) : OPEN[b.i];
      b.plank.sil.classList.toggle("hi", hit ? b === hit : b.i === FAV);
    }
    read.textContent = hit ? Math.round(hit.p.t * 5) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], TOP); over = q[0] > 0 && q[0] < W + 10 && q[1] > 6 && q[1] < D + 14 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { run = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "woodworkclass",
  means: "A woodwork class of four benches: the planks slide along with the pointer and the vice of the bench under it winds shut.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.85, 1],
  tour: [[168, 153], [215, 230], [260, 180], null],
  mount,
});
