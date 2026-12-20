/**
 * Truck stop: two lorries, a tanker and a box trailer, parked before a long
 * diner and a fuel canopy over its pumps. The pointer opens a lorry up for
 * service: its cab tips forward over the bumper and shows the engine, further
 * the nearer the pointer is to the nose; the other cab stays almost down. At
 * rest the box lorry's cab is part tipped, bright. The slider is how far a
 * cab may tip.
 *
 * The pattern: a continuous tilt (a spring per cab); lorries are picked on
 * the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, disposer, facing, fillet, fit, hull, lerp, mk, open, pointer, poly, prism, proj, put,
  register, rings, seg, solid, spring, stepS, tdone, tset, tval, tween, unproj,
} = HL;

/** The camera and a few builders: boxes, rounds, flat marks, and a convex profile pushed along x. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), W = (q) => P(q[0], q[1], q[2]);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.7, n = 24) => {
    const s = solid(p), at = (R) => circ(R, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  const soft = (ps, r = 1.6) => poly(fillet(ps, Array(ps.length).fill(r), 3));
  const flat = (p, ps, cls = "lo", r = 1.2) => line(p, soft(ps.map(W), r), cls);
  const edge = (p, ps, cls = "nf lo") => line(p, open(ps.map(W)), cls);
  const fy = (p, y, x0, z0, x1, z1, cls = "lo") => flat(p, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls);
  const fx = (p, x, y0, z0, y1, z1, cls = "lo") => flat(p, [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], cls);
  const wheel = (p, x, y, z, r, cls = "") => {
    line(p, poly(circ(r, 24).map((q) => P(x, y + q.u, z + q.v))), cls);
    line(p, poly(circ(r * 0.45, 16).map((q) => P(x, y + q.u, z + q.v))));
  };
  // a convex profile [y, z], listed up the back and down the nose, from x0 to x1
  const ext = (prof, x0, x1) => {
    const n = prof.length, vis = prof.map((a, i) => { const b = prof[(i + 1) % n]; return -(b[1] - a[1]) * 0.612 + (b[0] - a[0]) * 0.5 > 1.6; });
    let cr = "";
    prof.forEach((a, i) => {
      const b = prof[(i + 1) % n];
      if (vis[i]) cr += seg(P(x1, ...a), P(x1, ...b));
      if (vis[i] && vis[(i + n - 1) % n]) cr += seg(P(x0, ...a), P(x1, ...a));
    });
    return { sil: soft(hull(prof.flatMap((a) => [P(x0, ...a), P(x1, ...a)]))), crease: cr };
  };
  return { C, P, front, g, line, box, cyl, soft, flat, edge, fy, fx, wheel, ext };
}

const LORRY = [44, 78], LW = 20, TAIL = 34, NOSE = 96, HZ = 6, REST = [0, 30], FAV = 1;
const CAB = [[-19, 6], [-19, 33], [-5, 33], [0, 20], [0, 6]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let far = value;
  const { C, P, g, line, box, soft, flat, edge, fy, fx, wheel, ext } = kit(svg, 1.72, [[-6, 118, -4], [106, -8, -4], [106, 118, -4], [-6, -8, -4], [40, -4, 44], [104, 0, 44]]);
  box(g, -6, -8, 106, 118, -4, 0, 6, 1.6);

  // the canopy on two posts over its pump island
  box(g, 44, 6, 98, 18, 0, 1.6, 4);
  const pump = (x) => { box(g, x, 9, x + 8, 15, 1.6, 17, 1.2); fy(g, 15, x + 1.6, 10, x + 6.4, 14.6); fx(g, x + 8, 10.6, 4, 13.4, 9); };
  pump(50);
  for (const x of [63, 80]) box(g, x, 10.6, x + 2.8, 13.4, 1.6, 38, 0.6, 0.4);
  pump(69); pump(87);
  box(g, 36, -4, 104, 26, 38, 44, 2.4, 1.4);
  edge(g, [[38, 26, 41], [103, 26, 41]]); edge(g, [[104, -2, 41], [104, 24, 41]]);

  // the diner: round ended, a ribbon of windows, a lit band and a blank sign on its roof
  box(g, 0, 6, 24, 78, 0, 20, 7, 1.4);
  for (let y = 14; y < 60; y += 11.4) fx(g, 24, y, 8, y + 10, 16);
  fx(g, 24, 60.4, 0.6, 68, 16); edge(g, [[24, 13, 4.4], [24, 59, 4.4]]);
  fy(g, 78, 8, 8, 16, 16);
  box(g, -2, 4, 26, 80, 20, 23, 8, 1.2);
  for (const y of [28, 50]) box(g, 11, y, 13, y + 2, 23, 28, 0.4, 0.3);
  box(g, 10, 22, 14, 58, 28, 38, 1.6, 0.8); fx(g, 14, 25, 30.4, 55, 35.8);

  for (const x of [40.5, 72, 101.4]) edge(g, [[x, 40, 0], [x, 112, 0]]);

  const lorries = LORRY.map((x, k) => {
    const x1 = x + LW, b = mk("g", {}, g);
    box(b, x + 2, TAIL, x1 - 2, NOSE - 1, 4, 7, 0.8);
    for (const y of [41, 50, 70, 89]) wheel(b, x1 - 1, y, 4.4, 4.4);
    let body;
    if (k) {
      body = box(b, x, TAIL - 2, x1, 74, 7, 36, 1.4, 1);
      for (const y of [44, 54, 64]) edge(b, [[x1, y, 9], [x1, y, 34]]);
      edge(b, [[x1, TAIL, 12], [x1, 72, 12]]);
    } else {
      const R = 9.6, cap = (y, r = R) => circ(r, 32).map((q) => P(x + LW / 2 + q.u, y, 17 + q.v));
      line(b, poly(hull(cap(TAIL - 2).concat(cap(74)))), "sil");
      line(b, poly(cap(74, R - 1)));
      for (const y of [44, 60]) line(b, open(circ(R, 32).slice(0, 18).map((q) => P(x + LW / 2 + q.u, y, 17 + q.v)).filter((_, i) => i < 13)));
      box(b, x + 7, 50, x + 13, 56, 26, 28.4, 1.4, 0.6);
    }
    // under the cab: the engine, its fan and the bumper
    const eng = box(b, x + 5, 79, x1 - 5, 92, 7, 16, 1.4, 1);
    for (const y of [82, 85.5, 89]) edge(b, [[x + 6, y, 16], [x1 - 6, y, 16]]);
    box(b, x, NOSE - 3, x1, NOSE + 1, 3, 7.4, 1);
    return { k, x, cx: x + LW / 2, eng, cab: solid(b), win: line(b, ""), sp: spring(REST[k]), drawn: NaN };
  });

  function draw(l) {
    if (Math.abs(l.sp.x - l.drawn) < 0.02) return;
    l.drawn = l.sp.x;
    const a = (l.sp.x * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), x1 = l.x + LW;
    const T = ([y, z]) => [NOSE + y * c + (z - HZ) * s, HZ + 1.6 + (z - HZ) * c - y * s];
    put(l.cab, ext(CAB.map(T), l.x, x1));
    const side = (ps) => soft(ps.map((q) => P(x1, ...T(q))), 1.2), n = (p, q) => { const A = T(p), B = T(q); return -(B[1] - A[1]) * 0.612 + (B[0] - A[0]) * 0.5 > 0.4; };
    let d = side([[-14, 18], [-14, 29], [-6.4, 29], [-2.6, 18]]) + side([[-15.6, 8.6], [-15.6, 30.6], [-5.6, 30.6], [-1.4, 19], [-1.4, 8.6]]);
    const on = (p, q, u, w) => P(lerp(l.x, x1, u), ...T([lerp(p[0], q[0], w), lerp(p[1], q[1], w)]));
    const pane = (p, q, u0, u1, w0, w1) => soft([on(p, q, u0, w0), on(p, q, u1, w0), on(p, q, u1, w1), on(p, q, u0, w1)], 1.2);
    if (n(CAB[2], CAB[3])) d += pane(CAB[2], CAB[3], 0.1, 0.9, 0.14, 0.9);
    if (n(CAB[3], CAB[4])) for (const w of [0.3, 0.5, 0.7]) d += seg(on(CAB[3], CAB[4], 0.18, w), on(CAB[3], CAB[4], 0.82, w));
    if (n(CAB[0], CAB[1])) d += pane(CAB[0], CAB[1], 0.2, 0.8, 0.5, 0.85);
    l.win.setAttribute("d", d);
  }
  const loop = register(stage, (dt) => {
    let m = false;
    for (const l of lorries) { if (stepS(l.sp, dt)) m = true; draw(l); }
    return m;
  });
  bag.add(loop.unregister);

  let over = null;
  function retarget() {
    const near = over && lorries.reduce((b, l) => (Math.abs(l.cx - over[0]) < Math.abs(b.cx - over[0]) ? l : b));
    for (const l of lorries) {
      l.sp.t = !over ? REST[l.k] : l === near ? far * clamp(lerp(0.55, 1, (over[1] - 30) / 45), 0.55, 1) : 0;
      l.cab.sil.classList.toggle("hi", over ? l === near : l.k === FAV);
    }
    read.textContent = over ? Math.round(near.sp.t) + "°" : "rest";
    loop.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 14); over = q[0] < 28 || q[0] > 116 || q[1] < 20 || q[1] > 124 ? null : q; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  for (const l of lorries) draw(l);
  retarget();
  return { set: (v) => { far = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "truckstop",
  means: "A truck stop with a diner and a fuel canopy: the cab of the lorry under the pointer tips forward over its engine.",
  rules: [1, 3, 5, 8],
  range: [40, 72, 76],
  tour: [[162, 183], [194, 211], [240, 190], null],
  mount,
});
