/**
 * Salt pans: shallow pools divided by low banks, a cone of raked salt in each,
 * and a six-sailed windmill at the far corner. Salt gathers where the pointer
 * is: the cone there grows tall, the ones around it less. At rest the heaps
 * are uneven, one bright. The slider is how tall the salt stands.
 *
 * The pattern: a continuous field (terrain), one spring per cone; the hit is
 * on the banks' plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [0, 40, 84, 122], YS = [0, 40, 80, 116], BANK = 2.2, Z = 3, W = 0.6;
const FAV = 4, RESTS = [0.5, 0.2, 0.34, 0.62, 0.12, 0.2, 0.42, 0.05];
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let high = value;
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[-4, -4, 0], [126, -4, 0], [-4, 120, 0], [120, 114, -5], [18, 18, 76]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [sr, si] = rings(-4, -4, 126, 120, 12, 1.4);
  put(solid(g), prism(P, front, sr, si, -5, Z));

  const pans = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    if (!i && !j) continue;
    const [r] = rings(XS[i] + BANK, YS[j] + BANK, XS[i + 1] - BANK, YS[j + 1] - BANK, i === 2 && j === 2 ? 9 : 4, 1);
    mk("path", { d: poly(ringAt(P, r, Z)) }, g);
    // the far banks go down to the water; two ripples lie on it
    mk("path", { class: "nf lo", d: open(ringAt(P, run(r, (q) => !front(q)), W - 1)) }, g);
    const x = (XS[i] + XS[i + 1]) / 2, y = (YS[j] + YS[j + 1]) / 2, x1 = XS[i + 1], y1 = YS[j + 1];
    mk("path", { class: "nf lo", d: seg(P(x1 - 20, y1 - 6, W), P(x1 - 8, y1 - 6, W)) + seg(P(x1 - 6, YS[j] + 8, W), P(x1 - 6, YS[j] + 17, W)) }, g);
    pans.push({ x, y });
  }

  // the windmill: a tapered tower, a pointed cap, six sails turned to the viewer
  const mx = 18, my = 18, base = disc(mx, my, 13), neck = disc(mx, my, 9);
  mk("path", { class: "sil", d: poly(hull([...ringAt(P, base, Z), ...ringAt(P, neck, 45)])) }, g);
  const [cx] = P(mx, my, 0), zy = (z) => P(mx, my, z)[1];
  const arched = (w, y, h) => `M${cx - w} ${y}V${y - h}Q${cx - w} ${y - h - w} ${cx} ${y - h - w}Q${cx + w} ${y - h - w} ${cx + w} ${y - h}V${y}Z`;
  mk("path", { class: "nf", d: arched(5, zy(Z) + 11, 13) }, g);
  mk("path", { class: "sil", d: poly(hull([...ringAt(P, disc(mx, my, 10.5), 44), P(mx, my, 58), P(mx + 0.6, my - 0.6, 57.6)])) }, g);
  const hub = P(mx + 8, my + 8, 48), arm = (a, r) => [hub[0] + r * Math.cos(a), hub[1] + r * Math.sin(a)];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.32;
    mk("path", { d: poly([arm(a, 7), arm(a, 50), arm(a + 0.36, 43), arm(a + 0.3, 12)]) }, g);
    mk("path", { class: "nf lo", d: seg(arm(a + 0.34, 26), arm(a, 26)) + seg(arm(a + 0.35, 36), arm(a, 38)) }, g);
    mk("path", { class: "nf sil", d: seg(hub, arm(a, 53)) }, g);
  }
  mk("path", { class: "sil", d: poly(circ(4, 20).map((q) => [hub[0] + q.u, hub[1] + q.v])) }, g);

  pans.forEach((q, k) => { q.k = k; q.rest = RESTS[k]; q.sp = spring(q.rest); q.last = NaN; });
  for (const q of [...pans].sort((a, b) => a.x + a.y - b.x - b.y)) { q.el = mk("path", { class: "sil" }, g); q.cr = mk("path", { class: "nf lo" }, g); }
  function draw(q) {
    const v = q.sp.x * high;
    if (v === q.last) return;
    q.last = v;
    const h = 11 + 36 * v, r = 9 + 6 * v, lay = (t) => ringAt(P, disc(q.x, q.y, r * (1 - t) ** 0.9 + 0.9), W + h * t);
    q.el.setAttribute("d", poly(hull([0, 0.35, 0.7, 0.97, 1].flatMap(lay))));
    // the rake's two marks round the heap
    q.cr.setAttribute("d", [0.28, 0.6].map((t) => open(ringAt(P, run(disc(q.x, q.y, r * (1 - t) ** 0.9 - 0.4), front), W + h * t))).join(""));
  }
  const B = register(stage, (dt) => { let m = false; for (const q of pans) { if (stepS(q.sp, dt)) m = true; draw(q); } return m; });
  bag.add(B.unregister);

  function aim(p) {
    let near = null, bd = Infinity;
    for (const q of pans) {
      const d = p ? Math.hypot(p[0] - q.x, p[1] - q.y) : 0;
      if (p && d < bd) { bd = d; near = q; }
      q.sp.t = p ? Math.exp(-((Math.max(0, d - 8) / 38) ** 2)) : q.rest;
    }
    for (const q of pans) q.el.classList.toggle("hi", p ? q === near : q.k === FAV - 1);
    read.textContent = p ? Math.round(4 + 20 * near.sp.t) + " t" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], Z); aim(x < -20 || y < -20 || x > 142 || y > 136 ? null : [x, y]); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null); pans.forEach(draw);
  return { set: (v) => { high = v; pans.forEach(draw); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "saltpans",
  means: "Shallow salt pans under a windmill: the cone of salt nearest the pointer grows tall, and the cones around it less.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.25],
  tour: [[96, 206], [203, 260], [302, 206], null],
  mount,
});
