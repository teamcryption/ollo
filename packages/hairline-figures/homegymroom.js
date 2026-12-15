/**
 * Home gym: two walls of a room with a treadmill before a tall mirror, a rack
 * of dumbbells on the other wall, a ball in the corner and a mat with a
 * kettlebell. The treadmill's deck turns on its hinge under the console and
 * points at the pointer: a slope to run on when it is low, folded upright when
 * it is high. At rest it stands at a slight incline, bright. The slider is how
 * quickly the deck follows. The mat rolls out as the deck folds away.
 *
 * The pattern: one continuous aim, a spring on an angle; the hit is on the
 * upright plane the deck swings in, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The room's camera and its few builders: boxes, marks on a wall, round things. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const soft = (pts, r) => fillet(pts, pts.map(() => r), 3);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const W3 = (pts) => pts.map((q) => P(...q));
  const pane = (pts, r = 1.4) => poly(soft(W3(pts), r));
  const rod = (p, pts, cls = "nf") => line(p, open(W3(pts)), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => {
    const at = (R) => circ(R, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), s = solid(p);
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  const ball = (p, x, y, z, r, cls = "") => {
    const c = P(x, y, z);
    return line(p, poly(circ(r * S, 40).map((q) => [c[0] + q.u, c[1] + q.v])), cls);
  };
  // the point under the pointer on the wall plane y = y, as [x, z]
  const O = P(0, 0, 0), ax = P(1, 0, 0), az = P(0, 0, 1);
  const onY = (p, y) => {
    const x = (p[0] - O[0]) / (ax[0] - O[0]) + y;
    return [x, (p[1] - O[1] - (ax[1] - O[1]) * (x + y)) / (az[1] - O[1])];
  };
  const shift = (el, x, y, z) => {
    const q = P(x, y, z);
    el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
  };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const s = solid(g), b = 0.9, i = T - b;
  put(s, {
    sil: poly(soft(W3([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]]), 2.4)),
    crease: open(fillet(W3([[W - b, b - T, H], [W - b, i - T, H], [i - T, i - T, H], [i - T, D - b, H], [b - T, D - b, H]]), [0, 2, 2, 2, 0], 3)),
  });
  return { C, P, g, soft, line, pane, rod, box, fy, fx, top, cyl, ball, onY, shift };
}
const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
const W = 112, D = 98, H = 70, HX = 30, HZ = 5, L = 60, Y0 = 34, Y1 = 60, MAX = 76, REST = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, pane, rod, box, fx, fy, top, cyl, ball, onY } = kit(svg, 1.9, W, D, H);

  // the mirror, with the light across it
  line(g, fx(0, 22, 8, 88, 62, 1.4), "");
  line(g, fx(0, 24.4, 10.4, 85.6, 59.6, 1));
  for (const [a, b] of [[74, 58], [68, 46], [44, 26]]) rod(g, [[0, a, b], [0, a - 16, b - 22]], "nf lo");

  // the ball in the corner, the rack and its dumbbells
  ball(g, 17, 15, 12, 12, "sil");
  const [gx, gy] = P(17, 15, 12);
  for (const k of [-0.5, 0, 0.5]) line(g, open(Array.from({ length: 21 }, (_, i) => { const a = rad(-70 + i * 7); return [gx + 22.8 * Math.sin(a), gy + 22.8 * (k * 0.9 + 0.32 * Math.cos(a) * 0.8)]; }).filter(([x, y]) => Math.hypot(x - gx, y - gy) < 21.4)));
  const bell = (x, z, r) => {
    for (const y of [3, 12]) {
      const c = (yy, rr) => circ(rr, 28).map((q) => P(x + q.u, yy, z + r + q.v));
      line(g, poly(hull(c(y, r).concat(c(y + 5, r)))), "sil");
      line(g, poly(c(y + 5, r - 1)));
    }
  };
  box(g, 46, 1, 49, 17, 0, 41, 0.8, 0.5);
  for (const [z, r] of [[8, 5], [22, 4.4], [35, 3.6]]) {
    box(g, 49, 2, 104, 17, z - 2, z, 0.8, 0.5);
    for (let i = 0; i < 5; i++) bell(56 + i * 10.4, z, r);
  }
  box(g, 104, 1, 107, 17, 0, 41, 0.8, 0.5);

  // the treadmill: feet, motor hood, the far upright, the console and the far rail
  box(g, 18, Y0 - 4, 62, Y0 - 1, 0, 2, 0.8, 0.5);
  box(g, 18, Y0 - 4, 30, Y1 + 4, 1, 8, 2, 1);
  const post = (y) => { line(g, pane([[24, y, 6], [28, y, 6], [22, y, 41], [18, y, 41]], 1), ""); };
  const rail = (y) => rod(g, [[20, y, 38], [38, y, 34], [40, y, 31.6], [26, y, 22]], "nf sil");
  post(Y0 - 2); rail(Y0 - 2);
  box(g, 15, Y0 - 3, 22, Y1 + 3, 37, 41, 1.6, 0.8);
  box(g, 15, Y0 + 4, 18.4, Y1 - 4, 41, 52, 1.4, 0.7);
  line(g, fx(18.4, Y0 + 6, 43, Y1 - 6, 50, 0.8));

  const deck = solid(g), belt = line(g, "");
  post(Y1 + 2); rail(Y1 + 2);
  box(g, 30, Y1 + 1, 62, Y1 + 4, 0, 2, 0.8, 0.5);

  // the kettlebell, and the mat with its roll, which the deck's angle rolls out
  rod(g, [[95.4, 70.6, 10], [94.6, 71.4, 15], [96.2, 69.8, 18], [99.8, 66.2, 18], [101.4, 64.6, 15], [100.6, 65.4, 10]], "nf sil");
  ball(g, 98, 68, 6, 6.4, "sil");
  const mat = line(g, "", ""), hem = line(g, ""), roll = line(g, "", "sil"), curl = line(g, "");
  const ringY = (x, y, r) => circ(r, 32).map((q) => P(x + q.u, y, r + q.v));

  function draw(deg) {
    const k = clamp(deg / 60, 0, 1), mx = 78 - 42 * k, mr = 6 - 2.6 * k;
    mat.setAttribute("d", top(0, mx, 76, 106, 95, 2));
    hem.setAttribute("d", top(0, mx, 78, 104, 93, 1.4));
    roll.setAttribute("d", poly(hull(ringY(mx, 76, mr).concat(ringY(mx, 95, mr)))));
    curl.setAttribute("d", poly(ringY(mx, 95, mr * 0.5)));
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
    const q = (u, y, t) => P(HX + u * c - t * s, y, HZ + u * s + t * c), pts = [];
    for (const u of [0, L]) for (const y of [Y0, Y1]) for (const t of [-3.6, 0]) pts.push(q(u, y, t));
    const h = hull(pts), t = deg < 39 ? 0 : -3.6, r = [3, 3, 3, 3];
    put(deck, {
      sil: poly(fillet(h, h.map(() => 2.4), 3)),
      crease: poly(fillet([q(1.4, Y0 + 1.4, t), q(L - 1.4, Y0 + 1.4, t), q(L - 1.4, Y1 - 1.4, t), q(1.4, Y1 - 1.4, t)], r, 3)),
    });
    // the belt on top; underneath, the frame's two cross bars and its rollers
    belt.setAttribute("d", t === 0
      ? poly(fillet([q(3, Y0 + 5, t), q(L - 4, Y0 + 5, t), q(L - 4, Y1 - 5, t), q(3, Y1 - 5, t)], r, 3))
      : [6, 22, 25, 41, 44, L - 5].map((u) => seg(q(u, Y0 + 1.6, t), q(u, Y1 - 1.6, t))).join(""));
  }

  const sp = spring(REST, opt(value));
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (sp.x !== last) draw((last = sp.x));
    return m;
  });
  bag.add(B.unregister);
  deck.sil.classList.add("hi");

  function aim(p) {
    if (p) {
      const [x, z] = onY(p, (Y0 + Y1) / 2);
      sp.t = clamp((Math.atan2(z - HZ, Math.max(0.1, x - HX)) * 180) / Math.PI, 0, MAX);
    } else sp.t = REST;
    read.textContent = p ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => Object.assign(sp, opt(v)), destroy: bag.dispose };
}

hairline({
  name: "homegymroom",
  means: "A home gym cut open: the treadmill's deck tilts up to the pointer, and the mat rolls out as it folds away.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[177, 127], [250, 150], [250, 215], null],
  mount,
});
