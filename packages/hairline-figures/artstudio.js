/**
 * Art studio: an attic under a steep roof, one slab. The back wall is a low
 * knee wall and the roof leans in over it with three skylights; the gable
 * wall has shelves of brush jars and paint. A studio easel stands in the
 * middle, its mast hinged on a runner base, with a big canvas on the ledge;
 * a stool with a palette and two spare canvases wait around it. The pointer's
 * height tilts the mast back and raises the canvas along it. At rest it
 * leans a little and a jar of brushes is bright. The slider is the reach.
 *
 * The pattern: one continuous part; a spring follows the pointer's height,
 * read on the mast's upright plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 106, D = 88, K = 30, H = 72, R = 20, T = 4, EX = 62, EY = 56, REST = 0.22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-T - 2, -T - 2, H], [W + 2, -T, 0], [-T, D + 2, 0], [W + 2, D + 2, -4], [-T, R, H + 3], [W, R, H + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  // a rounded box, a line on it, and panels on the two kinds of upright face
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const qy = (x0, z0, x1, z1, y, r = 1) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const qx = (y0, z0, y1, z1, x, r = 1) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  // a turned thing (jar, flask, pot, stool): its outline from a profile of [radius, height]
  const turnedD = (x, y, prof) => {
    const arc = ([r, z], a0, a1) => Array.from({ length: 13 }, (_, k) => { const a = rad(a0 + (a1 - a0) * k / 12), q = P(x, y, z); return [q[0] + r * C.S * Math.cos(a), q[1] + r * C.S * C.k * Math.sin(a)]; });
    const e = prof[prof.length - 1], mid = prof.slice(1, -1), side = (s) => ([r, z]) => { const q = P(x, y, z); return [q[0] + s * r * C.S, q[1]]; };
    return [poly([...arc(prof[0], 180, 0), ...mid.map(side(1)), ...arc(e, 0, -180), ...mid.slice().reverse().map(side(-1))]), open(arc(e, 0, 180))];
  };
  const turned = (p, x, y, prof) => { const s = solid(p), [sil, crease] = turnedD(x, y, prof); put(s, { sil, crease }); return s; };
  // the attic: a slab, the gable wall, the knee wall, the leaning roof with its skylights
  const g = mk("g", {}, svg);
  box(g, -T - 2, -T - 2, W + 2, D + 2, -4, 0, 3, 1.4);
  ln(g, poly(fillet([P(-T, D, 0), P(-T, D, H), P(-T, R - 2, H), P(0, R - 2, H + 2.5), P(W, R - 2, H + 2.5), P(W, -T, K + 1), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0)], [1, 3, 2, 2, 3, 2, 1, 1, 1, 1], 4)), "sil");
  ln(g, open([P(W, 0, 0), P(W, 0, K), P(W, R, H), P(0, R, H), P(0, D, H)]) + open([P(0, 0, 0), P(0, 0, K), P(0, R, H)]) + seg(P(0, 0, K), P(W, 0, K)) + open([P(W, 0, 3), P(0, 0, 3), P(0, D, 3)]));
  const onR = (x, t) => P(x, t * R, K + t * (H - K)), pane = (a, b, c, d) => poly(fillet([onR(a, c), onR(b, c), onR(b, d), onR(a, d)], [2, 2, 2, 2], 3));
  for (let k = 0; k < 3; k++) {
    const a = 8 + k * 32;
    ln(g, pane(a, a + 26, 0.12, 0.9), "sil");
    ln(g, pane(a + 2, a + 24, 0.18, 0.84) + seg(onR(a + 13, 0.18), onR(a + 13, 0.84)) + seg(onR(a + 4, 0.4), onR(a + 10, 0.66)));
  }

  // the gable wall's shelves: jars of brushes, paint tins, a roll of paper
  const jar = (x, y, z, r, h, n) => {
    const grp = mk("g", {}, g);
    for (let k = 0; k < n; k++) {
      const a = (k - (n - 1) / 2) * 1.5, p = P(x, y, z + h), q = [p[0] + a * 3, p[1] - (10 + (k * 5) % 4) * C.S * 0.8];
      mk("path", { class: "sil", d: seg([p[0] + a, p[1]], q) }, grp);
      mk("path", { class: "sil", d: poly(hull([[q[0] - 1.6, q[1]], [q[0] + 1.6, q[1]], [q[0] + 1.2, q[1] - 4], [q[0] + a * 0.4, q[1] - 7], [q[0] - 1.2, q[1] - 4]])) }, grp);
    }
    turned(grp, x, y, [[r, z], [r, z + h]]);
    return grp;
  };
  box(g, 0, 28, 9, 82, 20, 22, 1, 0.7);
  turned(g, 4.5, 34, [[4, 22], [4, 30]]);
  turned(g, 4.5, 44, [[4, 22], [4, 30]]);
  turned(g, 4.5, 54, [[4, 22], [4, 28]]);
  turned(g, 4.5, 64, [[3, 22], [3, 29], [1.4, 31], [1.4, 34]]);
  turned(g, 4.5, 73, [[3, 22], [3, 29], [1.4, 31], [1.4, 34]]);
  box(g, 0, 28, 9, 82, 42, 44, 1, 0.7);
  jar(4.5, 36, 44, 3.6, 8, 3);
  const star = jar(4.5, 52, 44, 4.2, 9, 5);
  box(g, 1, 62, 8, 78, 44, 47, 0.8, 0.6);
  box(g, 1, 64, 7, 77, 47, 50, 0.8, 0.6);

  // spare canvases leaning on the knee wall
  const slab = (f, w, v0, v1, d) => poly(hull([[0, 0], [1, 0], [1, 1], [0, 1]].flatMap(([a, b]) => [f(a * w, lerp(v0, v1, b), 0), f(a * w, lerp(v0, v1, b), d)])));
  for (const [x, w, h, y] of [[72, 25, 26, 5], [84, 18, 17, 11]]) {
    const f = (u, v, d) => P(x + u, y + d - v * 0.18, v);
    ln(g, slab(f, w, 0, h, 1.6), "sil");
    ln(g, poly([f(1.6, 1.6, 1.6), f(w - 1.6, 1.6, 1.6), f(w - 1.6, h - 1.6, 1.6), f(1.6, h - 1.6, 1.6)]));
  }

  // the easel: runners and cross bar stay, the mast, the canvas and the strut are drawn by the spring
  const bar = (p, q, w) => poly(hull([p, q].flatMap(([x, y, z]) => [[-w, -w, 0], [w, -w, 0], [w, w, 0], [-w, w, 0], [-w, -w, w], [w, -w, w], [w, w, w], [-w, w, w]].map(([a, b, c]) => P(x + a, y + b, z + c)))));
  box(g, EX - 18, 24, EX - 14, 68, 0, 3.4, 1.5, 0.7);
  box(g, EX + 14, 24, EX + 18, 68, 0, 3.4, 1.5, 0.7);
  box(g, EX - 18, 28, EX + 18, 32, 3.4, 6, 1.2, 0.7);
  const strut = ln(g, "", "sil");
  box(g, EX - 18, EY - 2, EX + 18, EY + 2, 3.4, 6.4, 1.2, 0.7);
  const mast = [-5, 5].map(() => ln(g, "", "sil")), cnv = ln(g, "", "sil"), art = ln(g, ""), clampEl = ln(g, "", "sil"), ledge = ln(g, "", "sil");

  const CW = 46, CH = 34, sp = spring(REST);
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const a = rad(5 + t * 33), s = Math.sin(a), c = Math.cos(a), up = 9 + t * 20;
    // a point on the mast: u across, v along it, d out of its face
    const f = (u, v, d) => P(EX + u, EY - v * s + d * c, 6 + v * c + d * s);
    mast.forEach((m, k) => m.setAttribute("d", slab((u, v, d) => f(u + (k ? 4 : -6), v, d), 2.4, 0, 60, 2)));
    const py = EY - 34 * s, pz = 6 + 34 * c;
    strut.setAttribute("d", bar([EX, 30, 6], [EX, py, pz], 1));
    cnv.setAttribute("d", slab((u, v, d) => f(u - CW / 2, v, d + 2), CW, up, up + CH, 2.4));
    const q = (u, v) => f(u * CW - CW / 2, up + v * CH, 4.4), hill = (h, w, o) => Array.from({ length: 21 }, (_, k) => q(0.06 + k * 0.044, h + w * Math.sin(k * 0.3 + o)));
    art.setAttribute("d", poly([q(0.06, 0.08), q(0.94, 0.08), q(0.94, 0.92), q(0.06, 0.92)]) + open(hill(0.42, 0.12, 0.4)) + open(hill(0.26, 0.08, 3)) + poly(Array.from({ length: 24 }, (_, k) => q(0.7 + 0.08 * Math.cos(k * Math.PI / 12), 0.72 + 0.11 * Math.sin(k * Math.PI / 12)))));
    ledge.setAttribute("d", slab((u, v, d) => f(u - 19, v, d + 2), 38, up - 2.4, up, 5));
    clampEl.setAttribute("d", slab((u, v, d) => f(u - 4, v, d + 1.6), 8, up + CH - 2, up + CH + 2, 4));
  }

  // the stool with the palette, nearest to us
  turned(g, 94, 60, [[6.4, 0], [6.4, 1.4]]);
  turned(g, 94, 60, [[1.4, 1.4], [1.4, 17]]);
  turned(g, 94, 60, [[7.4, 17], [8, 18], [8, 20]]);
  const ell = (x, y, r, k = 1) => poly(Array.from({ length: 24 }, (_, i) => P(x + r * Math.cos(i * Math.PI / 12), y + r * k * Math.sin(i * Math.PI / 12), 20)));
  ln(g, ell(94, 60, 6, 0.8) + ell(91, 61, 1.1) + ell(94, 57.6, 1.1) + ell(97, 59, 1.1) + ell(96, 62, 1.1));

  const mark = (o) => { star.querySelectorAll(".sil").forEach((e) => e.classList.toggle("hi", !o)); cnv.classList.toggle("hi", o); };
  const say = (p) => Math.round(5 + p * 33) + "°";
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let on = null;
  function go(p) {
    sp.t = p === null ? REST : p;
    if ((p !== null) !== on) { on = p !== null; mark(on); }
    read.textContent = on ? say(p) : "rest";
    B.wake();
  }
  // the hit: the pointer's height on the mast's upright plane, y = EY
  function at([sx, sy]) {
    const c = Math.SQRT1_2, x = (sx - C.ox) / C.S / c + EY, z = ((x + EY) * c * C.k - (sy - C.oy) / C.S) / Math.sqrt(1 - C.k * C.k);
    return clamp((z - 10) / 50, 0, 1) * lerp(0.7, 1, reach);
  }
  go(null);
  bag.add(pointer(stage, { move: (p) => go(at(p)), leave: () => go(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "artstudio",
  means: "An attic art studio under skylights: the easel tilts back and raises its canvas to the height of the pointer.",
  rules: [1, 3, 5, 8],
  range: [0, 0.8, 1],
  tour: [[193, 200], [193, 124], [193, 160], null],
  mount,
});
