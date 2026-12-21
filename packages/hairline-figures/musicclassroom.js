/**
 * Music classroom: an upright piano against one wall with a tambourine and a
 * triangle hung over it, a wide board on the other, and two classroom
 * xylophones on stands with a pair of stools each. The bars near the pointer
 * lift off their rails in a wave, the one under it highest, and the other
 * xylophone echoes it lower. At rest a chord stands up out of the nearer one,
 * its middle bar bright. The slider is the reach, in bars.
 *
 * The pattern: a continuous field along two rows; the hit is on the plane of
 * the bars at rest, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, ringAt, rrect, seg, unproj, spring, stepS,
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

const W = 118, D = 114, H = 80, N = 8, X0 = 40, STEP = 9, BW = 7.4, BZ = 18, LIFT = 17, ROWS = [35, 81];
const CHORD = [0, 0.1, 0.45, 0.2, 0.8, 0.25, 0.5, 0.1], FAV = 4;
const falloff = (u) => (u <= 0 ? 1 : u <= 0.42 ? 1 - (u / 0.42) * 0.5 : u <= 1 ? 0.5 - ((u - 0.42) / 0.58) * 0.5 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const k = kit(svg, 1.68, roomBox(W, D, H)), { C, P, g, line, box, boxAt, cyl, pill, fx, fy } = k;
  room(k, W, D, H);

  // the board, wiped clean but for a rhythm of rounds, and its chalk tray
  line(g, fy(0, 26, 34, 108, 70, 1.6), "sil"); line(g, fy(0, 28, 36, 106, 68, 1));
  const dotY = (x, z, r) => poly(circ(r, 20).map((q) => P(x + q.u, 0, z + q.v)));
  line(g, [[36, 58, 3.6], [47, 58, 3.6], [56, 58, 2], [63, 58, 2], [73, 58, 3.6]].map((a) => dotY(...a)).join("") + [[36, 46, 2], [43, 46, 2], [53, 46, 3.6], [64, 46, 3.6], [73, 46, 2]].map((a) => dotY(...a)).join(""));
  box(g, 34, 0, 100, 4, 31, 33, 0.6, 0.4);
  // a tambourine and a triangle on the other wall
  const ringX = (y, z, r, n = 36) => poly(circ(r, n).map((q) => P(0, y + q.u, z + q.v)));
  line(g, ringX(46, 62, 10), ""); line(g, ringX(46, 62, 7.6));
  for (let i = 0; i < 6; i++) line(g, ringX(46 + 8.8 * Math.cos(rad(i * 60 + 15)), 62 + 8.8 * Math.sin(rad(i * 60 + 15)), 2, 16), "");
  const tri = (r) => poly(fillet([[80, 62 + 1.2 * r], [80 - r, 62 - 0.7 * r], [80 + r, 62 - 0.7 * r]].map(([y, z]) => P(0, y, z)), [4, 4, 4], 5));
  line(g, tri(10.4), ""); line(g, tri(6.6)); line(g, seg(P(0, 80, 74.5), P(0, 80, 79)), "nf");

  // the upright piano: case, key bed on two legs, keys, the music desk
  box(g, 0.6, 34, 14, 94, 0, 43, 1.4);
  box(g, 0.6, 33, 15.4, 95, 43, 45.4, 1, 0.6);
  line(g, fx(14, 37, 3, 91, 17) + fx(14, 48, 29, 80, 40));
  for (const y of [36, 92]) box(g, 22, y - 1.6, 25, y + 1.6, 0, 20, 0.7, 0.4);
  box(g, 14, 34, 27, 94, 20, 24.5, 1.2, 0.6);
  line(g, Array.from({ length: 17 }, (_, i) => seg(P(17, 37.5 + i * 3.3, 24.5), P(26, 37.5 + i * 3.3, 24.5))).join("") + seg(P(17, 34.8, 24.5), P(17, 93.2, 24.5)));
  line(g, [0, 1, 3, 4, 5, 7, 8, 10, 11, 12, 14, 15].map((i) => seg(P(17.4, 39.3 + i * 3.3, 24.5), P(22, 39.3 + i * 3.3, 24.5))).join(""), "nf sil");

  const len = (i) => 14.5 - i * 0.95, bars = [];
  const stool = (x, y) => {
    for (const a of [80, 200, 320]) line(g, seg(P(x, y, 11), P(x + 6 * Math.cos(rad(a)), y + 6 * Math.sin(rad(a)), 0)), "nf sil");
    cyl(g, x, y, 6.6, 10, 13.4, 1.2);
  };
  // a rail: a slim bar from one end of the frame to the other, the far one first
  const rail = (yc, s) => {
    const a = disc(X0 - 1, yc + s * 9.4, 1.2, 12), b = disc(X0 + N * STEP, yc + s * 5, 1.2, 12);
    line(g, poly(hull(ringAt(P, a, 13).concat(ringAt(P, a, 16.6), ringAt(P, b, 13), ringAt(P, b, 16.6)))), "");
  };
  ROWS.forEach((yc, row) => {
    const xe = X0 + N * STEP;
    for (const [x, s] of [[X0 + 2, -1], [xe - 4, -1], [X0 + 2, 1], [xe - 4, 1]]) { const y = yc + s * (x < 60 ? 9 : 5.4); pill(g, [x, y, 14], [x + (x < 60 ? -2 : 2), y + s * 2, 0.9], 0.9); }
    rail(yc, -1); rail(yc, 1);
    for (let i = 0; i < N; i++) {
      const s = solid(g), r = row ? CHORD[i] : CHORD[N - 1 - i] * 0.5;
      line(s.g, "", "nf");
      bars.push({ row, i, yc, cx: X0 + i * STEP + BW / 2, rest: r * LIFT, s, sp: spring(r * LIFT, { eps: 0.02 }), last: NaN });
    }
    stool(X0 + 22, yc + 25); stool(X0 + 50, yc + 25);
  });

  function draw(b) {
    const z = clamp(b.sp.x, 0, LIFT);
    if (z === b.last) return;
    b.last = z;
    const x = b.cx - BW / 2, l = len(b.i), t = BZ + z + 2.6;
    boxAt(b.s, x, b.yc - l, x + BW, b.yc + l, BZ + z, t, 1.4, 0.9);
    b.s.g.lastChild.setAttribute("d", [-1, 1].map((q) => poly(disc(b.cx, b.yc + q * l * 0.62, 0.9, 12).map((c) => P(c.u, c.v, t)))).join(""));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const b of bars) { if (stepS(b.sp, dt)) m = true; draw(b); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    const row = over && Math.abs(over[1] - ROWS[0]) < Math.abs(over[1] - ROWS[1]) ? 0 : 1;
    const hit = over ? bars.find((b) => b.row === row && b.i === clamp(Math.floor((over[0] - X0) / STEP), 0, N - 1)) : null;
    for (const b of bars) {
      b.sp.t = !over ? b.rest : b === hit ? LIFT : LIFT * (b.row === row ? 0.9 : 0.5) * falloff(Math.abs(b.cx - clamp(over[0], X0, X0 + N * STEP)) / (reach * STEP));
      b.s.sil.classList.toggle("hi", over ? b === hit : b.row === 1 && b.i === FAV);
    }
    read.textContent = hit ? "note " + (hit.i + 1) : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], BZ); over = q[0] > 0 && q[0] < W + 14 && q[1] > 0 && q[1] < D + 14 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "musicclassroom",
  means: "A music classroom: the xylophone bars near the pointer lift in a wave, the one under it highest, and the other set echoes.",
  rules: [1, 3, 5, 9],
  range: [2, 4, 6],
  tour: [[151, 199], [175, 211], [287, 212], null],
  mount,
});
