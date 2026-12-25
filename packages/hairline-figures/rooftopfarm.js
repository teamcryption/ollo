/**
 * Rooftop farm: a city block on its pavement, two floors of windows, a street
 * door under an awning, and a farm on the roof: a water tank on legs, a glass
 * house and six crop beds. The pointer picks a bed: it rises on its box with
 * its crop, and the beds round it rise less the farther they stand, staggered
 * from it. At rest the beds stand at uneven heights, one bright. The slider is
 * how high a bed rises.
 *
 * The pattern: one of many in a grid (riffle); the hit is on each bed's own
 * rest top, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 96, H = 32, RISE = 22, FAV = 4, STEP = 45;
const REST = [2.5, 5, 6, 3, 9, 4], KG = [12, 18, 9, 24, 15, 21];
const BEDS = [0, 1, 2, 3, 4, 5].map((k) => ({ k, x: k % 2 ? 51 : 7, y: 36 + (k >> 1) * 18 }));
const BW = 38, BD = 13;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value, act = -2;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-6, -6, -3], [102, 102, -3], [102, -6, -3], [-6, 102, -3], [15, 16, H + 33]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, at = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(at); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const path = (d, cls, at = g) => mk("path", { d, class: cls }, at);
  const pane = (pts, r) => poly(fillet(pts.map((q) => P(...q)), [r, r, r, r]));
  const onX = (y0, y1, z0, z1) => pane([[W, y0, z0], [W, y1, z0], [W, y1, z1], [W, y0, z1]], 1.5);
  const onY = (x0, x1, z0, z1) => pane([[x0, W, z0], [x1, W, z0], [x1, W, z1], [x0, W, z1]], 1.5);

  box(-6, -6, 102, 102, 8, 2, -3, 0);
  box(0, 0, W, W, 3, 1.6, 0, H);
  path(poly(ringAt(P, rings(0, 0, W, W, 3, 3.4)[1], H)), "nf lo");
  // the windows: shopfronts below, sashes above, and a door under an awning
  for (let i = 0; i < 6; i++) {
    const a = 6 + i * 14.6;
    path(onX(a, a + 10, 19, 27), "nf");
    path(onY(a, a + 10, 19, 27), "nf");
  }
  for (const a of [6, 35.2, 64.4]) path(onX(a, a + 24.6, 4, 14), "nf");
  for (const a of [6, 64.4]) path(onY(a, a + 24.6, 4, 14), "nf");
  path(onY(42, 54, 0, 12.5), "nf");
  path(poly(hull([[37, W, 16], [59, W, 16], [37, W + 7, 12], [59, W + 7, 12], [37, W + 7, 10.5], [59, W + 7, 10.5]].map((q) => P(...q)))), "sil");
  path([42.5, 48, 53.5].map((x) => seg(P(x, W, 16), P(x, W + 7, 12))).join(""), "nf lo");

  // the water tank on its legs
  const TX = 15, TY = 16, tz = H + 10;
  path([[-6, -6], [6, -6], [-6, 6], [6, 6]].map(([a, b]) => seg(P(TX + a, TY + b, H), P(TX + a * 0.9, TY + b * 0.9, tz))).join(""), "nf sil");
  put(solid(g), prism(P, front, disc(TX, TY, 10, 40), null, tz, tz + 14));
  for (const z of [4, 9.5]) path(open(ringAt(P, run(disc(TX, TY, 10, 40), front), tz + z)), "nf lo");
  path(poly(hull(ringAt(P, disc(TX, TY, 11.2, 40), tz + 14).concat([P(TX, TY, tz + 22)]))), "sil");

  // the glass house: ridge along x, glazing bars on the near wall and slope
  const gx0 = 36, gx1 = 89, gy0 = 7, gy1 = 28, gm = 17.5, ez = H + 10, rz = H + 20;
  const shell = [];
  for (const x of [gx0, gx1]) shell.push([x, gy0, H], [x, gy1, H], [x, gy0, ez], [x, gy1, ez], [x, gm, rz]);
  path(poly(hull(shell.map((q) => P(...q)))), "sil");
  let bars = seg(P(gx0, gy1, ez), P(gx1, gy1, ez)) + seg(P(gx1, gy1, ez), P(gx1, gm, rz)) + seg(P(gx1, gy1, ez), P(gx1, gy0, ez)) + seg(P(gx1, gm, H), P(gx1, gm, rz));
  for (let i = 1; i < 6; i++) { const x = gx0 + ((gx1 - gx0) * i) / 6; bars += seg(P(x, gy1, H), P(x, gy1, ez)) + seg(P(x, gy1, ez), P(x, gm, rz)); }
  path(bars, "nf lo");

  // the beds, far to near: a box and four plants of one crop
  const beds = BEDS.slice().sort((a, b) => a.x + a.y - b.x - b.y).map((b) => {
    const grp = mk("g", {}, g), s = solid(grp), kind = (b.k * 2 + (b.k >> 1)) % 3;
    const plants = Array.from({ length: 4 }, (_, i) => ({ x: b.x + 5.5 + i * 9, y: b.y + BD / 2, el: mk("path", { class: "sil" }, grp), rib: mk("path", { class: "nf lo" }, grp) }));
    return { ...b, s, kind, plants, tw: tween(REST[b.k]), last: NaN };
  });
  const SHAPES = [
    [[3.6, 0], [4.6, 2], [3.8, 4.4], [1.6, 5.6]],
    [[2.6, 0], [3.8, 3], [2.8, 8], [0.4, 12.5]],
    [[3, 0], [4.2, 1.4], [4.2, 3.6], [2.8, 5]],
  ];

  function draw(b, h) {
    if (h === b.last) return;
    b.last = h;
    const [o, i] = rings(b.x, b.y, b.x + BW, b.y + BD, 3, 1.5), z = H + h;
    put(b.s, prism(P, front, o, i, H, z));
    for (const p of b.plants) {
      const pts = [];
      for (const [r, dz] of SHAPES[b.kind]) pts.push(...ringAt(P, disc(p.x, p.y, r, 16), z + dz));
      p.el.setAttribute("d", poly(hull(pts)));
      const [tr, tz2] = SHAPES[b.kind][3], top = P(p.x, p.y, z + tz2), foot = P(p.x + 2, p.y + 2, z + 1.6);
      p.rib.setAttribute("d", b.kind === 1 ? seg(P(p.x - 2, p.y + 2, z + 3), P(p.x, p.y, z + 6)) + seg(P(p.x + 2, p.y - 2, z + 3), P(p.x, p.y, z + 6)) : seg(top, foot) + (tr > 2 ? "" : seg(P(p.x + 2.6, p.y - 1, z + 3), top)));
    }
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const b of beds) { draw(b, tval(b.tw, now)); if (!tdone(b.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  function hit(p) {
    let best = -1, bd = 12;
    for (const b of beds) {
      const [x, y] = unproj(C, p[0], p[1], H + REST[b.k]);
      const d = Math.hypot(x - clamp(x, b.x, b.x + BW), y - clamp(y, b.y, b.y + BD)) + Math.hypot(x - b.x - BW / 2, y - b.y - BD / 2) * 0.01;
      if (d < bd) { bd = d; best = b.k; }
    }
    return best;
  }
  function setActive(a) {
    const now = performance.now(), from = BEDS[a >= 0 ? a : act >= 0 ? act : FAV];
    act = a;
    for (const b of beds) {
      const d = Math.hypot((b.x - from.x) / 44, (b.y - from.y) / 18);
      tset(b.tw, a < 0 ? REST[b.k] : 2 + RISE * amp * [1, 0.45, 0.15][Math.min(2, Math.round(d))], now, d * STEP);
      const on = b.k === (a < 0 ? FAV : a);
      b.s.sil.classList.toggle("hi", on);
      for (const p of b.plants) p.el.classList.toggle("hi", on);
    }
    read.textContent = a < 0 ? "rest" : KG[a] + " kg";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => { const a = hit(p); if (a !== act) setActive(a); }, leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; setActive(act); }, destroy: bag.dispose };
}

hairline({
  name: "rooftopfarm",
  means: "A farm on a city roof: the crop bed under the pointer rises, and the beds round it rise less the farther they stand.",
  rules: [1, 2, 3, 5],
  range: [0.5, 1, 1.2],
  tour: [[129, 145], [200, 183], [252, 150], null],
  mount,
});
