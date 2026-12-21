/**
 * Banquet hall: two walls of a hall with tall arched windows, four round
 * tables on pedestals with chairs round them, and over each table a tiered
 * chandelier hung from a ceiling beam. The pointer picks a table on the
 * floor: its chandelier lowers toward it, and the others lower less, staggered
 * by distance. At rest one chandelier hangs low, bright. The slider is the
 * stagger.
 *
 * The pattern: one of a grid, picked on the ground plane (terrain).
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, unproj,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const W3 = (pts) => pts.map((q) => P(...q));
  const soft = (pts, r) => fillet(pts, pts.map(() => r), 3);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rod = (p, pts, cls = "nf") => line(p, open(W3(pts)), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (p, x, y, r, z0, z1, b = 0.7) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const s = solid(g), b = 0.9, i = T - b;
  put(s, {
    sil: poly(soft(W3([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]]), 2.4)),
    crease: open(fillet(W3([[W - b, b - T, H], [W - b, i - T, H], [i - T, i - T, H], [i - T, D - b, H], [b - T, D - b, H]]), [0, 2, 2, 2, 0], 3)),
  });
  return { C, P, front, g, W3, line, rod, box, disc, cyl };
}

const W = 136, D = 120, H = 80, TZ = 22, TR = 15, FAV = 1;
const TABLES = [[40, 36], [100, 36], [40, 90], [100, 90]], REST = [62, 46, 65, 57];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const { C, P, g, line, rod, box, disc, cyl } = kit(svg, 1.5, W, D, H);

  // arched windows on both walls
  const arch = (fn, a0, a1) => {
    const m = (a0 + a1) / 2, r = (a1 - a0) / 2, pts = [fn(a0, 16), fn(a1, 16)];
    for (let i = 0; i <= 10; i++) { const t = (i / 10) * Math.PI; pts.push(fn(m + r * Math.cos(t), 56 + r * Math.sin(t))); }
    line(g, poly(pts), ""); line(g, open([fn(m, 16), fn(m, 56 + r)]));
  };
  for (const a of [24, 60, 96]) arch((u, z) => P(u, 0, z), a, a + 18);
  for (const a of [30, 74]) arch((u, z) => P(0, u, z), a, a + 18);
  // two ceiling beams along y, from the back wall
  for (const x of [40, 100]) box(g, x - 2, -4, x + 2, 94, H - 4, H, 1, 0.5);

  // tables, chairs and chandeliers, painted far to near
  const items = [], T = [];
  TABLES.forEach(([x, y], k) => {
    const chairs = [0, 1, 2, 3, 4, 5].map((j) => { const a = (j / 6) * Math.PI * 2 + 0.3; return [x + Math.cos(a) * (TR + 5), y + Math.sin(a) * (TR + 5)]; });
    for (const c of chairs) items.push({ s: c[0] + c[1], f: (p) => { cyl(p, c[0], c[1], 3.6, 0, 11); } });
    items.push({ s: x + y, f: (p) => { cyl(p, x, y, 3, 0, TZ - 2, 0); cyl(p, x, y, TR, TZ - 2, TZ, 2); cyl(p, x - 3, y - 2, 2, TZ, TZ + 7, 0.6); } });
    items.push({ s: x + y + 0.5, f: (p) => { const grp = mk("g", {}, p); T.push({ k, x, y, grp, z: tween(REST[k]), last: NaN }); } });
  });
  items.sort((a, b) => a.s - b.s).forEach((it) => it.f(g));
  T.sort((a, b) => a.k - b.k);

  function draw(t, z) {
    if (z === t.last) return;
    t.last = z;
    t.grp.replaceChildren();
    rod(t.grp, [[t.x, t.y, H - 4], [t.x, t.y, z + 9]]);
    const s = solid(t.grp), pts = [];
    for (const [r, dz] of [[4, 9], [12, 4], [12, 2.5], [7, -1], [2, -4]]) pts.push(...ringAt(P, disc(t.x, t.y, r), z + dz));
    s.sil.setAttribute("d", poly(hull(pts)));
    s.cr.setAttribute("d", poly(ringAt(P, disc(t.x, t.y, 11), z + 4)));
    for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2; rod(t.grp, [[t.x + Math.cos(a) * 9, t.y + Math.sin(a) * 9, z + 3.5], [t.x + Math.cos(a) * 9, t.y + Math.sin(a) * 9, z + 7]]); }
    t.sil = s.sil;
    t.sil.classList.toggle("hi", t.k === lit);
  }

  let lit = FAV;
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of T) { draw(t, tval(t.z, now)); if (!tdone(t.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [wx, wy] = unproj(C, sx, sy, TZ);
    let best = -1, bd = 28;
    TABLES.forEach(([x, y], k) => { const d = Math.hypot(wx - x, wy - y); if (d < bd) { bd = d; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a; lit = a < 0 ? FAV : a;
    T.forEach((t) => {
      const gd = (i, j) => Math.hypot((TABLES[i][0] - TABLES[j][0]) / 60, (TABLES[i][1] - TABLES[j][1]) / 54);
      const z = a < 0 ? REST[t.k] : [34, 56, 62, 65][Math.round(gd(t.k, a) * 1.4)] || 65;
      tset(t.z, z, now, from < 0 ? 0 : gd(t.k, from) * stag);
      t.last = NaN;
    });
    read.textContent = a < 0 ? "rest" : (65 - 34) * 5 + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "banquethall",
  means: "A banquet hall of round tables: the chandelier over the table under the pointer lowers toward it; the others lower less.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[195, 161], [259, 193], [202, 222], null],
  mount,
});
