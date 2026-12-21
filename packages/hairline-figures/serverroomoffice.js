/**
 * Print room: a big office copier against the wall with a sorter on its end,
 * shelves of paper reams, and a bench with a guillotine. The pointer runs
 * along the sorter and the copier delivers up to it: sheets slide out of the
 * slots and fan down over the trays, while the blade of the guillotine drops.
 * At rest one sheet is out, bright. The slider is the stagger.
 *
 * The pattern: a count in a stack (riffle), read by the height of its trays at rest.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, mk, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween, unproj,
  disposer, pointer, put, register, solid,
} = HL;

const W = 136, D = 112, WALL = 68, N = 6, REST = 1, SX = 80, Z0 = 12, DZ = 8.6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.7);
  fit(C, [[-4, -4, WALL], [W, -4, -4], [-4, D, -4], [W, D, -4], [-4, D, WALL]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const quad = (pts, r = 1) => poly(fillet(pts.map((c) => P(...c)), pts.map(() => r)));
  const can = (p, x, y, r, z0, z1, b = 0.9) => { const s = solid(p), q = (k) => circ(k, 32).map((c) => ({ ...c, u: c.u + x, v: c.v + y })); put(s, prism(P, front, q(r), q(r - b), z0, z1)); return s; };

  box(g, -4, -4, W, D, -4, 0, 3, 1.4);
  box(g, -4, -4, 0, D, 0, WALL);
  box(g, 0, -4, W - 14, 0, 0, WALL);
  // a high window along the back wall
  line(g, quad([[18, 0, 59], [112, 0, 59], [112, 0, 64], [18, 0, 64]]) + [42, 65, 88].map((x) => seg(P(x, 0, 59), P(x, 0, 64))).join(""));

  // open shelves of reams down the left wall
  const sh = (y0, y1) => {
    box(g, 0, y0, 18, y1, 0, 3);
    for (let j = 0; j < 3; j++) {
      const z = 3 + j * 17;
      [[4, 3], [2, 4], [4, 2]][j].forEach((n, i) => { const y = y0 + 4 + i * 24; for (let k = 0; k < n; k++) box(g, 2, y, 17, y + 20, z + k * 3.6, z + k * 3.6 + 3.4, 0.8, 0.7); });
      box(g, 0, y0, 18, y1, z + 15, z + 17, 0.8, 0.7);
    }
    for (const x of [1.5, 16.5]) box(g, x - 1.5, y1 - 2, x + 1.5, y1, 0, 54, 0.6, 0.5);
  };
  sh(48, 102);

  // the copier: paper drawers, the waist where the copies drop, the scanner and its feeder
  box(g, 26, 8, SX - 2, 46, 0, 34, 2.4, 1.2);
  let d = "";
  for (const z of [3, 13, 23]) d += quad([[29, 46, z], [SX - 5, 46, z], [SX - 5, 46, z + 8.4], [29, 46, z + 8.4]]) + seg(P(45, 46, z + 6), P(60, 46, z + 6));
  line(g, d);
  box(g, 25, 7, SX - 1, 47, 34, 43, 2.4, 1.2);
  box(g, 28, 9, SX - 4, 40, 43, 46, 2, 1);
  box(g, 28, 12, 48, 37, 46, 53, 3, 1.4);
  line(g, quad([[50, 15, 47], [70, 15, 51], [70, 34, 51], [50, 34, 47]], 1.5), "sil");
  line(g, quad([[58, 46, 46], [74, 46, 46], [74, 52, 41], [58, 52, 41]], 1.4), "sil");
  line(g, quad([[60.5, 47.5, 44.8], [68, 47.5, 44.8], [68, 50.6, 42.2], [60.5, 50.6, 42.2]], 0.6));

  // the sorter: a tower on the copier's end, its trays one over another
  box(g, SX - 1, 9, SX + 5, 45, 0, Z0 + N * DZ + 2, 2, 1);
  const trays = Array.from({ length: N }, (_, k) => {
    const z = Z0 + k * DZ, grp = mk("g", {}, g);
    const top = [[SX + 5, 12], [SX + 27, 12], [SX + 27, 42], [SX + 5, 42]], tilt = (x) => z + (x - SX - 5) * 0.12;
    line(grp, poly(hull([...top.map(([x, y]) => P(x, y, tilt(x))), ...top.map(([x, y]) => P(x, y, tilt(x) - 1.6))])), "sil");
    return { k, z, sheet: line(grp, "", "sil"), ink: line(grp, ""), t: tween(0), last: NaN };
  });

  // the bench with its guillotine, a pile of cut paper and the waste bin
  for (const [x, y] of [[34, 78], [86, 78], [34, 102], [86, 102]]) box(g, x - 2, y - 2, x + 2, y + 2, 0, 20, 1, 0.6);
  box(g, 30, 74, 90, 106, 20, 23, 2.4, 1.1);
  box(g, 36, 78, 66, 102, 23, 26, 1.6, 1);
  line(g, [42, 48, 54, 60].map((x) => seg(P(x, 80, 26), P(x, 100, 26))).join("") + [85, 90, 95].map((y) => seg(P(38, y, 26), P(64, y, 26))).join(""));
  const blade = line(g, "", "sil"), grip = line(g, "", "sil");
  for (let k = 0; k < 3; k++) box(g, 72, 84, 86, 100, 23 + k * 2.2, 25 + k * 2.2, 0.8, 0.7);
  can(g, 112, 88, 9, 0, 19, 1.4);
  { const c = P(112, 88, 20); for (const [x, y, r] of [[-6, 0, 6], [5, -2, 6.5], [0, 4, 6]]) line(g, poly(Array.from({ length: 9 }, (_, i) => [c[0] + x + r * (i % 2 ? 0.78 : 1) * Math.cos(i * 0.698), c[1] + y + r * (i % 2 ? 0.78 : 1) * Math.sin(i * 0.698)])), ""); }

  function draw(q, t) {
    if (t === q.last) return;
    q.last = t;
    // the lower the tray, the farther its sheet runs, so the pile fans into steps
    const run = t * (30 + (N - 1 - q.k) * 6), turn = t * (q.k - 2.5) * 0.07, c = Math.cos(turn), s = Math.sin(turn);
    const at = (u, v) => { const x = SX + 5 + run - u, y = 27 + v; const X = SX + 5 + (x - SX - 5) * c - (y - 27) * s, Y = 27 + (x - SX - 5) * s + (y - 27) * c, o = Math.max(0, X - SX - 24); return P(Math.max(SX + 5, X), Y, q.z + 1 + (Math.max(SX + 5, X) - SX - 5) * 0.12 - o * o * 0.022); };
    const len = Math.min(run, 34), n = 8, rim = [];
    if (t < 0.02) { q.sheet.setAttribute("d", ""); q.ink.setAttribute("d", ""); return; }
    for (let i = 0; i <= n; i++) rim.push(at((len * i) / n, -13.5));
    for (let i = n; i >= 0; i--) rim.push(at((len * i) / n, 13.5));
    q.sheet.setAttribute("d", poly(rim));
    let m = "";
    for (const u of [4, 7.5, 11]) if (u < len - 2) m += open([-8.5, -2, u === 4 ? 2 : 8.5].map((v) => at(u, v)));
    q.ink.setAttribute("d", m);
  }
  let cut = NaN;
  function chop(a) {
    if (a === cut) return;
    cut = a;
    const at = (r, w) => P(67, 79 + r * Math.cos(a) - w * Math.sin(a), 26.5 + r * Math.sin(a) + w * Math.cos(a));
    blade.setAttribute("d", poly(fillet([at(0, -1.5), at(26, -3), at(26, 1.6), at(0, 2.2)], [1, 1, 1, 1])));
    grip.setAttribute("d", poly(fillet([at(25, -1.8), at(33, -1.8), at(33, 1.8), at(25, 1.8)], [1.5, 2.4, 2.4, 1.5])));
  }
  const arm = tween(0);
  const B = register(stage, (_dt, now) => {
    let m = !tdone(arm, now);
    for (const q of trays) { draw(q, tval(q.t, now)); if (!tdone(q.t, now)) m = true; }
    chop(0.16 + 0.85 * tval(arm, now));
    return m;
  });
  bag.add(B.unregister);

  let act = -1;
  function deal(n) {
    if (n === act) return;
    act = n;
    const now = performance.now(), c = n || REST;
    // delivered from the lowest tray up
    for (const q of trays) {
      tset(q.t, q.k < c ? 1 : 0, now, Math.abs(q.k - c + 1) * stag);
      q.sheet.classList.toggle("hi", q.k === c - 1);
    }
    tset(arm, 1 - c / N, now, 0);
    read.textContent = n ? n + (n > 1 ? " sheets" : " sheet") : "rest";
    B.wake();
  }
  deal(0);
  const lo = P(SX + 16, 27, Z0)[1], hi = P(SX + 16, 27, Z0 + (N - 1) * DZ)[1];
  bag.add(pointer(stage, { move: (p) => deal(clamp(1 + Math.round(((lo - p[1]) / (lo - hi)) * (N - 1)), 1, N)), leave: () => deal(0) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "serverroomoffice",
  means: "A print room with a copier, paper shelves and a guillotine: sheets slide out and fan over the sorter's trays up to the pointer.",
  rules: [1, 2, 3, 8],
  range: [0, 50, 90],
  tour: [[269, 197], [269, 165], [269, 134], null],
  mount,
});
