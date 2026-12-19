/**
 * Police station: a two-storey station with a shield over its steps, barred
 * cell windows and a radio mast, and a garage beside it. The garage door
 * rolls up as the pointer comes down to it, and the patrol car drives out
 * across the forecourt until its nose is at the pointer. Only the part of
 * the car outside the garage is drawn. The read-out is how far the door is
 * up. The slider is how quickly it all follows.
 *
 * The pattern: a continuous place (one spring); the hit is on the ground.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg,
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

const W = 118, D = 110, F = 48, GX0 = 69, GX1 = 109, GH = 27, CAR = 46, CX = 76, CW = 25, CLEAR = 0.6, REST = 0.82;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, box, fy, fx, top } = kit(svg, 1.86, [[0, D, -4], [W, 0, -4], [W, D, -4], [0, 0, 60], [12, 14, 84]]);
  box(g, 0, 0, W, D, -4, 0, 3, 1.4);

  // the station: two storeys, a parapet, and the radio mast on its roof
  box(g, 4, 8, 62, F, 0, 55, 1.2);
  box(g, 2.6, 6.6, 63.4, F + 1.4, 55, 59, 1.4, 1.6);
  line(g, seg(P(14, 16, 59), P(14, 16, 84)) + seg(P(8, 16, 78), P(20, 16, 78)) + seg(P(10, 16, 72), P(18, 16, 72)), "nf sil");
  box(g, 34, 18, 50, 32, 59, 65, 1.2);
  // string course, upstairs windows, the shield, and the barred cells on the side
  let d = seg(P(5, F, 28), P(61, F, 28));
  for (const x of [8, 48]) d += fy(F, x, 34, x + 11, 48) + seg(P(x + 5.5, F, 34), P(x + 5.5, F, 48)) + fy(F, x, 8, x + 11, 22) + seg(P(x, F, 15), P(x + 11, F, 15));
  for (const y of [13, 31]) {
    d += fx(62, y, 39, y + 12, 50);
    for (const k of [3, 6, 9]) d += seg(P(62, y + k, 39), P(62, y + k, 50));
  }
  line(g, d);
  const shield = fillet([[33.5, 50], [41, 48], [41, 39], [33.5, 32], [26, 39], [26, 48]], [1, 1.4, 3, 1, 3, 1.4], 4);
  line(g, poly(shield.map(([x, z]) => P(x, F, z))), "sil");
  line(g, poly(shield.map(([x, z]) => P(33.5 + (x - 33.5) * 0.62, F, 41.6 + (z - 41.6) * 0.62))));
  // the entrance: double door, canopy, steps and two lamps
  line(g, fy(F, 25, 4, 42, 22), "");
  line(g, seg(P(33.5, F, 4), P(33.5, F, 22)) + fy(F, 27, 8, 32, 19.5) + fy(F, 35, 8, 40, 19.5));
  box(g, 22, F, 45, F + 12, 0, 2, 1);
  box(g, 23.5, F, 43.5, F + 7, 2, 4, 0.8, 0.7);
  box(g, 22, F, 45, F + 8, 23, 26, 1);

  // the garage, its doorway and the door's slats
  box(g, 62, 12, 115, F, 0, 33, 1.2);
  box(g, 61.6, 10.6, 116.4, F + 1.4, 33, 36.5, 1.4, 1.6);
  line(g, fy(F, GX0, 0, GX1, GH), "");
  const inside = line(g, ""), door = line(g, "", "sil hi"), slats = line(g, "");
  // the forecourt's bay lines
  line(g, seg(P(GX0 + 4, 56, 0), P(GX0 + 4, 104, 0)) + seg(P(GX1 - 2, 56, 0), P(GX1 - 2, 104, 0)) + seg(P(10, 74, 0), P(10, 102, 0)) + seg(P(34, 74, 0), P(34, 102, 0)) + seg(P(58, 74, 0), P(58, 102, 0)));

  // the patrol car, cut at the garage's face: no point of it is drawn behind y = F
  const Q = (x, y, z) => P(x, Math.max(F, y), z), car = mk("g", {}, g);
  const body = solid(car), doors = line(car, ""), wheels = line(car, "", "sil"), hubs = line(car, ""), cabin = solid(car), glass = line(car, ""), bar = solid(car);
  const block = (s, a, b, z0, z1, i) => put(s, { sil: poly(hull(ringAt(Q, a, z0).concat(ringAt(Q, b, z1)))), crease: open(ringAt(Q, run(i, front), z1)) });
  function drawCar(y) {
    const on = y + CAR > F + 0.5;
    car.setAttribute("visibility", on ? "visible" : "hidden");
    if (!on) return;
    const x = CX, X = CX + CW, r = (a, b, c, e, n = 2) => rrect(a, b, c, e, n, 4), quad = (p) => poly(p.map((q) => Q(...q)));
    block(body, r(x, y, X, y + CAR, 3), r(x, y, X, y + CAR, 3), 2.5, 9.5, r(x + 1, y + 1, X - 1, y + CAR - 1, 2));
    block(cabin, r(x + 1, y + 6, X - 1, y + 33), r(x + 3, y + 10, X - 3, y + 24), 9.5, 17, r(x + 3.7, y + 10.7, X - 3.7, y + 23.3, 1.4));
    block(bar, r(x + 4, y + 15, X - 4, y + 19, 1), r(x + 4, y + 15, X - 4, y + 19, 1), 17, 19.6, r(x + 4.6, y + 15.6, X - 4.6, y + 18.4, 0.6));
    const s = (z) => (z - 9.5) / 7.5;
    const side = (a, b) => quad([[X - 1 - 2 * s(11), a, 11], [X - 1 - 2 * s(16), Math.max(a, y + 11), 16], [X - 1 - 2 * s(16), Math.min(b, y + 23), 16], [X - 1 - 2 * s(11), b, 11]]);
    const fr = (z) => y + 33 - 6 * s(z);
    glass.setAttribute("d", side(y + 8.5, y + 16) + side(y + 18, y + 27.5) + quad([[x + 3, fr(10.6), 10.6], [X - 3, fr(10.6), 10.6], [X - 4.4, fr(16), 16], [x + 4.4, fr(16), 16]]));
    const n = y + CAR;
    doors.setAttribute("d", [8, 17, 27].map((k) => seg(Q(X, y + k, 4), Q(X, y + k, 9))).join("") + seg(Q(X, y + 1, 6), Q(X, n - 2, 6)) + fy(Math.max(F, n), x + 2, 5.4, x + 6, 7.8) + fy(Math.max(F, n), X - 6, 5.4, X - 2, 7.8));
    let w = "", h = "";
    for (const k of [9, 36.5]) if (y + k > F + 1) {
      w += poly(circ(4, 20).map((q) => Q(X, y + k + q.u, 4 + q.v)));
      h += poly(circ(1.9, 14).map((q) => Q(X, y + k + q.u, 4 + q.v)));
    }
    wheels.setAttribute("d", w); hubs.setAttribute("d", h);
  }

  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const T = spring(REST, opt(value)), lift = (t) => clamp(t / CLEAR, 0, 1);
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const zb = 0.8 + lift(t) * (GH - 5);
    let s = "";
    for (let z = GH - 4; z > zb + 1; z -= 4) s += seg(P(GX0 + 0.8, F, z), P(GX1 - 0.8, F, z));
    slats.setAttribute("d", s);
    door.setAttribute("d", fy(F, GX0, zb, GX1, GH));
    inside.setAttribute("d", zb > 10 ? open([P(GX0 + 11, F, zb), P(GX0 + 11, F, 9), P(GX1, F, 9)]) : "");
    drawCar(F - CAR + clamp((t - CLEAR) / (1 - CLEAR), 0, 1) * 58);
  }
  const B = register(stage, (dt) => { const m = stepS(T, dt); draw(T.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const y = p && unproj(C, p[0], p[1], 0)[1];
    T.t = p ? (y < F ? clamp((y - 8) / (F - 8), 0, 1) * CLEAR : CLEAR + clamp((y - F) / 58, 0, 1) * (1 - CLEAR)) : REST;
    read.textContent = p ? Math.round(lift(T.t) * 100) + "%" : "rest";
    B.wake();
  }
  aim(null);
  draw(T.x);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => Object.assign(T, opt(v)), destroy: bag.dispose };
}

hairline({
  name: "policestation",
  means: "A police station with a garage: the door rolls up under the pointer and the patrol car drives out to it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 120], [215, 200], [180, 240], null],
  mount,
});
