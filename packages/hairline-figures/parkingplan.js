/**
 * Car park plan: a flat lot with two rows of bays facing across an aisle, kerb
 * islands with trees at the row ends, kerb arrows down the aisle and a pay
 * machine at the way in. The car under the pointer reverses out of its bay into
 * the aisle and its neighbours ease out less. At rest one car is half out, bright.
 * The slider is the reach.
 *
 * The pattern: a continuous field over the cars, one spring each; the hit is on
 * the ground, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, r2, rings, ringAt, rrect, run, seg,
  unproj, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** A solid on any footprint, concave or not: its outline, and the near top edge as the one crease. */
const extrude = (P, pts, z0, z1) => {
  let a = 0, b = 0;
  const sx = pts.map((p) => p[0] - p[1]), n = pts.length;
  sx.forEach((v, i) => { if (v > sx[a]) a = i; if (v < sx[b]) b = i; });
  const walk = (i, j) => { const o = [pts[i]]; while (i !== j) { i = (i + 1) % n; o.push(pts[i]); } return o; };
  const depth = (w) => Math.max(...w.map((p) => p[0] + p[1]));
  let near = walk(a, b), far = walk(b, a);
  if (depth(far) > depth(near)) [near, far] = [far.reverse(), near.reverse()];
  const at = (w, z) => w.map((p) => P(p[0], p[1], z));
  return { sil: poly(at(near, z0).concat(at(far, z1))), crease: open(at(near, z1)) };
};
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
/** The plan's builders: boxes, drums, joined walls, bars, marks on a top or a wall, and the far-to-near order. */
function kit(C) {
  const P = proj(C), front = facing(C), S = C.S, line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => {
    const s = solid(p), m = Math.min(x1 - x0, y1 - y0), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, m * 0.3));
    put(s, prism(P, front, a, m > 2 ? i : null, z0, z1));
    return s;
  };
  const drum = (p, x, y, r, z0, z1, n = 28) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r, n), r > 2 ? disc(x, y, r - 0.8, n) : null, z0, z1)); return s; };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 20).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const bar = (p, a, b, r, cls = "sil") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 4).map((q) => P(q.u, q.v, z)));
  const fy = (y, x0, z0, x1, z1, r = 0.6) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.6) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  return { P, front, line, disc, box, drum, bar, top, fy, fx };
}
const BW = 22, NB = 5, X0 = 12, W = X0 * 2 + BW * NB, BD = 38, AI = 44, D = BD * 2 + AI, OUT = 28, FAV = 3;
const CARS = [[0, 0, 0], [0, 1, 1], [0, 3, 0], [0, 4, 2], [1, 0, 1], [1, 1, 0], [1, 2, 0], [1, 4, 1]];
const falloff = (u) => (u <= 0.2 ? 1 : u <= 1 ? 0.6 * (1 - (u - 0.2) / 0.8) ** 1.4 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, 1.68);
  fit(C, [[-4, -4, 0], [W + 4, D + 4, -5], [W + 4, -4, -5], [-4, D + 4, -5], [0, 0, 22]], 200, 166);
  const { P, front, line, disc, box, drum, bar, top } = kit(C), g = mk("g", {}, svg);
  let reach = value;
  box(g, -4, -4, W + 4, D + 4, -5, 0, 4);
  // bay lines, the kerb stops, the islands at the row ends with their trees
  let d = "";
  for (const [y0, y1] of [[0, BD], [D - BD, D]]) for (let i = 0; i <= NB; i++) d += top(0, X0 + i * BW - 0.6, y0 + 2, X0 + i * BW + 0.6, y1 - 2, 0.4);
  line(g, d);
  const islands = [[1, 2, X0 - 2, BD - 2], [W - X0 + 2, 2, W - 1, BD - 2], [1, D - BD + 2, X0 - 2, D - 2], [W - X0 + 2, D - BD + 2, W - 1, D - 2]];
  const tree = (x, y) => { drum(g, x, y, 1, 1.5, 11); bar(g, [x, y, 15], [x, y, 16], 5.2); };
  for (const [a, b, c, e] of islands.slice(0, 2)) { box(g, a, b, c, e, 0, 1.5, 2); tree((a + c) / 2, (b + e) / 2); }
  for (let i = 0; i < NB; i++) box(g, X0 + i * BW + 6, 3, X0 + i * BW + 16, 5.5, 0, 1.2, 0.8);
  // two kerb arrows in the aisle, one each way
  const arrow = (x, y, s) => fillet([[x, y - 2], [x + 14 * s, y - 2], [x + 14 * s, y - 5], [x + 22 * s, y], [x + 14 * s, y + 5], [x + 14 * s, y + 2], [x, y + 2]], [0.6, 0.4, 0.6, 0.8, 0.6, 0.4, 0.6], 2);
  for (const [x, y, s] of [[34, BD + 12, 1], [W - 34, D - BD - 12, -1]]) put(solid(g), extrude(P, arrow(x, y, s), 0, 1.2));
  // the cars: body, cabin, wheels, nose to the aisle
  const cars = CARS.map(([row, bay, kind], n) => {
    const x = X0 + bay * BW + BW / 2, sgn = row ? -1 : 1, y0 = row ? D - 4 : 4, el = mk("g", {}, g);
    const Y = (t) => y0 + sgn * t, yy = (a, b) => [Math.min(Y(a), Y(b)), Math.max(Y(a), Y(b))];
    const van = kind === 2, hw = van ? 8 : 7.4;
    const [b0, b1] = yy(1, 33);
    for (const t of [7, 26]) for (const s of [-1, 1]) if (s > 0 || true) box(el, x + s * hw - 1.2, Math.min(Y(t - 2.6), Y(t + 2.6)), x + s * hw + 1.2, Math.max(Y(t - 2.6), Y(t + 2.6)), 0, 4.4, 1);
    const body = box(el, x - hw, b0, x + hw, b1, 1.6, van ? 8 : 6.4, 4, 1);
    const [c0, c1] = van ? yy(3, 25) : yy(9, 24);
    const cab = solid(el), foot = rrect(x - hw + 0.8, c0, x + hw - 0.8, c1, 3, 4), crown = rrect(x - hw + 2.2, c0 + 2, x + hw - 2.2, c1 - 2, 2.5, 4);
    put(cab, { sil: poly(hull(ringAt(P, foot, van ? 8 : 6.4).concat(ringAt(P, crown, van ? 15 : 11.4)))), crease: open(ringAt(P, run(rrect(x - hw + 3, c0 + 2.8, x + hw - 3, c1 - 2.8, 2, 4), front), van ? 15 : 11.4)) });
    const [w0] = yy(van ? 25 : 24, van ? 25 : 24);
    line(el, seg(P(x - hw + 2, w0, van ? 8.2 : 6.6), P(x + hw - 2, w0, van ? 8.2 : 6.6)));
    const rest = n === FAV ? 0.5 : 0.04 * (n % 3);
    return { el, x, y: (Y(0) + Y(33)) / 2, sgn, hi: [body, cab], sp: spring(rest, { eps: 0.002 }), rest, last: NaN, n };
  });
  for (const [a, b, c, e] of islands.slice(2)) { box(g, a, b, c, e, 0, 1.5, 2); tree((a + c) / 2, (b + e) / 2); }
  // the pay machine by the way in
  box(g, W - 8, D / 2 - 4, W - 3, D / 2 + 1, 0, 12, 1);
  line(g, poly(rrect(D / 2 - 3, 7, D / 2, 10, 0.5, 2).map((q) => P(W - 8, q.u, q.v))));

  const O = P(0, 0, 0);
  const B = register(stage, (dt) => {
    let m = false;
    for (const c of cars) {
      if (stepS(c.sp, dt)) m = true;
      if (c.sp.x === c.last) continue;
      c.last = c.sp.x;
      const q = P(0, c.sgn * c.sp.x * OUT, 0);
      c.el.setAttribute("transform", `translate(${r2(q[0] - O[0])} ${r2(q[1] - O[1])})`);
    }
    return m;
  });
  bag.add(B.unregister);
  let over = null;
  function retarget() {
    const far = (c) => Math.hypot(over[0] - c.x, over[1] - c.y), near = over && cars.reduce((p, q) => (far(q) < far(p) ? q : p));
    for (const c of cars) {
      c.sp.t = !over ? c.rest : c === near ? 1 : falloff(far(c) / reach);
      for (const s of c.hi) s.sil.classList.toggle("hi", over ? c === near : c.n === FAV);
    }
    read.textContent = near ? (OUT / 10).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 0); over = q[0] > -10 && q[0] < W + 10 && q[1] > -10 && q[1] < D + 10 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "parkingplan",
  means: "A car park plan with two rows of bays and kerb arrows: the car under the pointer backs out of its bay, its neighbours less.",
  rules: [1, 3, 5, 6],
  range: [30, 60, 100],
  tour: [[97, 172], [274, 157], [310, 196], null],
  mount,
});
