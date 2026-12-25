/**
 * Microbiology lab: one long bench with three oversized petri dishes along
 * its front, and behind them an incubator with stacks of dishes on its
 * shelves and a microscope. The pointer picks a dish by where it stands: its
 * lid lifts off to show the colonies, and the lids beside it lift part of the
 * way, staggered from it. At rest the middle lid is ajar, bright. The slider
 * is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is each dish's
 * rest centre, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 124, D = 86, R = 18, Y = 63, XS = [21, 62, 103], LIFT = 29, AJAR = 13, FAV = 1, SIDE = 5;
// each culture: [bearing, distance, size], and how many colonies it counts
const CULTURE = [
  { n: 24, c: [[20, 10, 2.2], [75, 5, 1.2], [130, 11, 1.7], [190, 7, 2.4], [250, 12, 1.2], [300, 8, 1.6], [345, 3, 1]] },
  { n: 58, c: [[0, 12, 1.4], [35, 8, 2], [70, 12.4, 1.1], [105, 7, 1.5], [140, 12, 2.2], [180, 4, 1.2], [205, 11, 1.4], [245, 8, 2.3], [285, 12, 1.5], [325, 6, 1.3]] },
  { n: 9, c: [[50, 8, 3], [165, 9, 2.4], [280, 7, 3.4]] },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, 0], [W, D, -20], [W, 0, 0], [0, D, 0], [6, 6, 58], [92, 10, 66]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const qy = (x0, z0, x1, z1, y, r = 1) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const qx = (y0, z0, y1, z1, x, r = 1) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));

  // the bench: a top over a run of drawers
  box(g, 4, 4, W - 4, D - 4, -20, -4, 2, 0.9);
  for (let k = 0; k < 4; k++) ln(g, qy(8 + k * 27.5, -17, 33 + k * 27.5, -6.5, D - 4) + seg(P(17 + k * 27.5, D - 4, -10), P(24 + k * 27.5, D - 4, -10)));
  for (let k = 0; k < 3; k++) ln(g, qx(8 + k * 24.5, -17, 29.5 + k * 24.5, -6.5, W - 4) + seg(P(W - 4, 16 + k * 24.5, -10), P(W - 4, 22 + k * 24.5, -10)));
  box(g, 0, 0, W, D, -4, 0, 4, 1.4);

  // the incubator: its glass door, shelves of stacked dishes, a dial panel
  box(g, 6, 6, 52, 34, 0, 52, 4, 1.4);
  ln(g, qy(9, 3, 49, 41, 34, 3), "sil");
  ln(g, qy(12, 6, 46, 38, 34, 2));
  for (const z of [8, 23]) {
    ln(g, seg(P(13, 34, z), P(45, 34, z)), "nf");
    for (const [x, n] of z === 8 ? [[20, 3], [32, 2], [41, 1]] : [[18, 1], [28, 3], [40, 2]]) for (let k = 0; k < n; k++) ln(g, qy(x - 4.6, z + 0.4 + k * 3.4, x + 4.6, z + 3.4 + k * 3.4, 34, 0.8), "nf");
  }
  ln(g, qy(12, 44, 26, 48.5, 34, 1) + qy(40, 44, 46, 48.5, 34, 1));
  ln(g, seg(P(47.6, 34.6, 16), P(47.6, 34.6, 28)), "nf sil");

  // the microscope: foot, stage, arm, head with its eyepiece, turret and lens
  const tube = (a, b, r) => { const ring = (c, d, q) => Array.from({ length: 24 }, (_, i) => { const t = rad(i * 15), u = [1, 0, 0], v = [0, d[2], -d[1]]; return P(c[0] + q * Math.cos(t) * u[0], c[1] + q * Math.sin(t) * v[1], c[2] + q * Math.sin(t) * v[2]); }), d = b.map((x, i) => x - a[i]), l = Math.hypot(...d), n = d.map((x) => x / l); ln(g, poly(hull([...ring(a, n, r), ...ring(b, n, r)])), "sil"); ln(g, poly(ring(b, n, r * 0.7))); };
  const MX = 88;
  box(g, MX - 12, 8, MX + 12, 40, 0, 5, 5, 1.2);
  box(g, MX - 5, 9, MX + 5, 17, 5, 42, 2.5, 1);
  cyl(g, MX, 30, 4.5, 5, 9, 1);
  box(g, MX - 12, 16, MX + 12, 39, 19, 22, 2, 1);
  ln(g, poly(rrect(MX - 7, 25, MX + 7, 32, 0.8, 3).map((q) => P(q.u, q.v, 22))), "");
  cyl(g, MX, 28.5, 1.7, 26, 32, 0); cyl(g, MX, 28.5, 4, 31, 35, 0.8);
  box(g, MX - 6, 9, MX + 6, 35, 35, 44, 3, 1.1);
  tube([MX, 25, 43], [MX, 35, 58], 3.6);
  for (const r of [4, 2.2]) ln(g, poly(Array.from({ length: 24 }, (_, i) => { const a = rad(i * 15); return P(MX + 5.4, 13 + r * Math.cos(a), 13 + r * Math.sin(a)); })), r === 4 ? "sil" : "nf lo");

  // the dishes: a shallow base holding its agar, and a lid wider than it
  const dishes = XS.map((x, k) => {
    const grp = mk("g", {}, g);
    cyl(grp, x, Y, R - 1.4, 0, SIDE, 1.2);
    ln(grp, poly(disc(x, Y, R - 3.4, 56).map((q) => P(q.u, q.v, SIDE - 0.6))));
    for (const [a, d, s] of CULTURE[k].c) place(flatDot(grp, C, s, s > 1.8 ? "dot m" : "dot off"), P(x + d * Math.cos(rad(a)), Y + d * Math.sin(rad(a)), SIDE));
    const lid = mk("g", {}, grp);
    return { k, x, lid: solid(lid), shine: ln(lid, ""), z: tween(k === FAV ? AJAR : 0), last: NaN };
  });
  function draw(d, up) {
    if (up === d.last) return;
    d.last = up;
    const z = 2 + up;
    put(d.lid, prism(P, front, disc(d.x, Y, R, 56), disc(d.x, Y, R - 1.4, 56), z, z + SIDE));
    d.shine.setAttribute("d", open(disc(d.x, Y, R - 5, 56).filter((q) => { const a = Math.atan2(q.v - Y, q.u - d.x); return a > -2.9 && a < -1.75; }).map((q) => P(q.u, q.v, z + SIDE))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of dishes) { draw(d, tval(d.z, now)); if (!tdone(d.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = XS.map((x) => P(x, Y, SIDE));
  function hit([sx, sy]) {
    let best = -1, bd = 46;
    mids.forEach((m, k) => { const q = Math.hypot(m[0] - sx, (m[1] - sy) * 1.1); if (q < bd) { bd = q; best = k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const d of dishes) {
      const q = Math.abs(d.k - a);
      tset(d.z, a < 0 ? (d.k === FAV ? AJAR : 0) : [LIFT, 15, 7][q], now, from < 0 ? 0 : Math.abs(d.k - from) * stag);
      d.lid.sil.classList.toggle("hi", d.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : CULTURE[a].n + " colonies";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "microbiologylab",
  means: "A lab bench with an incubator, a microscope and three petri dishes: the lid under the pointer lifts to show its colonies.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[116, 169], [172, 197], [229, 226], null],
  mount,
});
