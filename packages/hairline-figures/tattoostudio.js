/**
 * Tattoo studio: two walls hung with framed flash, a padded client chair in
 * the middle, a lamp on a folding arm over it and a cabinet with the machine
 * and its inks. The pointer lays the chair back: the back goes down as the
 * leg rest comes up. At rest it sits half up, its back bright. The slider is
 * how quickly the chair follows.
 *
 * The pattern: a continuous aim (one spring for the angle); the hit is the
 * pointer's own screen x, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The scene's camera and its few builders: boxes, rounds, turned pots, masses, marks on a wall or a top. */
function kit(svg, S, W, D, H, walls, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, walls ? H : 0], [W, -T, walls ? H : 0]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const path = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), m = Math.min(x1 - x0, y1 - y0), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, m * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const cone = (p, x, y, r0, z0, r1, z1, cls = "sil") => line(p, poly(hull(ringAt(P, disc(x, y, r0), z0).concat(ringAt(P, disc(x, y, r1), z1)))), cls);
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 20).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const barD = (pts, r) => poly(hull(pts.flatMap((a) => ball(a, r))));
  const bar = (p, pts, r, cls = "sil") => line(p, barD(pts, r), cls);
  // a convex mass between world points, its corners rounded on screen
  const massD = (pts, r = 2) => { const h = hull(pts.map((q) => P(...q))); return poly(fillet(h, h.map(() => r), 4)); };
  const mass = (p, pts, r) => line(p, massD(pts, r), "sil");
  // a turned pot from its profile of [radius, height], mouth open
  const potD = (x, y, z, prof) => {
    const e = (r, h, a) => { const c = P(x, y, z + h), k = r * S; return [c[0] + k * Math.cos(a), c[1] + k * 0.5 * Math.sin(a)]; };
    const n = prof.length - 1, arc = (i, a, b) => Array.from({ length: 13 }, (_, j) => e(...prof[i], a + (b - a) * j / 12));
    const up = prof.slice(1, n).map(([r, h]) => e(r, h, 0)), dn = prof.slice(1, n).reverse().map(([r, h]) => e(r, h, Math.PI));
    return [poly([...arc(0, Math.PI, 0), ...up, ...arc(n, 0, -Math.PI), ...dn]), open(arc(n, 0, Math.PI))];
  };
  const pot = (p, x, y, z, prof) => { const d = potD(x, y, z, prof); return [line(p, d[0], "sil"), line(p, d[1])]; };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  if (walls) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  return { C, P, front, g, line, path, box, cyl, cone, bar, barD, massD, mass, potD, pot, fy, fx };
}
const REST = 64, LOW = 4, HIGH = 80;
const loop = (n, f) => Array.from({ length: n }, (_, i) => f(i * 2 * Math.PI / n));
const MARKS = {
  heart: loop(28, (t) => [Math.sin(t) ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]),
  bolt: [[0.3, 1], [-0.6, -0.1], [-0.05, -0.1], [-0.3, -1], [0.6, 0.2], [0.05, 0.2]],
  gem: [[-0.55, 0.7], [0.55, 0.7], [1, 0.25], [0, -0.95], [-1, 0.25]],
  rose: loop(50, (t) => { const r = 0.78 + 0.22 * Math.cos(5 * t); return [r * Math.cos(t), r * Math.sin(t)]; }),
  eye: loop(28, (t) => [1.1 * Math.cos(t), 0.6 * Math.sin(t) * Math.abs(Math.sin(t)) ** 0.5]),
  clover: loop(48, (t) => { const r = 0.62 + 0.36 * Math.sin(3 * t); return [r * Math.cos(t), -r * Math.sin(t)]; }),
  drop: loop(24, (t) => [0.75 * Math.sin(t) * Math.sin(t / 2), Math.cos(t)]),
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, path, box, cyl, bar, barD, massD, fy, fx } = kit(svg, 1.78, 112, 98, 90, true);

  // the flash on the walls, each frame with one drawing
  const frame = (right, a, z, w, h, m) => {
    const at = right ? (u, v) => P(u, 0, v) : (u, v) => P(0, u, v), f = right ? fy : fx, k = Math.min(w, h) * 0.32, cu = a + w / 2, cv = z + h / 2;
    const mark = (pts) => pts.map(([u, v]) => at(cu + (right ? u : -u) * k, cv + v * k));
    line(g, f(0, a, z, a + w, z + h, 0.8), "sil"); line(g, f(0, a + 2, z + 2, a + w - 2, z + h - 2, 0.5));
    line(g, poly(mark(MARKS[m])), "nf");
    if (m === "rose" || m === "eye") line(g, poly(mark(loop(16, (t) => [0.36 * Math.cos(t), 0.36 * Math.sin(t)]))));
    if (m === "gem") line(g, open(mark([[-1, 0.25], [-0.35, 0.25], [0, -0.95], [0.35, 0.25], [1, 0.25]])) + open(mark([[-0.35, 0.25], [0.35, 0.25]])));
  };
  frame(1, 12, 46, 23, 34, "rose"); frame(1, 39, 64, 17, 18, "bolt"); frame(1, 39, 42, 17, 18, "clover");
  frame(1, 60, 50, 24, 28, "heart"); frame(1, 88, 58, 18, 22, "drop");
  frame(0, 10, 58, 19, 24, "gem"); frame(0, 10, 32, 19, 22, "eye");
  // the ink shelves on the other wall
  for (const z of [40, 62]) {
    box(g, 0, 36, 8, 92, z - 2, z, 0.8, 0.5);
    for (let c = 0; c < 6; c++) {
      const y = 41 + c * 9.2, q = disc(4.4, y, 3, 20);
      line(g, poly(hull(ringAt(P, q, z).concat(ringAt(P, q, z + 7), ringAt(P, disc(4.4, y, 0.8), z + 12)))), "sil");
    }
  }
  // the arm lamp's foot and post, behind the chair
  cyl(g, 26, 14, 7, 0, 3); bar(g, [[26, 14, 3], [26, 14, 50]], 1.1);

  const PX = 50, Y0 = 34, Y1 = 60;
  // the chair's foot and column
  box(g, 42, 37, 76, 57, 0, 4, 5); box(g, 52, 41, 66, 53, 4, 20, 3);
  const chair = mk("g", {}, g), pad = () => [line(chair, "", "sil"), line(chair, "")];
  const back = pad(), headrest = pad(), leg = pad(), seat = pad(), arm = pad();
  back[0].classList.add("hi");
  // a pad from [x, z] along an angle: its padded face on the line, its thickness under it
  const lay = (s, x, z, a, off, len, th, y0, y1, r) => {
    const c = Math.cos(a), n = Math.sin(a), up = c >= 0 ? [-n, c] : [n, -c];
    const at = (u, y, h) => [x + c * u + up[0] * h, y, z + n * u + up[1] * h];
    s[0].setAttribute("d", massD([off, off + len].flatMap((u) => [y0, y1].flatMap((y) => [at(u, y, 0), at(u, y, -th)])), r));
    s[1].setAttribute("d", poly(rrect(off + 1.8, y0 + 2, off + len - 1.8, y1 - 2, 2, 5).map((q) => P(...at(q.u, q.v, 0)))));
  };
  lay(seat, 48, 28, 0, 0, 28, 7, Y0, Y1, 5);

  // the artist's stool
  cyl(g, 68, 86, 7.4, 0, 1.6); cyl(g, 68, 86, 1.3, 1.6, 11, 0); cyl(g, 68, 86, 9, 11, 16, 1.2);
  // the cabinet: drawers, ink caps and the machine
  box(g, 12, 72, 36, 92, 3, 26, 2);
  for (const x of [15, 33]) cyl(g, x, 90, 1.6, 0, 3, 0);
  for (const z of [10.6, 18.2]) path(g, [[14, 92, z], [34, 92, z]]);
  for (const z of [7, 14.5, 22]) path(g, [[21, 92, z], [27, 92, z]], "nf");
  for (const x of [16, 21, 26]) cyl(g, x, 76, 1.9, 26, 28.5, 0);
  bar(g, [[15, 87, 27.4], [24, 86, 29]], 1.3); bar(g, [[26, 86, 29], [31, 85, 30]], 2.6);
  // the lamp's arms go over everything
  const arm1 = line(g, "", "sil"), arm2 = line(g, "", "sil"), hood = line(g, "", "sil"), rim = line(g, "");
  // the hood follows the sitter's chest; the elbow folds over it
  const hang = (x, y, z) => {
    const hd = Math.hypot(x - 26, y - 14), dz = z + 10 - 50, d = Math.hypot(hd, dz), h = Math.sqrt(900 - d * d / 4), m = 0.5 - h * dz / d / hd;
    const e = [26 + (x - 26) * m, 14 + (y - 14) * m, 50 + dz / 2 + h * hd / d];
    arm1.setAttribute("d", barD([[26, 14, 50], e], 1.2)); arm2.setAttribute("d", barD([e, [x, y, z + 10]], 1.2));
    hood.setAttribute("d", poly(hull(ringAt(P, disc(x, y, 10), z).concat(ringAt(P, disc(x, y, 10), z + 1.4), ringAt(P, disc(x, y, 3), z + 10)))));
    rim.setAttribute("d", open(ringAt(P, disc(x, y, 10), z + 1.6).slice(0, 8)));
  };

  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) }), t = spring(REST, opt(value));
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(t, dt);
    if (t.x !== last) {
      last = t.x;
      const a = Math.PI - last * Math.PI / 180, f = (last - LOW) / (HIGH - LOW), h = 39 - 3 * (1 - f);
      hang(lerp(40, 67, f), 42, lerp(47, 60, f));
      lay(back, PX - 3, 28, a, 2, 32, 6, Y0, Y1, 5);
      lay(headrest, PX - 3, 28, a, 35, 9, 5, Y0 + 5, Y1 - 5, 4);
      lay(leg, 75, 28, -f * 1.15, 2, 24, 6, Y0 + 2, Y1 - 2, 5);
      arm[0].setAttribute("d", massD([50, 70].flatMap((x) => [Y1 - 1, Y1 + 4].flatMap((y) => [[x, y, h], [x, y, h - 3]])), 3));
      arm[1].setAttribute("d", seg(P(58, Y1 + 2, 25), P(58, Y1 + 2, h - 4)) + seg(P(62, Y1 + 2, 25), P(62, Y1 + 2, h - 4)));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    // left lays it down, right sits it up
    t.t = p ? lerp(LOW, HIGH, clamp((p[0] - 120) / 170, 0, 1)) : REST;
    read.textContent = p ? Math.round(t.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { Object.assign(t, opt(v)); }, destroy: bag.dispose };
}

hairline({
  name: "tattoostudio",
  means: "A tattoo studio: the padded chair lies back or sits up as the pointer crosses the room, under its arm lamp.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 170], [200, 180], [280, 180], null],
  mount,
});
