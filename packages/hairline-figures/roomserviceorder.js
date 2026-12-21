/**
 * Room service: a guest room door in a corridor corner, and before it a
 * draped trolley with a push bar, a lower shelf, a bud vase, a glass and a
 * plate under a domed cloche. The cloche follows the pointer's height: the
 * higher the pointer above the trolley, the higher the dome lifts off the
 * plate. At rest it is just cracked open, bright. The slider is the reach.
 *
 * The pattern: one continuous aim, a spring on a height; the hit is tested
 * against the trolley's resting top, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const W3 = (pts) => pts.map((q) => P(...q));
  const soft = (pts, r) => fillet(pts, pts.map(() => r), 3);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rod = (p, pts, cls = "nf") => line(p, open(W3(pts)), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (p, x, y, r, z0, z1, b = 0.7) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const s = solid(g), b = 0.9, i = T - b;
  put(s, {
    sil: poly(soft(W3([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]]), 2.4)),
    crease: open(fillet(W3([[W - b, b - T, H], [W - b, i - T, H], [i - T, i - T, H], [i - T, D - b, H], [b - T, D - b, H]]), [0, 2, 2, 2, 0], 3)),
  });
  return { C, P, front, g, W3, line, rod, box, fy, fx, disc, cyl };
}

const W = 116, D = 84, H = 86, TZ = 38, CX = 64, CY = 46, DR = 15, REST = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const { P, g, line, rod, box, fy, fx, disc, cyl } = kit(svg, 1.78, W, D, H);

  // the door: frame, leaf with two panels, handle and spy-hole; a picture on the side wall
  line(g, fy(0, 50, 0, 90, 70, 1), "");
  line(g, fy(0.4, 53.5, 0, 86.5, 67, 0.8), "");
  line(g, fy(0.4, 57, 38, 83, 62, 1)); line(g, fy(0.4, 57, 6, 83, 32, 1));
  rod(g, [[80, 0.4, 35], [80, 3.5, 35], [75, 3.5, 35]], "");
  const sp = P(70, 0.4, 54); line(g, poly(circ(1.4, 14).map((q) => [sp[0] + q.u, sp[1] + q.v])), "");
  line(g, fx(0, 16, 34, 52, 62, 1), ""); line(g, fx(0, 19, 37, 49, 59, 0.6));
  rod(g, [[0, 22, 40], [0, 30, 52], [0, 36, 45], [0, 46, 56]], "nf lo");

  // the trolley: push bar, wheels and legs, lower shelf, draped top
  for (const y of [34, 58]) rod(g, [[31, y, TZ], [24, y, TZ + 11]], "");
  rod(g, [[24, 33, TZ + 11], [24, 59, TZ + 11]], "");
  box(g, 34, 31, 94, 61, 9, 11, 1.4, 0.8);
  for (const [x, y] of [[32, 29], [96, 29], [32, 63], [96, 63]]) { cyl(g, x, y, 2.4, 0, 4.8, 0); rod(g, [[x, y, 4.8], [x, y, 27]], ""); }
  box(g, 30, 27, 98, 65, 26, TZ, 3, 1.4);
  let folds = "";
  for (const x of [44, 58, 72, 86]) folds += open([P(x, 65, TZ - 2), P(x + 1, 65, 27)]);
  for (const y of [40, 52]) folds += open([P(98, y, TZ - 2), P(98, y + 1, 27)]);
  line(g, folds);

  // the glass, the plate and its dish, the dome, the bud vase
  cyl(g, 38, 58, 2.6, TZ, TZ + 8);
  cyl(g, CX, CY, 17, TZ, TZ + 1.6, 3);
  const mound = [];
  for (const [r, z] of [[10, 0], [8, 3], [5, 5], [2, 6]]) mound.push(...ringAt(P, disc(CX + 1, CY, r, 20), TZ + 1.6 + z));
  line(g, poly(hull(mound)), "nf");
  const dome = mk("path", { class: "sil hi" }, g), rim = line(g, ""), knob = line(g, "", "");
  cyl(g, 90, 33, 2, TZ, TZ + 10);
  rod(g, [[90, 33, TZ + 10], [90.5, 33, TZ + 16]]);
  const fc = P(90.5, 33, TZ + 18); line(g, poly(circ(2.6 * 1.78, 20).map((q) => [fc[0] + q.u, fc[1] + q.v])), "");

  const lift = spring(REST);
  let last = NaN;
  function draw(z) {
    if (z === last) return;
    last = z;
    const base = TZ + 1.8 + z, pts = [];
    for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); pts.push(...ringAt(P, disc(CX, CY, DR * Math.cos(t), 28), base + DR * 0.9 * Math.sin(t))); }
    dome.setAttribute("d", poly(hull(pts)));
    rim.setAttribute("d", poly(ringAt(P, disc(CX, CY, DR, 36), base + 1.2)));
    const top = base + DR * 0.9;
    knob.setAttribute("d", poly(hull(ringAt(P, disc(CX, CY, 2.2, 16), top).concat(ringAt(P, disc(CX, CY, 2.2, 16), top + 3)))));
  }
  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(lift.x); return m; });
  bag.add(B.unregister);

  const c = P(CX, CY, TZ), zu = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  function aim([sx, sy]) {
    const over = Math.abs(sx - c[0]) < 70 && sy < c[1] + 30 && sy > c[1] - 150;
    lift.t = over ? clamp((c[1] - sy) / zu - 8, 0, reach) : REST;
    read.textContent = over ? Math.round(lift.t) + " cm" : "rest";
    B.wake();
  }
  read.textContent = "rest";
  draw(REST);
  bag.add(pointer(stage, { move: aim, leave: () => { lift.t = REST; read.textContent = "rest"; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "roomserviceorder",
  means: "A room service trolley at a guest room door: the cloche follows the pointer up off the plate, just cracked open at rest.",
  rules: [1, 3, 5, 8],
  range: [12, 22, 30],
  tour: [[203, 150], [203, 109], [210, 130], null],
  mount,
});
