/**
 * Gas station: a flat canopy on posts over a pump island, with the shop
 * beside it. The pointer is where the car pulls up: the car rolls along the
 * lane to it, and the nearer of the two pumps sends its nozzle and hose to
 * the filler at the car's tail. The read-out is the litres the hose has
 * given, most when the filler stops right at the pump. At rest the car is
 * at the first pump, its hose bright. The slider is how quickly the car and
 * the hose follow.
 *
 * The pattern: a continuous place (springs); the hit is on the ground.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** Camera and builders: a box, marks on either face or on a top, and a car driving along +y. */
function kit(svg, S, pts) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  return { C, P, front, g, line, box, fy, fx, top };
}

const W = 124, D = 108, PUMPS = [43, 81], PY = 24, LEN = 44, CY = 43, CW = 23, FILL = 8, TAIL = 5, REST = 40, REACH = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, box, fy, fx, top } = kit(svg, 1.84, [[0, D, -4], [W, 0, -4], [W, D, -4], [18, 2, 69], [112, 2, 69]]);
  box(g, 0, 0, W, D, -4, 0, 3, 1.4);
  // the lane's edge lines, and the kerbed island
  line(g, seg(P(4, 72, 0), P(120, 72, 0)) + seg(P(4, 9, 0), P(120, 9, 0)));
  const post = (x, y) => { box(g, x - 3, y - 3, x + 3, y + 3, 0, 2, 1); box(g, x - 1.8, y - 1.8, x + 1.8, y + 1.8, 2, 60, 1, 0.6); };

  // the pumps and the posts on their island
  box(g, 21, PY - 6, 105, PY + 6, 0, 2.4, 5, 1);
  post(28, PY);
  PUMPS.forEach((x) => {
    box(g, x - 6.5, PY - 4, x + 6.5, PY + 4, 2.4, 27, 1.6);
    line(g, fy(PY + 4, x - 4.6, 17, x + 4.6, 24) + seg(P(x - 4.6, PY + 4, 20.5), P(x + 4.6, PY + 4, 20.5)) + fy(PY + 4, x - 4.6, 5, x + 4.6, 14) + fx(x + 6.5, PY - 2, 8, PY + 2, 20));
  });
  post(98, PY);
  // the car, nose along +x
  const R = (x, y, z) => P(x, y, z), car = mk("g", {}, g), r = (a, b, c, e, n = 2) => rrect(a, b, c, e, n, 4);
  const block = (a, b, z0, z1, i) => put(solid(car), { sil: poly(hull(ringAt(R, a, z0).concat(ringAt(R, b, z1)))), crease: open(ringAt(R, run(i, front), z1)) });
  const Y = CY + CW, s = (z) => (z - 10) / 8;
  block(r(0, CY, LEN, Y, 3), r(0, CY, LEN, Y, 3), 2.5, 10, r(1, CY + 1, LEN - 1, Y - 1, 2));
  block(r(5, CY + 1, 33, Y - 1), r(9, CY + 3, 26, Y - 3), 10, 18, r(9.7, CY + 3.7, 25.3, Y - 3.7, 1.4));
  const side = (a, b) => { const y = (z) => Y - 1 - 2 * s(z); return poly([P(a, y(11.4), 11.4), P(Math.max(a, 10), y(17), 17), P(Math.min(b, 25), y(17), 17), P(b, y(11.4), 11.4)]); };
  const wx = (z) => 33 - 7 * s(z);
  line(car, side(7.5, 17) + side(19, 30) + poly([P(wx(11), CY + 3, 11), P(wx(11), Y - 3, 11), P(wx(17), Y - 4.4, 17), P(wx(17), CY + 4.4, 17)])
    + seg(P(18, Y, 4), P(18, Y, 9.5)) + seg(P(29, Y, 4), P(29, Y, 9.5)) + fx(LEN, CY + 2, 5.6, CY + 6, 8.2) + fx(LEN, Y - 6, 5.6, Y - 2, 8.2) + fx(LEN, CY + 8, 4.6, Y - 8, 8));
  for (const x of [10, 35]) {
    line(car, poly(circ(4.2, 20).map((q) => P(x + q.u, Y, 4.2 + q.v))), "sil");
    line(car, poly(circ(2, 14).map((q) => P(x + q.u, Y, 4.2 + q.v))));
  }

  // a hose per pump, round the car's tail to the filler on its near side
  const hoses = PUMPS.map(() => ({ hose: line(g, "", "nf sil"), gun: line(g, "", "sil") }));
  // the canopy: one thick plate, a fascia line round it, and the skylights on top
  box(g, 18, 2, 112, 60, 60, 69, 3, 2.2);
  line(g, seg(P(21, 60, 62.6), P(109, 60, 62.6)) + seg(P(112, 5, 62.6), P(112, 57, 62.6)) + top(69, 30, 14, 58, 47, 2) + top(69, 72, 14, 100, 47, 2));

  // the shop: glazed front, sliding door, an awning over them
  box(g, 5, 80, 52, 104, 0, 27, 1.2);
  box(g, 4, 79, 53.4, 105.4, 27, 30.5, 1.4, 1.5);
  box(g, 52, 81, 59, 103, 20, 22.5, 1);
  line(g, fx(52, 83, 0.5, 101, 17.5) + seg(P(52, 92, 0.5), P(52, 92, 17.5)) + fy(104, 9, 7, 27, 20) + seg(P(18, 104, 7), P(18, 104, 20)) + fy(104, 31, 7, 48, 20) + seg(P(39.5, 104, 7), P(39.5, 104, 20)));
  box(g, 14, 86, 28, 97, 30.5, 35, 1.2);

  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const gap = (x, i) => Math.abs(x + TAIL - PUMPS[i]), near = (x) => (gap(x, 0) <= gap(x, 1) ? 0 : 1);
  const X = spring(REST, opt(value)), T = PUMPS.map((_, i) => spring(i === near(REST) ? 1 : 0, opt(value)));
  const O = P(0, 0, 0);
  function draw() {
    const q = P(X.x, 0, 0);
    car.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
    PUMPS.forEach((x, i) => {
      // hung in a loop at the pump, or laid on the ground round the tail and up to the filler
      const t = T[i].x, f = PY + 4.6, tail = X.x - 5;
      const a = [[x - 3, f, 22], [x - 8, f + 2, 12], [x - 7, f + 3, 5], [x - 1, f + 3, 6], [x + 1, f + 1, 13]];
      const b = [[x - 3, f, 22], [x - 8, f + 5, 3], [tail, CY + 2, 0.6], [tail, Y + 5, 1], [X.x + FILL, Y + 5, 7.5]];
      const m = a.map((p, k) => p.map((v, n) => lerp(v, b[k][n], t))), pts = fillet(m.map((p) => P(...p)), [0, 14, 14, 14, 0], 8), e = m[4];
      hoses[i].hose.setAttribute("d", open(pts));
hoses[i].gun.setAttribute("d", poly(fillet([[-2, 0, -3], [1, 0, -3], [1.4, 0, 0], [5, -2, 3], [4, -2, 4.6], [-1.6, 0, 2.4]].map((v) => P(e[0] + v[0], e[1] + v[1], e[2] + v[2])), Array(6).fill(0.8), 2)));
    });
  }
  const B = register(stage, (dt) => {
    const m = [X, ...T].map((v) => stepS(v, dt)).some(Boolean);
    draw();
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const w = p && unproj(C, p[0], p[1], 0);
    X.t = w ? clamp(w[0] - LEN / 2, 4, W - LEN - 3) : REST;
    const n = near(X.t), off = gap(X.t, n), on = off < REACH;
    T.forEach((v, i) => { v.t = i === n && on ? 1 : 0; });
    hoses.forEach((h, i) => { h.hose.classList.toggle("hi", i === n); h.gun.classList.toggle("hi", i === n); });
    read.textContent = w ? (on ? Math.round(45 * (1 - off / REACH)) : 0) + " l" : "rest";
    B.wake();
  }
  aim(null);
  draw();
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => [X, ...T].forEach((q) => Object.assign(q, opt(v))), destroy: bag.dispose };
}

hairline({
  name: "gasstation",
  means: "A gas station: the car pulls up at the pointer, and the nearer pump's hose and nozzle reach out to its filler.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[170, 160], [290, 220], [230, 190], null],
  mount,
});
