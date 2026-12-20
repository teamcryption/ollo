/**
 * Halloween porch: a crooked little house with a bent gable, a porch on
 * leaning posts, a cobweb in its corner, a broom by the door and five carved
 * pumpkins on the deck, the steps and the path. The pointer picks a pumpkin:
 * a small ghost rises out of it wearing the lid, and the others peep out less
 * the farther they are, staggered from it, and the house leans over to look.
 * At rest the lids are on and the
 * biggest pumpkin is bright. The slider is how high the ghosts rise.
 *
 * The pattern: one of many at different places; the hit is the nearest
 * pumpkin's resting centre on screen.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

// x, y, the height it stands on, radius
const PUMPKINS = [[84, 53, 8, 7.5], [24, 84, 0, 15], [49, 68, 5.4, 7.5], [106, 66, 0, 11], [93, 92, 0, 14]];
const FAV = 1, CUT = 50, Q = 0.8, D = 8; // the lid's cut in degrees, how squat a pumpkin is, the deck's height
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let rise = value;
  const C = Cam(45, 0.5, 1.86);
  fit(C, [[0, 0, -4], [124, 0, -4], [0, 114, -4], [116, 106, -4], [44, 22, 106]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  let into = g; // the group being drawn into: the house's two halves lean, the rest stands
  const path = (cls, d, at = into) => mk("path", { class: cls, d }, at);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const soft = (pts, r = 1.5) => poly(fillet(pts, pts.map(() => r), 4));

  box(0, 0, 124, 114, -4, 0, 18, 2);

  // the house: its right wall, its bent front, then the roof's slope and the gable's trim
  const house = [mk("g", {}, g)];
  into = house[0];
  const F = 38, f = (x, z) => P(x, F, z), t = (x, z) => P(x, F + 5, z);
  path("sil", soft([P(98, F, 0), P(98, 6, 0), P(95, 6, 58), P(95, F, 58)], 0.6));
  path("sil", soft([f(8, 0), f(98, 0), f(95, 56), f(47, 101), f(12, 60)], 0.6));
  path("nf lo", [66, 74, 82].map((z) => seg(f(18 + (z - 66) * 0.85, z), f(84 - (z - 66) * 1.06, z))).join(""));
  path("", soft([f(44, 68), f(55, 66), f(56, 78), f(50, 83), f(44, 79)], 2.5));
  path("nf lo", seg(f(50, 68), f(50, 82)) + seg(f(44.5, 74), f(55.5, 73)));
  const ridge = [44, 106], eave = [103, 50], back = (x, z) => P(x, 2, z);
  path("sil", soft([t(...ridge), back(...ridge), back(...eave), t(...eave)], 1.5));
  for (const k of [0.25, 0.5, 0.75]) { const x = lerp(ridge[0], eave[0], k), z = lerp(ridge[1], eave[1], k); path("nf lo", seg(P(x, 4, z), P(x, F + 3, z))); }
  path("sil", soft([t(...ridge), t(...eave), t(99, 49), t(45, 99), t(9, 54), t(4, 55)], 1.2));

  // the door, with its frame and knob, and two lopsided windows
  path("", soft([f(44, D), f(66, D), f(67, 37), f(55, 41), f(43, 38)], 2));
  path("nf lo", soft([f(46.5, D), f(63.5, D), f(64, 35), f(55, 38.4), f(45.6, 35.6)], 2));
  mk("circle", { class: "dot m", cx: f(61, 22)[0], cy: f(61, 22)[1], r: 1.8 }, into);
  for (const w of [[[17, 18], [34, 16], [35, 34], [19, 36]], [[76, 17], [90, 19], [91, 35], [77, 33]]]) {
    path("", soft(w.map((q) => f(...q)), 1.5));
    const m = (a, b) => f((w[a][0] + w[b][0]) / 2, (w[a][1] + w[b][1]) / 2);
    path("nf lo", seg(m(0, 1), m(2, 3)) + seg(m(1, 2), m(3, 0)));
  }

  // the porch: deck, steps, broom, then posts and their slanting roof
  into = g;
  box(5, F, 101, 62, 0, D);
  path("nf lo", [44, 50, 56].map((y) => seg(P(7, y, D), P(99, y, D))).join(""));
  box(42, 62, 69, 68, 0, 5.4);
  box(42, 68, 69, 74, 0, 2.8);
  const stick = [P(72, 53, D + 11), P(69, 40, 44)];
  path("nf", seg([stick[0][0] - 1, stick[0][1]], [stick[1][0] - 1, stick[1][1]]) + seg([stick[0][0] + 1, stick[0][1]], [stick[1][0] + 1, stick[1][1]]));
  path("sil", soft([P(71, 52, D + 12), P(74, 53, D + 12), P(79, 58, D), P(69, 58, D)], 1.5));
  path("nf lo", seg(P(72.6, 53, D + 9), P(72.4, 58, D + 1)) + seg(P(73.4, 53, D + 9), P(75.6, 58, D + 1)));
  const deckSlot = mk("g", {}, g);
  house.push(mk("g", {}, g));
  into = house[1];
  for (const [a, b] of [[8, 11], [38, 36], [71, 74], [98, 95]]) path("sil", poly(hull(ringAt(P, disc(a, 59, 1.9, 14), D).concat(ringAt(P, disc(b, 59, 1.9, 14), 47)))));
  const roof = (x0, x1, y, z) => [P(x0, y, z), P(x1, y, z)];
  const [r0, r1] = roof(6, 99, F, 56), [r3, r2] = roof(2, 106, 64, 47), [r4, r5] = roof(2, 106, 64, 44.4);
  path("sil", soft([r0, r1, r2, r5, r4, r3], 1.2));
  path("nf lo", seg(r3, r2) + [0.35, 0.68].map((k) => seg(P(lerp(6, 2, k) + 1, lerp(F, 64, k), lerp(56, 47, k)), P(lerp(99, 106, k) - 1, lerp(F, 64, k), lerp(56, 47, k)))).join(""));
  // the cobweb, in the corner under the porch roof
  const web = (a, r) => P(10.6 + r * Math.cos(a), 61, 44 - r * Math.sin(a)), rays = [0, 0.4, 0.8, 1.2, 1.55];
  path("nf lo", rays.map((a) => seg(web(a, 0), web(a, 19))).join("") + [6, 11.5, 17].map((r) => open(rays.flatMap((a, i) => (i ? [web(a - 0.2, r * 0.87), web(a, r)] : [web(a, r)])))).join(""));

  into = g;

  // the pumpkins, far to near: body, carved face, the opening, its ghost, the lid
  const items = PUMPKINS.map(([x, y, z, r], k) => {
    const grp = mk("g", {}, k === 0 ? deckSlot : g), zc = z + Q * r * Math.sin(rad(58));
    const at = (th, ph, m = 1) => P(x + m * r * Math.cos(rad(ph)) * Math.cos(rad(45 + th)), y + m * r * Math.cos(rad(ph)) * Math.sin(rad(45 + th)), zc + Q * r * Math.sin(rad(ph)));
    const ring = (ph) => ringAt(P, disc(x, y, r * Math.cos(rad(ph))), zc + Q * r * Math.sin(rad(ph)));
    const span = (a, b) => Array.from({ length: 12 }, (_, i) => ring(lerp(a, b, i / 11))).flat();
    const body = path("sil", poly(hull(span(-58, CUT))), grp);
    path("nf lo", [-74, -48, 48, 74].map((th) => open(Array.from({ length: 12 }, (_, i) => at(th, lerp(-46, CUT - 3, i / 11))))).join(""), grp);
    const eye = (s) => soft([at(s * 10, 14), at(s * 34, 14), at(s * 21, 33)], 0.6);
    path("", eye(-1) + eye(1) + soft([at(-36, 0), at(-18, -8), at(-9, -4), at(0, -10), at(9, -4), at(18, -8), at(36, 0), at(20, -25), at(9, -22), at(0, -30), at(-20, -25)], 0.5), grp);
    path("", poly(ring(CUT)), grp);
    const ghost = path("", "", grp), eyes = [-1, 1].map(() => mk("circle", { class: "dot m", r: r * 0.16 }, grp)), lid = mk("g", {}, grp);
    const top = P(x, y, zc + Q * r), s = r * 0.2;
    const cap = path("sil", poly(hull(span(CUT, 88))), lid);
    const stem = path("sil", soft([[top[0] - s * 1.5, top[1] + s * 0.8], [top[0] + s * 1.5, top[1] + s * 0.8], [top[0] + s * 1.5, top[1] - s * 3], [top[0] + s * 3, top[1] - s * 5.4], [top[0] + s * 0.6, top[1] - s * 5.4], [top[0] - s * 0.9, top[1] - s * 3]], 0.8), lid);
    return { x, y, r, zl: zc + Q * r * Math.sin(rad(CUT)), mid: P(x, y, zc), hi: [body, cap, stem], ghost, eyes, lid, z: tween(0), last: NaN };
  });
  function draw(p, h) {
    if (h === p.last) return;
    p.last = h;
    const w = p.r * 0.5, y0 = P(0, 0, 0)[1];
    p.lid.setAttribute("transform", `translate(0 ${P(0, 0, h)[1] - y0})`);
    p.ghost.setAttribute("d", h < 0.3 ? "" : poly(hull(ringAt(P, disc(p.x, p.y, w * 1.1), p.zl).concat(ringAt(P, disc(p.x, p.y, w * 0.95), p.zl + h)))));
    const c = P(p.x, p.y, p.zl + h - p.r * 0.45);
    p.eyes.forEach((e, i) => { e.setAttribute("cx", c[0] + (i ? 1 : -1) * w * 0.75); e.setAttribute("cy", c[1] + w * 0.9); e.setAttribute("visibility", h > p.r * 0.6 ? "visible" : "hidden"); });
  }

  // the lean: both halves skewed about the line where the house meets its deck
  const lean = tween(0), base = P(52, 46, D)[1];
  let leanLast = NaN;
  function drawLean(a) {
    if (a === leanLast) return;
    leanLast = a;
    for (const h of house) h.setAttribute("transform", `translate(0 ${base}) skewX(${-a}) translate(0 ${-base})`);
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(lean, now);
    drawLean(tval(lean, now));
    for (const p of items) { draw(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the nearest resting centre, measured against each pumpkin's own size
  function hit([sx, sy]) {
    let best = -1, bd = 48;
    items.forEach((p, k) => { const d = Math.hypot(p.mid[0] - sx, p.mid[1] - sy) - p.r; if (d < bd) { bd = d; best = k; } });
    return best;
  }
  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((p, k) => {
      const d = from < 0 ? 0 : Math.hypot(p.x - items[from].x, p.y - items[from].y);
      const h = a < 0 ? 0 : k === a ? 1 : clamp(0.8 - d / 140, 0.2, 0.6);
      tset(p.z, h * rise * (0.45 + p.r / 22), now, (d / 20) * 45);
      p.hi.forEach((el) => el.classList.toggle("hi", k === (a < 0 ? FAV : a)));
    });
    const dx = a < 0 ? 0 : items[a].mid[0] - P(52, 46, D)[0];
    tset(lean, a < 0 ? 0 : Math.sign(dx) * Math.min(6, 4 + Math.abs(dx) / 40), now, 0);
    read.textContent = a < 0 ? "rest" : Math.round(rise * (0.45 + items[a].r / 22)) + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { rise = v; if (act >= 0) setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "halloweenporch",
  means: "A crooked porch with carved pumpkins: a ghost rises from the one under the pointer, wearing its lid, and the house leans over.",
  rules: [1, 2, 3, 5],
  range: [12, 21, 28],
  tour: [[115, 207], [193, 257], [249, 226], null],
  mount,
});
