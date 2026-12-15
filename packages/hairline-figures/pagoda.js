/**
 * Pagoda: five tiers on a stepped terrace, each a small room under a roof
 * whose corners turn up, with a ringed finial on top and one mast running
 * through them all. The pointer picks a tier by its resting height: gaps open
 * above and below it and show the mast, and the other tiers part a little,
 * staggered from it. At rest the top tier floats, bright. The slider is the gap.
 *
 * The pattern: one of many in a stack (explode).
 */
const {
  Cam, circ, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, E = [34, 30.5, 27, 23.5, 20], W = [25, 21.5, 18, 14.5, 11], BH = 16, RISE = 6, TOPRISE = 16, PZ = 8, REST = [0, 0, 1.5, 3, 8];
const UP = 4.5, S = Array.from({ length: 17 }, (_, i) => i / 8 - 1);
const disc = (r) => circ(r, 24);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;
  const C = Cam(45, 0.5, 1.52), TOP = PZ + N * (BH + RISE) + TOPRISE - RISE + 17;
  fit(C, [[-48, 48, 0], [48, -48, 0], [48, 52, 0], [0, 0, TOP + 33]], 200, 163);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const up1 = P(0, 0, 1)[1] - P(0, 0, 0)[1];
  const box = (x0, y0, x1, y1, r, b, z0, z1, par = g) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(par), prism(P, front, a, i, z0, z1)); };
  const path = (d, cls, par) => mk("path", { d, class: cls }, par);

  box(-48, -48, 48, 48, 3, 2, 0, 4);
  box(-40, -40, 40, 40, 2, 2, 4, PZ);
  box(-9, 40, 9, 44, 0.6, 0.6, 4, 6);

  const tiers = W.map((w, k) => {
    const z = PZ + k * (BH + RISE), e = E[k], last = k === N - 1, t = last ? 1 : W[k + 1] + 1.5, rise = last ? TOPRISE : RISE;
    const grp = mk("g", {}, g), mast = path("", "", grp);
    box(-w, -w, w, w, 0.8, 0.8, z, z + BH + 1, grp);
    // a door in the middle and a lattice window to each side, on both faces
    let d = "";
    for (const q of [(a, b) => P(a, w, z + b), (a, b) => P(w, -a, z + b)]) {
      const o = w * 0.24, m = w * 0.42, n = w * 0.82;
      d += open([q(-o, 0), q(-o, 8), q(o, 8), q(o, 0)]) + seg(q(0, 0), q(0, 8));
      for (const s of [-1, 1]) d += poly([q(s * m, 3), q(s * m, 8), q(s * n, 8), q(s * n, 3)]);
    }
    path(d, "nf lo", grp);
    // the roof: eaves that turn up toward the corners, hips that sag
    const z0 = z + BH - 1.5, ze = z0 + rise + 1.5, up = (s) => z0 + UP * Math.abs(s) ** 2.6;
    const near = (dz) => [...S.map((s) => P(s * e, e, up(s) + dz)), ...S.map((s) => P(e, -s * e, up(s) + dz))];
    const loop = (dz) => [...near(dz), ...S.map((s) => P(-s * e, -e, up(s) + dz)), ...S.map((s) => P(-e, s * e, up(s) + dz))];
    const hip = (sx, sy) => S.map((s) => { const u = (s + 1) / 2, r = lerp(e, t, u); return P(sx * r, sy * r, lerp(z0 + UP, ze, u ** 1.6)); });
    const rim = path(poly(loop(-1.8)), "sil", grp), edge = path(poly(loop(0)), "sil", grp);
    path(poly([...near(0), ...hip(1, -1), P(-t, -t, ze), ...hip(-1, 1).reverse()]), last ? "" : "lo", grp);
    let tiles = open(hip(1, 1)) + (last ? "" : open([P(-t, t, ze), P(t, t, ze), P(t, -t, ze)]));
    for (const s of [-0.6, -0.2, 0.2, 0.6]) for (const f of [(a, r, zz) => P(a * r, r, zz), (a, r, zz) => P(r, a * r, zz)])
      tiles += open([0, 1, 2, 3, 4, 5, 6].map((i) => { const u = i / 6 * 0.95; return f(s, lerp(e, t, u), lerp(up(s), ze, u ** 1.4)); }));
    path(tiles, "nf lo", grp);
    const lip = path(open(near(0)), "nf sil", grp);
    if (last) {
      const f = z0 + rise + 1, can = (r0, r1, a, b) => path(poly(hull(ringAt(P, disc(r0), f + a).concat(ringAt(P, disc(r1), f + b)))), "", grp);
      can(3.2, 2, 0, 3); can(0.7, 0.5, 3, 16);
      for (const [r, h] of [[3, 5], [2.6, 7.6], [2.1, 10.2], [1.6, 12.6]]) can(r, r, h, h + 0.8);
    }
    return { k, z, grp, mast, marks: [edge, rim, lip], gap: tween(REST[k]), last: "" };
  });

  const B = register(stage, (_dt, now) => {
    let moving = false, sum = 0;
    for (const it of tiers) {
      const v = tval(it.gap, now), key = v.toFixed(2) + "," + (sum += v).toFixed(2);
      if (!tdone(it.gap, now)) moving = true;
      if (key === it.last) continue;
      it.last = key;
      it.grp.setAttribute("transform", "translate(0 " + (sum * up1).toFixed(2) + ")");
      it.mast.setAttribute("d", v < 0.1 ? "" : poly(hull(ringAt(P, disc(3.4), it.z - v).concat(ringAt(P, disc(3.4), it.z)))));
    }
    return moving;
  });
  bag.add(B.unregister);

  // the pick reads the resting height of each tier, never the drawn one
  let acc = 0;
  const mids = tiers.map((it, k) => { acc += REST[k]; return P(0, 0, it.z + acc + 6)[1] + W[k] * 0.5; });
  function hit([sx, sy]) {
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m - sy) < Math.abs(mids[best] - sy)) best = k; });
    return Math.abs(sx - 200) < 100 && Math.abs(mids[best] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    tiers.forEach((it, k) => {
      const v = a < 0 ? REST[k] : k === 0 ? 0 : k === a || k === a + 1 ? gap : 2.5;
      tset(it.gap, v, now, from < 0 ? 0 : Math.abs(k - from) * 45);
      for (const m of it.marks) m.classList.toggle("hi", k === (a < 0 ? N - 1 : a));
    });
    read.textContent = a < 0 ? "rest" : "tier " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gap = v; }, destroy: bag.dispose };
}

hairline({
  name: "pagoda",
  means: "Five tiers with upturned eaves on one mast: gaps open above and below the tier under the pointer, and the rest part a little.",
  rules: [1, 2, 5, 9],
  range: [7, 12, 14],
  tour: [[200, 205], [200, 160], [200, 110], null],
  mount,
});
