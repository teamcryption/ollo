/**
 * Battery storage: six battery containers in two ranks on one yard, a lattice
 * pylon behind and a finned transformer wired up to it. The container under the
 * pointer swings its doors wide and its racks slide out; the others open
 * less the farther they stand, staggered from it. At rest one container is ajar,
 * bright. The slider is the stagger.
 *
 * The pattern: pick one of a field; the hit is each container's resting middle.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const L = 36, D = 15, H = 21, COLS = [-62, -19], ROWS = [-46, -9, 28], FAV = 4, REST = [0, 0, 0.05, 0, 0.3, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.66);
  fit(C, [[-68, 64, -4], [62, -52, -4], [62, 64, -4], [40, -34, 92], [-68, -52, 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (cls, d, to = g) => mk("path", { class: cls, d }, to);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 1, to = g) => {
    const s = solid(to), [a, c] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, c, z0, z1));
    return s;
  };
  const shape = (pts) => { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => 1.6), 3)); };
  const quad = (a, b, c, d, r = 0.8) => fillet([[a, b], [c, b], [c, d], [a, d]], [r, r, r, r], 3);
  const onX = (x, y0, z0, y1, z1, r) => poly(quad(y0, z0, y1, z1, r).map(([y, z]) => P(x, y, z)));
  const onY = (y, x0, z0, x1, z1, r) => poly(quad(x0, z0, x1, z1, r).map(([x, z]) => P(x, y, z)));

  box(-68, -52, 62, 64, -4, 0, 5, 2);

  // the containers, far to near: body, the shelves, then a leaf, the racks, a leaf
  const units = [];
  ROWS.forEach((y, r) => COLS.forEach((x, c) => units.push({ k: units.length, x, y, r, c })));
  const build = (u) => {
    const grp = u.grp = mk("g", {}, g), y1 = u.y + D;
    const body = box(u.x, u.y, u.x + L, y1, 1, H, 1, 1.2, grp);
    u.sil = body.sil;
    line("nf lo", [4, 7.5, 11].map((i) => seg(P(u.x + L, u.y + i, 4), P(u.x + L, u.y + i, H - 4))).join(""), grp);
    line("nf lo", poly(circ(3.6, 20).map((q) => P(u.x + 9 + q.u, u.y + 7.5 + q.v, H))) + poly(circ(3.6, 20).map((q) => P(u.x + 27 + q.u, u.y + 7.5 + q.v, H))), grp);
    line("nf", onY(y1, u.x + 1.6, 2.5, u.x + L - 1.6, H - 2, 0.4), grp);
    line("nf lo", [6.5, 10.5, 14.5].map((z) => seg(P(u.x + 3, y1, z), P(u.x + L - 3, y1, z))).join(""), grp);
    const far = line("", "", grp);
    u.racks = [0, 1].map(() => [line("sil", "", grp), line("nf lo", "", grp)]);
    u.leaves = [far, line("", "", grp)];
    u.mid = P(u.x + L / 2, y1, H * 0.6);
    u.t = tween(REST[u.k]);
    u.last = NaN;
  };
  units.forEach(build);

  function draw(u, t) {
    if (t === u.last) return;
    u.last = t;
    const y1 = u.y + D, w = (L - 3.2) / 2, a = Math.min(1, t * 2) * 1.8, out = 14 * clamp(t * 2 - 1, 0, 1);
    u.racks.forEach(([s, l], i) => {
      const x0 = u.x + 3.4 + i * 15.4, x1 = x0 + 13.8, y = y1 + out;
      s.setAttribute("d", out > 0.05 ? shape([3, 17.5].flatMap((z) => [[x0, y1, z], [x1, y1, z], [x0, y, z], [x1, y, z]])) : "");
      l.setAttribute("d", out > 0.05 ? [6.5, 10.5, 14.5].map((z) => seg(P(x0 + 1, y, z), P(x1 - 1, y, z))).join("") + seg(P((x0 + x1) / 2, y, 4), P((x0 + x1) / 2, y, 16.5)) : "");
    });
    u.leaves.forEach((el, i) => {
      const hx = u.x + 1.6 + i * 2 * w, ex = hx + (i ? -1 : 1) * w * Math.cos(a), ey = y1 + w * Math.sin(a);
      el.setAttribute("d", poly(fillet([P(hx, y1, 2.5), P(ex, ey, 2.5), P(ex, ey, H - 2), P(hx, y1, H - 2)], [0.6, 0.6, 0.6, 0.6], 3)));
    });
  }

  // the pylon: four legs drawn in to a waist, cross-arms, insulators
  const PX = 40, PY = -32, half = (z) => z < 52 ? lerp(9, 3, z / 52) : lerp(3, 1, (z - 52) / 38);
  box(PX - 12, PY - 12, PX + 12, PY + 12, 0, 2, 2, 1);
  const leg = (sx, sy, z) => P(PX + sx * half(z), PY + sy * half(z), z), lv = [2, 16, 29, 41, 52, 62, 72, 82, 90];
  let lace = "";
  for (let i = 0; i < lv.length - 1; i++) for (const [p, q] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]]]) lace += seg(leg(...p, lv[i]), leg(...q, lv[i + 1])) + seg(leg(...q, lv[i]), leg(...p, lv[i + 1]));
  line("nf lo", lace);
  line("nf sil", [[-1, 1], [1, 1], [1, -1]].map(([p, q]) => open(lv.map((z) => leg(p, q, z)))).join(""));
  const arms = [[58, 19], [72, 14]];
  for (const [z, w] of arms) line("", poly([[-w, z + 1], [0, z], [w, z + 1], [0, z + 6]].map(([x, h]) => P(PX + x, PY + 2, h))));
  for (const [z, w] of arms) for (const s of [-1, 1]) line("", shape([[PX + s * w - 1, PY + 2, z - 5], [PX + s * w + 1, PY + 2, z - 5], [PX + s * w - 1, PY + 2, z + 1], [PX + s * w + 1, PY + 2, z + 1]]));

  // the transformer: tank, cooling fins, three bushings, wired to the pylon
  box(27, 14, 57, 50, 0, 3, 2, 1.2);
  box(32, 18, 48, 44, 3, 24, 2, 1.2);
  for (let i = 0; i < 6; i++) box(48, 20 + i * 4, 53, 22.2 + i * 4, 6, 21, 0.6, 0.5);
  const heads = [23, 31, 39].map((y) => {
    for (const [r, z0, z1] of [[2.8, 24, 27], [1.9, 27, 35]]) put(solid(g), prism(P, front, circ(r, 20).map((q) => ({ ...q, u: q.u + 40, v: q.v + y })), circ(r * 0.6, 20).map((q) => ({ ...q, u: q.u + 40, v: q.v + y })), z0, z1));
    return [40, y, 35];
  });
  [[PX + 19, 53], [PX + 14, 67], [PX - 19, 53]].forEach(([x, z], i) => {
    const h = heads[i], pts = [];
    for (let j = 0; j <= 16; j++) { const u = j / 16; pts.push(P(lerp(x, h[0], u), lerp(PY + 2, h[1], u), lerp(z, h[2], u) - 9 * 4 * u * (1 - u) * 0.6)); }
    line("nf lo", open(pts));
  });

  const B = register(stage, (_dt, now) => {
    let more = false;
    for (const u of units) { draw(u, tval(u.t, now)); if (!tdone(u.t, now)) more = true; }
    return more;
  });
  bag.add(B.unregister);

  // the hit: the container whose resting door face is nearest
  function hit([sx, sy]) {
    let best = -1, bd = 52;
    for (const u of units) { const d = Math.hypot(u.mid[0] - sx, (u.mid[1] - sy) * 1.4); if (d < bd) { bd = d; best = u.k; } }
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = units[a >= 0 ? a : act];
    act = a;
    for (const u of units) {
      const n = from ? Math.abs(u.r - from.r) + Math.abs(u.c - from.c) : 0;
      tset(u.t, a < 0 ? REST[u.k] : [1, 0.5, 0.34, 0.2][n], now, n * stag);
      const hi = u.k === (a < 0 ? FAV : a);
      for (const el of [u.sil, ...u.leaves]) el.classList.toggle("hi", hi);
    }
    read.textContent = a < 0 ? "rest" : [3.9, 2.6, 4.1, 3.2, 3.7, 2.9][a].toFixed(1) + " MWh";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "batterystorage",
  means: "Six battery containers by a transformer and pylon: the one under the pointer swings its doors wide, the rest follow less.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[195, 129], [202, 176], [159, 198], null],
  mount,
});
