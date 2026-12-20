/**
 * Courthouse: a wide flight of steps up to a porch of eight columns, a gabled
 * roof, and a great pair of scales standing on its ridge. Behind the columns
 * the front is open to the court, the judge's bench on its dais. The nearer
 * the pointer comes to the middle of the porch, the further the columns part
 * to show the bench, and the scales tip to the pointer's side. At rest the
 * columns stand a little apart and the scales hang uneven, bright. The slider
 * is how far the columns part.
 *
 * The pattern: continuous values on springs; the hit is the pointer's place
 * across the porch's front, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, fillet, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 116, CX = W / 2, D = 34, PF = 54, FL = 13, CT = 49, ET = 56, AZ = 76, NICHE = 27, Q = Math.SQRT1_2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-4, -4, 0], [W + 4, -4, 0], [-4, 76, 0], [W + 4, 76, 0], [CX, PF, AZ + 33]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const onX = (ring, x) => poly(ring.map((q) => P(x, q.u, q.v)));
  const mark = (d, cls) => mk("path", { d, class: cls }, g);

  // the podium and its steps, up to the porch floor
  block(-4, -4, W + 4, 76, 0, 3, 3, 1.4);
  block(0, 0, W, PF + 2, 3, FL);
  for (let i = 0; i < 4; i++) block(10, PF, W - 10, 73 - i * 4, 3 + i * 2.5, 5.5 + i * 2.5, 0.8, 0.7);

  // the court: its back wall with a panel, the judge's chair and the bench on a dais
  block(2, 2, W - 2, D - 8, FL, CT);
  mark(poly([P(CX - NICHE, D - 8, FL), P(CX + NICHE, D - 8, FL), P(CX + NICHE, D - 8, CT), P(CX - NICHE, D - 8, CT)]), "");
  mark([-18, 18].map((x) => poly([P(CX + x - 5, D - 8, FL + 8), P(CX + x + 5, D - 8, FL + 8), P(CX + x + 5, D - 8, CT - 5), P(CX + x - 5, D - 8, CT - 5)])).join(""), "nf lo");
  const bench = mk("g", {}, g), bs = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(bench), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s.sil; };
  bs(CX - 22, D - 8, CX + 22, D + 9, FL, FL + 2.5);
  const lit = [bs(CX - 5.5, D - 5, CX + 5.5, D - 2, FL + 2.5, FL + 26, 1.4)];
  lit.push(bs(CX - 19, D, CX - 9, D + 6, FL + 2.5, FL + 10), bs(CX - 10, D, CX + 10, D + 7, FL + 2.5, FL + 15));
  mk("path", { class: "nf lo", d: poly(rrect(CX - 7.5, FL + 4.8, CX + 7.5, FL + 12.4, 0.8, 3).map((q) => P(q.u, D + 7, q.v))) }, bench);
  lit.push(bs(CX + 10, D, CX + 19, D + 6, FL + 2.5, FL + 10));
  // the front walls on either side of the opening
  block(2, D - 8, CX - NICHE, D + 2, FL, CT);
  block(CX + NICHE, 2, W - 2, D + 2, FL, CT);
  let win = "";
  for (const y of [8, 21]) win += onX(rrect(y, FL + 9, y + 7, FL + 28, 3.4, 5), W - 2);
  mark(win, "nf");

  // the columns, four to a side
  const cols = [];
  for (let k = 0; k < 8; k++) {
    const side = k < 4 ? -1 : 1, n = k < 4 ? 3 - k : k - 4;
    const base = solid(g), shaft = solid(g), cap = solid(g), flute = mk("path", { class: "nf lo" }, g);
    cols.push({ k, home: CX + side * (6.6 + n * 14), far: CX + side * (27 + n * 7.4), base, shaft, cap, flute });
  }

  // the entablature and the gabled roof, its pediment set with a round boss
  block(-1, -1, W + 1, PF + 2, CT, ET, 1.2, 1.2);
  const tri = (y, b) => [[-3 + b * 4, ET + b], [W + 3 - b * 4, ET + b], [CX, AZ - b * 1.3]].map(([x, z]) => P(x, y, z));
  const soft = (h, r) => fillet(h, h.map(() => r), 3);
  mark(poly(soft(hull(tri(-3, 0).concat(tri(PF + 3, 0))), 1.6)), "sil");
  mark(poly(soft(tri(PF + 3, 0), 1.4)), "nf");
  mark(poly(soft(tri(PF + 3, 2.4), 1)), "nf lo");
  mark(poly(circ(4.6, 28).map((q) => P(CX + q.u, PF + 3, ET + 8 + q.v))), "nf");

  // the scales on the ridge
  const SY = PF - 5, sg = mk("g", {}, g), part = (cls) => mk("path", { class: cls }, sg);
  const [fr, fi] = rings(CX - 5, SY - 5, CX + 5, SY + 5, 1.2, 0.9);
  put(solid(g), prism(P, front, fr, fi, AZ - 3, AZ + 3));
  g.append(sg);
  const post = part("sil"), beam = part("sil"), cords = part("nf"), pans = [part("sil"), part("sil")], knob = part("sil");
  post.setAttribute("d", poly(hull(ringAt(P, disc(CX, SY, 1.5, 14), AZ + 3).concat(ringAt(P, disc(CX, SY, 1, 14), AZ + 29)))));
  const kb = P(CX, SY, AZ + 30.5); knob.setAttribute("d", poly(circ(3.4, 22).map((q) => [kb[0] + q.u, kb[1] + q.v])));

  const gap = spring(0.1), tip = spring(-0.36);
  let last = "";
  function draw() {
    const key = gap.x.toFixed(3) + tip.x.toFixed(3);
    if (key === last) return;
    last = key;
    for (const c of cols) {
      const x = c.home + (c.far - c.home) * gap.x, y = PF - 4;
      put(c.base, prism(P, front, disc(x, y, 3.6), null, FL, FL + 2));
      put(c.shaft, prism(P, front, disc(x, y, 2.7), null, FL + 2, CT - 2.4));
      put(c.cap, prism(P, front, disc(x, y, 3.6), null, CT - 2.4, CT));
      c.flute.setAttribute("d", [-0.9, 0.9].map((o) => seg(P(x + o + 1.8, y - o + 1.8, FL + 4), P(x + o + 1.8, y - o + 1.8, CT - 4))).join(""));
    }
    const L = 23, hz = AZ + 27, e = [-1, 1].map((s) => [CX + s * L * Math.cos(tip.x), hz - s * L * Math.sin(tip.x)]);
    const bar = [[e[0][0], e[0][1] - 0.8], [CX, hz - 1.8], [e[1][0], e[1][1] - 0.8], [e[1][0], e[1][1] + 0.8], [CX, hz + 1.8], [e[0][0], e[0][1] + 0.8]].map(([x, z]) => P(x, SY, z));
    beam.setAttribute("d", poly(fillet(bar, [0.8, 4, 0.8, 0.8, 4, 0.8], 3)));
    cords.setAttribute("d", e.map(([x, z]) => [-7, 7].map((o) => seg(P(x, SY, z), P(x + o * Q, SY - o * Q, z - 15))).join("")).join(""));
    e.forEach(([x, z], i) => pans[i].setAttribute("d", poly(hull(ringAt(P, disc(x, SY, 7.6, 28), z - 15).concat(ringAt(P, disc(x, SY, 3.4, 20), z - 18.4))))));
  }

  const B = register(stage, (dt) => { const a = stepS(gap, dt), b = stepS(tip, dt); draw(); return a || b; });
  bag.add(B.unregister);

  const o = P(0, PF, FL), ux = P(1, PF, FL)[0] - o[0];
  const hi = (on) => { for (const s of lit) s.classList.toggle("hi", on); for (const s of [beam, ...pans]) s.classList.toggle("hi", !on); };
  function leave() { gap.t = 0.1; tip.t = -0.36; hi(false); read.textContent = "rest"; B.wake(); }
  function move([sx, sy]) {
    const x = (sx - o[0]) / ux;
    if (x < -12 || x > W + 60 || sy < 20 || sy > 312) return leave();
    const u = (x - CX) / CX;
    gap.t = clamp(1.15 - Math.abs(u) * 0.85, 0.15, 1) * reach;
    tip.t = clamp(u, -1, 1) * 0.34;
    hi(true);
    read.textContent = Math.round(gap.t * 400) + " cm";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}
hairline({
  name: "courthouse",
  means: "A courthouse with scales on its roof: near the middle of the porch the columns part to show the judge's bench, and the scales tip.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.1],
  tour: [[160, 190], [110, 160], [230, 220], null],
  mount,
});
