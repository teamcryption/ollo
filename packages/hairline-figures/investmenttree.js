/**
 * Property investment: a young tree in a pot whose fruits are little houses,
 * each hanging by its ridge from the end of a branch. The pointer picks a
 * branch: it grows out and its house swells, and the other branches grow
 * less, staggered from it. At rest the branches stand at uneven lengths, one
 * house bright. The slider is the stagger.
 *
 * The pattern: one of many on a crown; the hit is the nearest resting house
 * on screen, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, proj, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

// each branch: where it leaves the trunk, where its tip is at full growth, and its growth at rest
const BR = [
  { z0: 50, h: -58, z: 84, rest: 0.8 }, { z0: 62, h: -38, z: 123, rest: 0.66 }, { z0: 69, h: 2, z: 146, rest: 0.82 },
  { z0: 58, h: 41, z: 116, rest: 0.86 }, { z0: 46, h: 60, z: 76, rest: 0.72 },
];
const FAV = 3, POT = 30, YIELD = [4, 6, 9, 7, 5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-22, -22, 0], [22, 22, 0], [-53, 53, 60], [53, -53, 60], [0, 0, 152]], 200, 166);
  const P = proj(C), front = facing(C), h2 = Math.SQRT1_2;
  // the crown lies in the upright plane that faces the viewer
  const W = (h, z) => P(h * h2, -h * h2, z);
  const round = (pts, r) => { const q = hull(pts); return poly(fillet(q, q.map(() => r), 3)); };
  const g = mk("g", {}, svg);

  // the pot: a tapered drum with a rolled rim, and the soil inside it
  const ring = (R, z) => ringAt(P, circ(R, 44), z);
  const near = (R, z) => open(ringAt(P, circ(R, 44).filter((q) => q.u + q.v > -0.5).sort((a, b) => a.u - a.v - b.u + b.v), z));
  mk("path", { class: "sil", d: poly(hull(ring(25, 0).concat(ring(27, 2)))) }, g);
  mk("path", { class: "sil", d: poly(hull(ring(16, 2).concat(ring(22, POT - 6)))) }, g);
  mk("path", { class: "nf lo", d: near(18.6, 13) }, g);
  mk("path", { class: "sil", d: poly(hull(ring(24.5, POT - 7).concat(ring(24.5, POT)))) }, g);
  mk("path", { class: "nf lo", d: poly(ring(22, POT)) }, g);
  mk("path", { class: "nf", d: poly(ring(20.5, POT - 1)) }, g);

  const bez = (a, b, c, t) => a * (1 - t) * (1 - t) + 2 * b * t * (1 - t) + c * t * t;
  const parts = BR.map((b, k) => {
    const el = mk("g", {}, g), path = (cls) => mk("path", { class: cls }, el);
    return { ...b, k, el, limb: path("sil"), leaf: path("sil"), vein: path("nf lo"), stem: path("nf"), wall: path("sil"), roof: path("sil"), open: path("nf"), barge: path("sil"), s: tween(b.rest), last: NaN };
  });
  // the trunk, over the branches' roots
  const L = [], Rr = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, z = lerp(POT - 1, 75, t), w = 4.6 - 2.2 * t + 2.6 * Math.pow(1 - t, 6), m = Math.sin(t * Math.PI) * 1.6;
    L.push(W(m - w, z)); Rr.push(W(m + w, z));
  }
  const trunk = mk("g", {}, g);
  mk("path", { class: "fo", d: poly(L.concat(Rr.slice().reverse())) }, trunk);
  mk("path", { class: "nf sil", d: open(L) + open(Rr) + open([L[0], W(0, POT - 3), Rr[0]]) }, trunk);
  mk("path", { class: "nf lo", d: open([2, 4, 6].map((i) => W(0.6, lerp(POT, 78, i / 12)))) }, trunk);

  function leafAt([x, y], dir, size) {
    const p = [], n = 9, tip = [Math.cos(dir), Math.sin(dir)], nrm = [-tip[1], tip[0]];
    for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(Math.PI * Math.pow(t, 0.8)) * size * 0.27; p.push([x + tip[0] * size * t + nrm[0] * w, y + tip[1] * size * t + nrm[1] * w]); }
    for (let i = n - 1; i > 0; i--) { const t = i / n, w = -Math.sin(Math.PI * Math.pow(t, 0.8)) * size * 0.27; p.push([x + tip[0] * size * t + nrm[0] * w, y + tip[1] * size * t + nrm[1] * w]); }
    return [poly(p), seg([x, y], [x + tip[0] * size * 0.7, y + tip[1] * size * 0.7])];
  }

  function draw(b, s) {
    const top = b.k === 2, hx = b.h * s, zx = lerp(b.z0, b.z, s), ch = hx * 0.75, cz = lerp(b.z0, zx, 0.35), a = [], c = [], mid = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, x = bez(0, ch, hx, t), z = bez(b.z0, cz, zx, t), w = lerp(2.6, 0.7, t), nx = top ? 1 : Math.sign(b.h) * -0.55, nz = top ? 0 : 0.83;
      a.push(W(x + nx * w, z + nz * w)); c.push(W(x - nx * w, z - nz * w)); mid.push(W(x, z));
    }
    b.limb.setAttribute("d", poly(a.concat(c.reverse())));
    // leaves in pairs along the limb, larger as it grows
    let d = "", v = "";
    for (const [i, side] of [[6, 1], [9, -1], [12, 1], [14, -1]]) {
      const [p, q] = [mid[i - 1], mid[i]], dir = Math.atan2(q[1] - p[1], q[0] - p[0]) + (i === 14 ? side * 0.25 : side * 0.95), [o, l] = leafAt(mid[i], dir, (i === 14 ? 17 : 15) * (0.45 + 0.6 * s));
      d += o; v += l;
    }
    b.leaf.setAttribute("d", d);
    b.vein.setAttribute("d", v);
    // the fruit: a gabled house hung by its ridge
    const k = 0.35 + 0.72 * s, U = 9 * k, V = 9 * k, wall = 11 * k, rf = 10 * k, o = 2 * k, drop = 5, zr = zx - drop, ze = zr - rf, z = ze - wall;
    const [bx, by] = [hx * h2, -hx * h2], at = (u, w, q) => P(bx + w, by + u, q);
    const pts = [];
    for (const w of [-V, V]) pts.push(at(-U, w, z), at(U, w, z), at(-U, w, ze), at(U, w, ze), at(0, w, zr));
    b.wall.setAttribute("d", round(pts, 1.5));
    const sl = [at(0, -V - o, zr + 1), at(0, V + o, zr + 1), at(U + o, V + o, ze - o + 1), at(U + o, -V - o, ze - o + 1)];
    b.roof.setAttribute("d", poly(fillet(sl, sl.map(() => 1.5), 3)));
    const bg = [at(-U - o, V + o, ze - o + 1), at(0, V + o, zr + 1), at(U + o, V + o, ze - o + 1), at(U + o, V + o, ze - o - 0.8), at(0, V + o, zr - 0.8), at(-U - o, V + o, ze - o - 0.8)];
    b.barge.setAttribute("d", poly(fillet(bg, bg.map(() => 0.6), 2)));
    b.stem.setAttribute("d", seg(W(hx, zx), P(bx, by, zr + 1)));
    const gb = (u0, u1, q0, q1) => poly([at(u0 * k, V, z + q0 * k), at(u1 * k, V, z + q0 * k), at(u1 * k, V, z + q1 * k), at(u0 * k, V, z + q1 * k)]);
    const sd = (w0, w1, q0, q1) => poly([at(U, w0 * k, z + q0 * k), at(U, w1 * k, z + q0 * k), at(U, w1 * k, z + q1 * k), at(U, w0 * k, z + q1 * k)]);
    b.open.setAttribute("d", gb(-2.4, 2.4, 0, 8) + sd(-6, -1.4, 3, 8) + sd(1.4, 6, 3, 8));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of parts) {
      const s = tval(b.s, now);
      if (s !== b.last) { draw(b, s); b.last = s; }
      if (!tdone(b.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const mids = BR.map((b) => W(b.h * b.rest, lerp(b.z0, b.z, b.rest) - 15));
  function hit([x, y]) {
    const d = mids.map((m) => Math.hypot(x - m[0], y - m[1])), i = d.indexOf(Math.min(...d));
    return d[i] < 70 ? i : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    parts.forEach((b, k) => {
      const n = Math.abs(k - a);
      tset(b.s, a < 0 ? b.rest : [1.08, 0.94, 0.76, 0.64, 0.56][n], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      for (const p of [b.wall, b.roof, b.barge]) p.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "+" + YIELD[a] + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "investmenttree",
  means: "A potted tree whose fruits are little houses: the branch under the pointer grows out and its house swells, the others grow less.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[111, 174], [200, 100], [285, 182], null],
  mount,
});
