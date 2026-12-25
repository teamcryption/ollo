/**
 * Self-driving car: a driverless pod on a stretch of street, glass all round,
 * sliding doors in its side and a scanner on the roof. Scan rings lie on the
 * road about it. The pointer is something in the street: the rings spread to
 * reach it, the outermost one bright, and the car edges along its lane. At
 * rest the rings are drawn in close. The slider is how far the scan reaches.
 *
 * The pattern: one continuous reach shared out over a row of rings, on
 * springs; the hit is on the road's plane, measured from the car at rest.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, unproj, spring,
  stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and a few builders: boxes, rounds, hulls, marks on a face or a top. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, a, i, z0, z1); };
  const box = (p, ...a) => { const s = solid(p); put(s, boxD(...a)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  // the rounded hull of any world points, and a ball or a bar with round ends
  const sh = (w, r = 1.6) => { const h = hull(w.map((q) => P(...q))); return poly(fillet(h, h.map(() => r), 3)); };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (a, b, r) => poly(hull(ball(a, r).concat(ball(b, r))));
  return { C, P, g, line, disc, boxD, box, cyl, sh, ball, pill };
}

const X = 66, Y = 46, KERB = 29, L = 25, W = 13, N = 4;
const REST = [2.5, 5.5, 9, 13];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value, over = null;
  const { C, P, g, line, box, cyl, sh, ball, pill } = kit(svg, 1.8,
    [[-X, Y, -5], [X, -Y, -5], [X, Y, -5], [-X, -Y, 44]], 168);
  box(g, -X, -Y, X, Y, -5, 0, 7, 1.6);
  // the street: two kerbs, the crossing's bars
  for (const y of [-KERB, KERB]) line(g, seg(P(-X + 2, y, 0), P(X - 2, y, 0)) + seg(P(-X + 2, y + 1.6 * Math.sign(y), 0), P(X - 2, y + 1.6 * Math.sign(y), 0)));
  for (let i = 0; i < 6; i++) {
    const y = -24 + i * 9.6;
    line(g, poly(fillet([[51, y - 2.4], [61, y - 2.4], [61, y + 2.4], [51, y + 2.4]].map(([a, b]) => P(a, b, 0)), [1, 1, 1, 1], 3)));
  }
  const ringEls = REST.map(() => line(g, "", "nf sil"));
  // the far pavement: two street trees and a signal
  for (const [x, r] of [[-46, 9], [-12, 7.5]]) {
    cyl(g, x, -38, 1.2, 0, 14, 0.4);
    line(g, poly(hull(ball([x, -38, 20], r).concat(ball([x, -38, 27], r * 0.72)))), "sil");
  }
  cyl(g, 46, -37, 1.1, 0, 24, 0.4);
  line(g, pill([46, -37, 25], [46, -37, 36], 3.6), "sil");
  for (const z of [26, 30.5, 35]) line(g, poly(circ(1.5, 14).map((q) => P(46 + q.u, -37, z + q.v))));

  // the pod: one rounded profile along the street, given the car's width
  const car = mk("g", {}, g);
  const prof = (d, lo, hi) => fillet([[-L + d, lo], [L - d, lo], [L - d, 17], [L - 6 - d * 0.7, hi], [-L + 6 + d * 0.7, hi], [-L + d, 17]], [3, 3, 5, 6, 6, 5], 5);
  const side = prof(0, 4, 33), wheel = (x, r, y) => circ(r, 24).map((q) => P(x + q.u, y, 5.6 + q.v));
  line(car, poly(hull(wheel(16, 5.6, W).concat(wheel(16, 5.6, W - 4)))), "sil");
  line(car, poly(hull(side.flatMap(([x, z]) => [P(x, W, z), P(x, -W, z)]))), "sil");
  line(car, open(prof(0.2, 4, 32.6).filter(([, z]) => z > 8).map(([x, z]) => P(x, W - 1, z))));
  // the side glass, split by the doors
  line(car, poly(fillet([[-L + 3.4, 16], [L - 3.4, 16], [L - 8, 29], [-L + 8, 29]], [2, 2, 3, 3], 4).map(([x, z]) => P(x, W, z))), "nf");
  line(car, seg(P(0, W, 29), P(0, W, 6)) + seg(P(-11, W, 29), P(-11, W, 6)) + seg(P(11, W, 29), P(11, W, 6)) + seg(P(-2, W, 12), P(-2, W, 10)) + seg(P(2, W, 12), P(2, W, 10)));
  // the windscreen on the slope, the light bar under it
  const ws = (y, t) => P(L - 0.1 - 6 * t, y, 17 + 16 * t);
  line(car, poly(fillet([ws(W - 3, 0.08), ws(-W + 3, 0.08), ws(-W + 3, 0.8), ws(W - 3, 0.8)], [3, 3, 3, 3], 4)), "nf");
  line(car, poly(rrect(-W + 3, 9, W - 3, 12, 1.5, 4).map((q) => P(L, q.u, q.v))));
  for (const x of [-15, 15]) { line(car, poly(wheel(x, 5.6, W + 0.4)), "sil"); line(car, poly(wheel(x, 2.4, W + 0.4))); }
  // the scanner
  cyl(car, 0, 0, 8, 33, 35.5, 1);
  const eye = cyl(car, 0, 0, 5, 35.5, 42, 0.9);
  line(car, open(circ(5, 36).filter((q) => q.u + q.v > 0).sort((a, b) => a.u - a.v - b.u + b.v).map((q) => P(q.u, q.v, 38.5))));

  const off = REST.map((v) => spring(v)), shift = spring(-5);
  const last = REST.map(() => ""), O = P(0, 0, 0), XX = P(1, 0, 0);
  function draw() {
    const s = shift.x;
    off.forEach((o, k) => {
      const key = s.toFixed(2) + "," + o.x.toFixed(2);
      if (key === last[k]) return;
      last[k] = key;
      const d = Math.max(1, o.x);
      ringEls[k].setAttribute("d", poly(rrect(s - L - d, -W - d, s + L + d, W + d, 7 + d, 12).map((q) => P(q.u, q.v, 0.2))));
    });
    car.setAttribute("transform", `translate(${((XX[0] - O[0]) * s).toFixed(2)} ${((XX[1] - O[1]) * s).toFixed(2)})`);
  }
  const B = register(stage, (dt) => { let m = stepS(shift, dt); for (const o of off) m = stepS(o, dt) || m; draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    let reach = 0;
    if (over) {
      const [x, y] = over;
      reach = clamp(Math.hypot(Math.max(0, Math.abs(x) - L), Math.max(0, Math.abs(y) - W)), 15, max);
      shift.t = clamp(x * 0.22, -10, 10);
    } else shift.t = -5;
    off.forEach((o, k) => { o.t = over ? (reach * (k + 1)) / N : REST[k]; });
    ringEls.forEach((e, k) => { e.classList.toggle("hi", !!over && k === N - 1); });
    eye.sil.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(reach * 1.5) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = Math.abs(x) > X + 14 || Math.abs(y) > Y + 14 ? null : [x, y]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "robotaxi",
  means: "A driverless pod car: its scan rings spread over the street until they reach the pointer.",
  rules: [1, 3, 5, 8],
  range: [22, 28, 31],
  tour: [[175, 237], [290, 222], [115, 190], null],
  mount,
});
