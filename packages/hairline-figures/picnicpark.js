/**
 * Park picnic: a blanket spread under a broad tree, a wicker basket, a cut
 * melon and a flask on it, a bench behind. The nearer the pointer comes to
 * the basket, the wider its lid swings open and the higher the bottle and the
 * loaf stand out of it, while the melon's slices fan apart. At rest the lid
 * stands a little ajar, bright. The slider is how far the lid can open.
 *
 * The pattern: a continuous aim on one number; the hit is the pointer's
 * distance, on the ground plane, from where the basket stands.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const B0 = [42, 44], BL = 42, BW = 28, BH = 21, AJAR = 16, BZ = 1.4;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const S = 1.9, C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -4], [116, 0, -4], [0, 112, -4], [116, 112, -4], [18, 18, 98]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const round = (c, r, n = 20) => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * Math.PI * 2), c[1] + r * Math.sin((i / n) * Math.PI * 2)]);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8, at = g) => { const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(at); put(s, prism(P, front, a, i, z0, z1)); return s; };

  box(0, 0, 116, 112, -4, 0, 18, 2);

  // the tree: a trunk with two roots, and a crown of one lobed outline
  mk("path", { class: "sil", d: poly(hull(ringAt(P, disc(20, 20, 6.4), 0).concat(ringAt(P, disc(20, 20, 4.4), 46)))) }, g);
  const T = P(20, 20, 70), lobes = [], K = 7;
  for (let i = 0; i < 112; i++) {
    const a = (i / 112) * Math.PI * 2, w = Math.abs(Math.sin((a * K) / 2 + 0.5)), r = 1 + 0.16 * w ** 0.7;
    lobes.push([T[0] + 60 * r * Math.cos(a), T[1] + 39 * r * Math.sin(a)]);
  }
  mk("path", { class: "sil", d: poly(lobes) }, g);
  for (const [x, y, r] of [[-26, -8, 13], [6, -17, 14], [24, 10, 12]]) mk("path", { class: "nf lo", d: open(Array.from({ length: 12 }, (_, i) => { const a = rad(195 + i * 11); return [T[0] + x + r * Math.cos(a), T[1] + y + r * 0.8 * Math.sin(a)]; })) }, g);

  // the bench, along the far right edge: legs, seat slats, a slatted back
  for (const x of [58, 96]) box(x, 8, x + 4, 22, 0, 11, 1, 0.5);
  for (const z of [17, 24]) box(54, 6, 106, 8.5, z, z + 5, 1, 0.5);
  for (const y of [9, 16]) box(54, y, 106, y + 6, 11, 13.4, 1.4, 0.7);

  // the blanket: a thin cloth with a woven border and a few stripes
  box(26, 34, 108, 104, 0, BZ, 3, 4);
  const stripes = [];
  for (let i = 1; i < 6; i++) stripes.push(seg(P(26 + i * 13.7, 34, BZ), P(26 + i * 13.7, 104, BZ)));
  for (let i = 1; i < 5; i++) stripes.push(seg(P(26, 34 + i * 14, BZ), P(108, 34 + i * 14, BZ)));
  mk("path", { class: "nf lo", d: stripes.join("") }, g);

  // the basket: the lid hinges on its far long side; the food stands between lid and front
  const [bx, by] = B0, zt = BZ + BH, bg = mk("g", {}, g);
  const lidBack = mk("g", {}, bg), body = mk("g", {}, bg);
  const lid = solid(lidBack);
  const mouth = rings(bx, by, bx + BL, by + BW, 5, 2);
  mk("path", { class: "sil", d: poly(ringAt(P, mouth[0], zt)) }, body);
  mk("path", { class: "nf lo", d: poly(ringAt(P, mouth[1], zt)) }, body);
  const loaf = mk("path", {}, body), cuts = mk("path", { class: "nf lo" }, body), bottle = mk("path", {}, body), neck = mk("path", {}, body);
  // the wicker front: everything below the near run of the rim, so the food sinks behind it
  const arc = (z) => { const r = mouth[0], k = r.filter((q) => q.nu + q.nv > -1e-6).sort((a, b) => (b.nv - b.nu) - (a.nv - a.nu) || (b.v - b.u) - (a.v - a.u)); return k.map((q) => P(q.u, q.v, z)); };
  const rim = arc(zt), foot = arc(BZ);
  mk("path", { class: "sil", d: poly(rim.concat(foot.slice().reverse())) }, body);
  for (const f of [0.1, 0.84]) mk("path", { class: "nf lo", d: open(arc(BZ + BH * f)) }, body);
  const weave = [];
  // crossed canes: each runs up the side, one way and the other
  for (const [n, q] of [[6, (u, z) => P(bx + 4 + u * (BL - 8), by + BW, z)], [4, (u, z) => P(bx + BL, by + BW - 4 - u * (BW - 8), z)]]) {
    for (let i = 0; i < n; i++) weave.push(seg(q(i / n, BZ + BH * 0.1), q((i + 1) / n, BZ + BH * 0.84)), seg(q((i + 1) / n, BZ + BH * 0.1), q(i / n, BZ + BH * 0.84)));
  }
  mk("path", { class: "nf lo", d: weave.join("") }, body);
  const lidFront = mk("g", {}, bg); // the lid is painted in front of the food while it is nearly shut

  // the flask with its cup lid
  const fl = mk("g", {}, g);
  for (const [r, a, b] of [[5.4, 0, 20], [4, 20, 22.5], [4.8, 22.5, 29]]) put(solid(fl), prism(P, front, disc(97, 53, r), disc(97, 53, r - 1), BZ + a, BZ + b));
  // the melon: wedges standing on their rinds, fanned about a common point
  const wedges = [0, 1, 2, 3].map((k) => ({ k, rind: mk("path", { class: "sil" }, g), face: mk("path", {}, g), pulp: mk("path", { class: "nf lo" }, g), seeds: [0, 1, 2].map(() => mk("circle", { class: "dot off", r: 1.3 }, g)) }));

  let last = NaN;
  function draw(o) {
    if (o === last) return;
    last = o;
    const a = rad(o), f = clamp(o / 105, 0, 1);
    // the lid: the mouth's outline turned about the hinge at the far side, y = by
    const turn = (q, h) => { const d = q.v - by; return P(q.u, by + d * Math.cos(a) - h * Math.sin(a), zt + d * Math.sin(a) + h * Math.cos(a)); };
    const under = mouth[0].map((q) => turn(q, 0)), over = mouth[0].map((q) => turn(q, 2.6)), showUnder = a > rad(60);
    lid.sil.setAttribute("d", poly(hull(under.concat(over))));
    lid.cr.setAttribute("d", poly(mouth[1].map((q) => turn(q, showUnder ? 0 : 2.6))));
    const home = o < 48 ? lidFront : lidBack;
    if (lid.g.parentNode !== home) home.append(lid.g);
    // the food rises as the lid clears it
    const up = lerp(-18, 5, clamp((o - 20) / 85, 0, 1));
    const c0 = P(bx + 15, by + 15, zt - 16 + up), c1 = P(bx + 11, by + 11, zt + 15 + up);
    loaf.setAttribute("d", poly(hull(round(c0, 9).concat(round(c1, 9)))));
    cuts.setAttribute("d", [0, 7, 14].map((h) => seg([c1[0] - 5, c1[1] - 2 + h], [c1[0] + 5, c1[1] - 6 + h])).join(""));
    const tall = (r, z0, z1) => poly(hull(ringAt(P, disc(bx + 30, by + 13, r), zt + z0 + up).concat(ringAt(P, disc(bx + 30, by + 13, r), zt + z1 + up))));
    neck.setAttribute("d", tall(2, 10, 22));
    bottle.setAttribute("d", tall(4.6, -18, 10));
    for (const el of [loaf, cuts, bottle, neck]) el.setAttribute("visibility", o < 24 ? "hidden" : "visible");
    wedges.forEach((w) => {
      const x = 58 + w.k * lerp(6.4, 12, f), y = 88 + (w.k - 1.5) * lerp(0, -2, f), r = 12, n = 16;
      const half = (rr, dx) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI; return P(x + dx, y + rr * Math.cos(t), BZ + r - rr * Math.sin(t)); });
      w.rind.setAttribute("d", poly(hull(half(r, 0).concat(half(r, 5)))));
      w.face.setAttribute("d", poly(half(r, 5)));
      w.pulp.setAttribute("d", open(half(r - 2.4, 5)));
      w.seeds.forEach((s, i) => { const q = P(x + 5, y + (i - 1) * 5, BZ + r - (i === 1 ? 6 : 3.4)); s.setAttribute("cx", q[0]); s.setAttribute("cy", q[1]); });
    });
  }

  const ang = spring(AJAR);
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(clamp(ang.x, 2, 122)); return m; });
  bag.add(B.unregister);

  // the hit: distance on a fixed plane at half the basket's height
  function aim(pt) {
    let d = 1e9;
    if (pt) { const [x, y] = unproj(C, pt[0], pt[1], zt / 2); d = Math.hypot(Math.max(0, Math.abs(x - bx - BL / 2) - BL / 2), Math.max(0, Math.abs(y - by - BW / 2) - BW / 2)); }
    const live = d < 85;
    ang.t = live ? lerp(most, 6, clamp(d / 70, 0, 1) ** 0.8) : AJAR;
    lid.sil.classList.add("hi");
    read.textContent = live ? Math.round(ang.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "picnicpark",
  means: "A picnic under a tree: the nearer the pointer is to the basket, the wider its lid opens and the more the food stands out.",
  rules: [1, 3, 5, 6],
  range: [75, 100, 115],
  tour: [[120, 235], [204, 218], [300, 215], null],
  mount,
});
