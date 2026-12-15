/**
 * Home theatre cutaway: a wide screen between two tower speakers on one wall,
 * a projector on a shelf of the other, and two deep recliners on a low riser.
 * The pointer picks a recliner and tips it: the back goes down and the
 * footrest comes up, further as the pointer moves away from the screen, and
 * the seat beside it tips a little. At rest the far one lies half back, bright.
 * The slider is how quickly they follow.
 *
 * The pattern: a continuous tilt with a falloff (a spring per seat); the pick
 * is on the riser's plane, which never moves.
 */
const {
  Cam, clamp, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, run, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const W = 112, D = 108, H = 72, T = 4, R = 5, FAV = 0, REST = [32, 2], SEAT = 36, PITCH = 56;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.86);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const ringX = (x, y, z, r) => poly(circ(r, 28).map((q) => P(x, y + q.u, z + q.v)));

  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const wp = [P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)];
  put(solid(g), { sil: poly(fillet(wp, wp.map(() => 2), 3)), crease: open([P(W - 1, -1, H), P(-1, -1, H), P(-1, D - 1, H)]) + seg(P(0, 0, H), P(0, 0, 0)) });

  // the screen, a landscape on it, and what stands under it
  line(g, fx(0, 16, 24, 92, 66, 1), "sil"); line(g, fx(0, 18, 26, 90, 64));
  line(g, open([[18, 36], [30, 47], [37, 41], [50, 55], [62, 42], [70, 48], [90, 33]].map(([y, z]) => P(0, y, z))) + ringX(0, 74, 56, 4));
  for (const y of [4, 95]) {
    box(g, 2, y, 11, y + 9, 0, 36, 1.2, 0.8);
    line(g, ringX(11, y + 4.5, 28, 2.4) + ringX(11, y + 4.5, 19, 3.2) + ringX(11, y + 4.5, 9, 3.2));
  }
  box(g, 2, 28, 12, 80, 0, 11); line(g, seg(P(12, 45, 1), P(12, 45, 10)) + seg(P(12, 63, 1), P(12, 63, 10)));
  // the projector on its shelf, throwing its beam at the screen
  box(g, 78, 0, 100, 15, 50, 52, 1, 0.8);
  box(g, 81, 2, 97, 13, 52, 59, 2, 1.2);
  line(g, [[16, 66], [92, 66], [92, 24]].map(([y, z]) => seg(P(80.5, 7.5, 56), P(0, y, z))).join(""), "nf dash");
  box(g, 34, 2, 108, D - 2, 0, R, 2, 1.4);

  // a seat part: a side profile in x and z, drawn out from y0 to y1
  const slab = (pts, y0, y1) => {
    const f = fillet(pts, pts.map(() => 1.8), 3), n = pts.length;
    const mx = pts.reduce((a, q) => a + q[0], 0) / n, mz = pts.reduce((a, q) => a + q[1], 0) / n;
    const len = Math.max(...pts.map((q) => Math.hypot(q[0] - mx, q[1] - mz)));
    const inn = f.map(([x, z]) => { const d = Math.hypot(x - mx, z - mz) || 1, k = 1 - Math.min(0.4, 1 / Math.min(d, len)); return P(mx + (x - mx) * k, y1, mz + (z - mz) * k); });
    return { sil: poly(hull(f.map(([x, z]) => P(x, y0, z)).concat(f.map(([x, z]) => P(x, y1, z))))), crease: poly(inn) };
  };
  // a bar of length l and thickness t from (x, z), a degrees up from +x
  const bar = (x, z, l, t, a) => {
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    return [[x, z], [x + l * c, z + l * s], [x + l * c - t * s, z + l * s + t * c], [x - t * s, z + t * c]];
  };
  const X0 = 52, X1 = 82, arm = [[X0, R], [X1, R], [X1, R + 17], [X0, R + 17]];
  const seats = REST.map((r, k) => {
    const p = mk("g", {}, g), y = 8 + k * PITCH;
    put(solid(p), slab(arm, y, y + 6));
    const foot = solid(p);
    put(solid(p), slab([[X0 + 1, R + 3], [X1 - 2, R + 3], [X1 - 2, R + 12], [X0 + 1, R + 12]], y + 6, y + SEAT - 6));
    const back = solid(p);
    put(solid(p), slab(arm, y + SEAT - 6, y + SEAT));
    const cup = rings(X0 + 3, y + SEAT - 4.8, X0 + 6.6, y + SEAT - 1.2, 2, 0.5);
    line(p, poly(cup[0].map((q) => P(q.u, q.v, R + 17))));
    // the side table between them, with a tub of popcorn
    if (k === 0) {
      const at = (v, q) => circ(q, 32).map((c) => ({ ...c, u: c.u + 60, v: c.v + v }));
      put(solid(g), prism(P, front, at(54, 2), null, R, R + 13));
      put(solid(g), prism(P, front, at(54, 7), at(54, 6), R + 13, R + 15));
      put(solid(g), { sil: poly(hull(ringAt(P, at(54, 2.6), R + 15).concat(ringAt(P, at(54, 3.8), R + 23)))), crease: open(ringAt(P, run(at(54, 2.9), front), R + 23)) });
    }
    return { k, y, foot, back, a: spring(r), last: NaN };
  });
  function draw(s) {
    const t = s.a.x;
    if (t === s.last) return;
    s.last = t;
    put(s.back, slab(bar(X1 + 1, R + 7, 38, 7.5, 80 - t), s.y + 6, s.y + SEAT - 6));
    put(s.foot, slab(bar(X0 + 1, R + 9, 20, 4.4, 266 - t * 1.5), s.y + 6, s.y + SEAT - 6));
  }
  const tune = (v) => { for (const s of seats) { s.a.k = 100 * v; s.a.c = 18 * Math.sqrt(v); } };
  tune(value);
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of seats) { if (stepS(s.a, dt)) m = true; draw(s); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const [x, y] = p ? unproj(C, p[0], p[1], R + 18) : [0, 0];
    const on = p ? clamp(Math.round((y - 8 - SEAT / 2) / PITCH), 0, 1) : FAV, full = clamp(24 + (x - 44) * 0.8, 24, 58);
    for (const s of seats) {
      s.a.t = p ? full * [1, 0.14][Math.abs(s.k - on)] : REST[s.k];
      s.back.sil.classList.toggle("hi", s.k === on);
    }
    read.textContent = p ? Math.round(full) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: tune, destroy: bag.dispose };
}

hairline({
  name: "hometheatre",
  means: "A home theatre with two recliners: the one under the pointer tips back and lifts its footrest, its neighbour tips a little.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[192, 223], [296, 191], [211, 238], null],
  mount,
});
