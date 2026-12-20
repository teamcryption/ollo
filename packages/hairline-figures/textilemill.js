/**
 * Textile mill: a hall under a saw-tooth roof, cut open on three power looms.
 * On each, the warp runs from a beam at the back through two heddle frames
 * and winds as cloth on a roll in front. The loom under the pointer lifts its
 * heddles and its roll grows thick; the looms beside it follow a little,
 * staggered. At rest the rolls stand uneven, the middle one bright. The
 * slider is how far the heddles lift.
 *
 * The pattern: one of many in a single row (riffle), picked by resting screen x.
 */
const {
  Cam, circ, facing, fillet, fit, hull, poly, prism, proj, rings, seg,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const W = 150, D = 104, T = 4, H = 54, PK = 80, LX = [7, 55, 103], LW = 40, WZ = 25, REST = [0.05, 0.3, 0.12], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, PK], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const ringX = (x, y, z, r) => circ(r, 28).map((q) => P(x, y + q.u, z + q.v));
  const bar = (p, x0, x1, y, z, r, cls = "sil") => line(p, poly(hull([...ringX(x0, y, z, r), ...ringX(x1, y, z, r)])), cls);
  const round = (pts, r) => poly(fillet(pts, Array(pts.length).fill(r), 3));

  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  // the back wall's saw teeth, outer face then inner, and the slopes between
  const teeth = [0, 50, 100].flatMap((x) => [[x, PK], [x + 50, H]]);
  for (const y of [-T, 0]) line(g, round([P(0, y, 0), ...teeth.map(([x, z]) => P(x, y, z)), P(W, y, 0)], 1.5), "sil");
  for (const x of [5, 55, 105]) {
    line(g, round([P(x, 0, 47), P(x + 36, 0, 47), P(x + 36, 0, 54), P(x, 0, 72)], 2), "");
    line(g, seg(P(x + 12, 0, 47), P(x + 12, 0, 66)) + seg(P(x + 24, 0, 47), P(x + 24, 0, 60)));
  }
  // the left wall, its thickness at the cut end, and three windows
  line(g, round([P(-T, D, 0), P(0, D, 0), P(0, D, H), P(0, 0, H), P(-T, -T, H), P(-T, D, H)], 0.6), "sil");
  line(g, round([P(0, 0, 0), P(0, D, 0), P(0, D, H), P(0, 0, H)], 1), "");
  for (const y of [24, 56, 88]) {
    line(g, round([P(0, y - 10, 18), P(0, y + 10, 18), P(0, y + 10, 44), P(0, y - 10, 44)], 2), "");
    line(g, seg(P(0, y, 18), P(0, y, 44)) + seg(P(0, y - 10, 31), P(0, y + 10, 31)));
  }
  // the drive shaft along the back wall, with a pulley over every loom
  bar(g, 4, 146, 8, 40, 1.4, "");
  for (const x of LX) { bar(g, x + 17, x + 21, 8, 40, 6); line(g, poly(ringX(x + 21, 8, 40, 4.4))); }

  const looms = LX.map((x, k) => {
    const grp = mk("g", {}, g), x1 = x + LW;
    box(grp, x, 26, x + 4, 92, 0, 18);
    bar(grp, x + 4, x1 - 4, 33, 17, 7);
    // the warp, a sheet from the beam to the reed
    line(grp, poly([P(x + 5, 33, 24), P(x1 - 5, 33, 24), P(x1 - 5, 64, WZ), P(x + 5, 64, WZ)]), "");
    line(grp, [1, 2, 3, 4, 5].map((i) => seg(P(x + 5 + i * 5, 33, 24), P(x + 5 + i * 5, 64, WZ))).join(""));
    box(grp, x, 46, x + 4, 60, 18, 43);
    box(grp, x, 46, x1, 49, 39, 43, 1, 0.6);
    const hed = [52, 57].map((y) => ({ y, f: line(grp, "", "sil"), s: line(grp, "") }));
    box(grp, x1 - 4, 46, x1, 60, 18, 43);
    box(grp, x + 4, 61, x1 - 4, 65, 21, 29, 1.2, 0.7);
    const cloth = line(grp, "", ""), roll = line(grp, "", "sil"), cap = line(grp, "", "nf"), lay = line(grp, "");
    box(grp, x1 - 4, 26, x1, 92, 0, 18);
    line(grp, round([P(x1, 32, 4), P(x1, 86, 4), P(x1, 86, 13), P(x1, 32, 13)], 2));
    return { x, x1, sx: P(x + LW / 2, 70, 20)[0], hed, cloth, roll, cap, lay, v: tween(REST[k]), last: NaN };
  });
  function draw(l, v) {
    if (v === l.last) return;
    l.last = v;
    const a = l.x + 5, b = l.x1 - 5;
    l.hed.forEach((q, i) => {
      const z = 18 + (i ? v * 0.55 : v) * most, t = z + 21;
      q.f.setAttribute("d", round([P(a, q.y, z), P(b, q.y, z), P(b, q.y, t), P(a, q.y, t)], 1.2));
      q.s.setAttribute("d", [1, 2, 3, 4, 5, 6, 7].map((j) => seg(P(a + j * 3.75, q.y, z + 2), P(a + j * 3.75, q.y, t - 2))).join(""));
    });
    const r = 5 + v * 10, cy = 82, cz = 20;
    l.cloth.setAttribute("d", poly([P(a, 65, WZ), P(b, 65, WZ), P(b, cy, cz + r), P(a, cy, cz + r)]));
    l.roll.setAttribute("d", poly(hull([...ringX(a, cy, cz, r), ...ringX(b, cy, cz, r)])));
    l.cap.setAttribute("d", poly(ringX(b, cy, cz, r)));
    l.lay.setAttribute("d", poly(ringX(b, cy, cz, r * 0.68)) + poly(ringX(b, cy, cz, 2.2)));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const l of looms) { draw(l, tval(l.v, now)); if (!tdone(l.v, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);
  let act = -1;
  function choose(a) {
    const now = performance.now(), from = a < 0 ? act : a;
    act = a;
    looms.forEach((l, i) => {
      const d = Math.abs(i - a), hi = i === (a < 0 ? FAV : a);
      tset(l.v, a < 0 ? REST[i] : d === 0 ? 1 : d === 1 ? 0.72 : 0.5, now, from < 0 ? 0 : Math.abs(i - from) * 60);
      l.roll.classList.toggle("hi", hi); l.cap.classList.toggle("hi", hi);
    });
    read.textContent = a < 0 ? "rest" : Math.round(most * 2) + " m";
    B.wake();
  }
  choose(-1);
  bag.add(pointer(stage, { move: (p) => choose(looms.reduce((b, l, i) => (Math.abs(p[0] - l.sx) < Math.abs(p[0] - looms[b].sx) ? i : b), 0)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; for (const l of looms) l.last = NaN; choose(act); }, destroy: bag.dispose };
}

hairline({
  name: "textilemill",
  means: "A textile mill under a saw-tooth roof: the loom under the pointer lifts its heddles and its roll of cloth grows.",
  rules: [1, 2, 4, 5],
  range: [12, 26, 32],
  tour: [[120, 170], [190, 205], [265, 240], null],
  mount,
});
