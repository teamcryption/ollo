/**
 * Model railway: a layout on a table, a loop of track that runs through a
 * hill by a tunnel, a station and two houses inside it. The engine and its
 * three cars run round the loop, the short way, to where the pointer is, on a
 * spring, and vanish into the hill on the way. At rest the train stands on
 * the near straight, its engine bright. The slider is how stiff it runs.
 *
 * The pattern: a continuous position along a closed path; the hit is on the
 * table's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 142, D = 102, CAR = 17, GAP = 2.5, REST = 196, RZ = 1;

// the loop's centreline, from one tunnel mouth round to the other, then through the hill
const line = [];
{
  const arc = (cx, cy, a0, a1) => { for (let i = 0; i <= 16; i++) { const a = ((a0 + ((a1 - a0) * i) / 16) * Math.PI) / 180; line.push([cx + 21 * Math.cos(a), cy + 21 * Math.sin(a)]); } };
  line.push([60, 14]); arc(107, 35, -90, 0); arc(107, 67, 0, 90); arc(35, 67, 90, 180); line.push([14, 56]);
}
const OUT = line.length; line.push([14, 35]); for (let i = 1; i < 12; i++) { const a = Math.PI + (i / 12) * (Math.PI / 2); line.push([35 + 21 * Math.cos(a), 35 + 21 * Math.sin(a)]); } line.push([35, 14]);
const acc = [0]; for (let i = 1; i <= line.length; i++) { const a = line[i - 1], b = line[i % line.length]; acc.push(acc[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
const ALL = acc[line.length], OPEN = acc[OUT - 1];
function along(s) {
  let i = 0; while (i < line.length - 1 && acc[i + 1] < s) i++;
  const a = line[i], b = line[(i + 1) % line.length], t = (s - acc[i]) / (acc[i + 1] - acc[i]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[0, 0, -6], [W, 0, -34], [0, D, -34], [W, D, -34], [26, 24, 40]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, 0.8), e = solid(par); put(e, prism(P, front, o, i, z0, z1)); return e; };
  const L = (list, cls = "nf lo", par = g) => mk("path", { class: cls, d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, par);
  const face = (q, cls = "nf lo", par = g) => mk("path", { class: cls, d: poly(q.map((p) => P(...p))) }, par);

  // the table, its legs behind the top
  for (const [x, y] of [[W - 12, 5], [5, D - 12], [W - 12, D - 12]]) box(x, y, x + 7, y + 7, -36, -6);
  box(0, 0, W, D, -6, 0, 5);
  // sleepers, then the two rails over them
  const ties = [];
  for (let s = 3; s < OPEN; s += 6.5) { const a = along(s), b = along(s + 0.5), n = Math.hypot(b[0] - a[0], b[1] - a[1]), u = -(b[1] - a[1]) / n, v = (b[0] - a[0]) / n; ties.push([[a[0] + 5 * u, a[1] + 5 * v, 0], [a[0] - 5 * u, a[1] - 5 * v, 0]]); }
  L(ties);
  for (const o of [-2.8, 2.8]) mk("path", { class: "nf", d: poly(ringAt(P, rrect(14 - o, 14 - o, 128 + o, 88 + o, 21 + o, 14), 0)) }, g);

  // the hill over the far corner, a tunnel mouth where each end of the track leaves it
  const hillPts = [[4, 4, 0], [60, 4, 0], [60, 25, 0], [26, 56, 0], [4, 56, 0], [60, 5, 15], [60, 23, 15], [24, 56, 15], [5, 56, 15], [5, 5, 18], [12, 10, 27], [48, 9, 24], [50, 22, 22], [24, 47, 22], [10, 48, 26], [18, 16, 35], [38, 15, 33], [16, 36, 33], [28, 26, 37], [24, 20, 38]];
  mk("path", { class: "sil", d: poly(hull(hillPts.map((p) => P(...p)))) }, g);
  L([[[30, 24, 35], [42, 30, 20]], [[22, 30, 34], [30, 40, 20]], [[44, 32, 12], [50, 35, 2]], [[36, 42, 13], [40, 46, 3]]]);
  const arch = (f) => { const q = [f(-6.5, 0)]; for (let i = 0; i <= 14; i++) { const a = Math.PI - (i / 14) * Math.PI; q.push(f(6.5 * Math.cos(a), 8.5 + 5.5 * Math.sin(a))); } q.push(f(6.5, 0)); return q; };
  for (const f of [(u, z) => [60, 14 + u, z], (u, z) => [14 + u, 56, z]]) { face(arch(f), "sil"); face(arch((u, z) => f(u * 0.75, z * 0.84))); }

  const far = mk("g", {}, g);
  // a pitched-roof building, its ridge along x, the gable to the right
  function house(x0, y0, x1, y1, h, rise) {
    box(x0, y0, x1, y1, 0, h);
    const ym = (y0 + y1) / 2, e = 2, q = [[x0 - e, ym, h + rise], [x1 + e, ym, h + rise], [x0 - e, y0 - e, h - 1], [x1 + e, y0 - e, h - 1], [x0 - e, y1 + e, h - 1], [x1 + e, y1 + e, h - 1]];
    mk("path", { class: "sil", d: poly(hull(q.map((p) => P(...p)))) }, g);
    L([[[x1 + e, ym, h + rise], [x1 + e, y1 + e, h - 1]]]);
  }
  const tree = (x, y) => { L([[[x, y, 0], [x, y, 6]]], "nf"); mk("path", { class: "sil", d: poly(hull([...ringAt(P, circ(5, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), 5), P(x, y, 21)])) }, g); };
  house(96, 28, 112, 42, 12, 9);
  face([[112, 33, 0], [112, 37, 0], [112, 37, 7], [112, 33, 7]]); face([[101, 42, 4], [107, 42, 4], [107, 42, 9], [101, 42, 9]]);
  tree(84, 35); tree(73, 41);
  // the station: platform, long building, clock on the gable
  box(48, 60, 112, 78, 0, 3);
  house(56, 59, 102, 69, 16, 8);
  for (const x of [60, 70, 88]) face([[x, 69, 6], [x + 6, 69, 6], [x + 6, 69, 13], [x, 69, 13]]);
  face([[79, 69, 3], [85, 69, 3], [85, 69, 13], [79, 69, 13]]);
  tree(36, 68);
  const near = mk("g", {}, g);

  const cars = [0, 1, 2, 3].map((k) => {
    const grp = mk("g", {}, far), el = solid(grp), cab = solid(grp), fun = solid(grp);
    if (k === 0) for (const e of [el, cab, fun]) e.sil.classList.add("hi");
    return { k, grp, el, cab, fun };
  });
  const pos = spring(REST, { k: 60 * value, c: 16 * Math.sqrt(value) });
  const mod = (s) => ((s % ALL) + ALL) % ALL;
  let last = NaN;
  function draw(at) {
    if (at === last) return;
    last = at;
    const back = [];
    for (const c of cars) {
      let mid = mod(at - c.k * (CAR + GAP)); if (mid > OPEN + (ALL - OPEN) / 2) mid -= ALL;
      const a = Math.max(0, mid - CAR / 2), b = Math.min(OPEN, mid + CAR / 2); // the part out of the hill
      c.grp.setAttribute("display", b - a < 2 ? "none" : "inline");
      if (b - a < 2) continue;
      const p = along(a), q = along(b), n = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / n, uy = (q[1] - p[1]) / n, cx = (p[0] + q[0]) / 2, cy = (p[1] + q[1]) / 2;
      const turn = (r) => r.map((s) => ({ u: cx + s.u * ux - s.v * uy, v: cy + s.u * uy + s.v * ux, nu: s.nu * ux - s.nv * uy, nv: s.nu * uy + s.nv * ux }));
      const part = (e, x0, x1, w, z0, z1, r) => { const [o, i] = rings(x0, -w, x1, w, r, Math.min(0.8, (x1 - x0) / 3)); put(e, prism(P, front, turn(o), turn(i), z0, z1)); };
      const h = n / 2, whole = b - a > CAR - 0.1;
      part(c.el, -h, h, 4.6, RZ, c.k ? 11 : 9, 1.6);
      c.cab.g.setAttribute("display", whole && c.k === 0 ? "inline" : "none"); c.fun.g.setAttribute("display", whole && c.k === 0 ? "inline" : "none");
      if (whole && c.k === 0) { part(c.cab, -h, -h + 7, 4.6, 9, 16, 1.2); part(c.fun, h - 6, h - 2.5, 1.8, 9, 15, 1.7); if (ux + uy > 0) c.grp.append(c.cab.g, c.fun.g); else c.grp.append(c.fun.g, c.cab.g); }
      back.push({ c, d: cx + cy, far: cy < 35 && cx < 118 });
    }
    back.sort((x, y) => x.d - y.d).forEach((o) => (o.far ? far : near).appendChild(o.c.grp));
  }
  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(pos.x); return m; });
  bag.add(B.unregister);

  const marks = Array.from({ length: 120 }, (_, i) => { const s = (i / 120) * OPEN; return { s, p: along(s) }; });
  function aim(pt) {
    const [x, y] = pt ? unproj(C, pt[0], pt[1], 4) : [-99, -99], on = x > -8 && x < W + 8 && y > -8 && y < D + 8;
    let s = REST;
    if (on) { let bd = Infinity; for (const m of marks) { const d = Math.hypot(m.p[0] - x, m.p[1] - y); if (d < bd) { bd = d; s = m.s; } } }
    let go = s - mod(pos.t); if (go > ALL / 2) go -= ALL; if (go < -ALL / 2) go += ALL;
    pos.t += go;
    read.textContent = on ? Math.round(s) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { pos.k = 60 * v; pos.c = 16 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "modelrailway",
  means: "A model railway on its table: the train runs the loop, through the hill, to the point of track nearest the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[276, 183], [111, 150], [237, 116], null],
  mount,
});
