/**
 * Cave houses: a cliff cut into three terraces, white barrel-vaulted fronts let
 * into the rock on each, a dome on the highest, steps from one level to the
 * next. The pointer picks a front: it draws forward out of the cliff and its
 * two blue doors swing open, its neighbours follow less the farther they are,
 * staggered from it. At rest the fronts stand a little out of the rock at
 * uneven depths, one pair of doors ajar and bright. The slider is the stagger.
 *
 * The pattern: picked by the nearest resting front on screen, which never
 * moves; a falloff by distance.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;
/** The camera and a few builders that draw into k.to, back to front. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), k = { C, P, to: mk("g", {}, svg) };
  const soft = (v, r) => poly(fillet(v, v.map(() => r), 3)), all = (q) => q.map((a) => P(...a));
  k.group = (p) => (k.to = mk("g", {}, p));
  k.pth = (d, cls = "nf lo") => mk("path", { d, class: cls }, k.to);
  k.line = (q, cls) => k.pth(open(all(q)), cls);
  k.face = (q, cls = "", r = 1) => k.pth(soft(all(q), r), cls);
  k.block = (q, cls = "sil", r = 1.2) => k.pth(soft(hull(all(q)), r), cls);
  k.box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => {
    const s = solid(k.to), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  k.onY = (y, x0, z0, x1, z1, cls, r) => k.face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls, r);
  k.onX = (x, y0, z0, y1, z1, cls, r) => k.face([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], cls, r);
  k.disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  k.cyl = (x, y, r, z0, z1, b = 0.8) => { const s = solid(k.to); put(s, prism(P, front, k.disc(x, y, r), r > 2 ? k.disc(x, y, r - b) : null, z0, z1)); return s; };
  // a turned solid: the hull of its rings, [radius, height] from the foot up
  k.lathe = (x, y, prof, cls = "sil") => k.pth(poly(hull(prof.flatMap(([r, z]) => k.disc(x, y, Math.max(r, 0.2), 40).map((q) => P(q.u, q.v, z))))), cls);
  return k;
}
const H = 30, R = 14, DW = 5.4, OUT = 23;
// the fronts: centre x, the rock face it stands in, floor height, rest depth, rest angle
const CAVES = [[76, 6, 60, 9, 12], [46, 36, 30, 6, 0], [86, 36, 30, 10, 20], [22, 68, 0, 10, 52], [62, 68, 0, 6, 0]], FAV = 3;
const arch = (cx, w, z0, zs, n = 14) => [[cx - w, z0], ...Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [cx + w * Math.cos(a), zs + w * Math.sin(a)]; }), [cx + w, z0]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const k = kit(svg, 1.66, [[-4, 104, -4], [116, -14, -4], [116, 104, -4], [30, -12, 112], [0, -14, 96]], 164), { P, box, line, pth } = k;
  const g = k.to;
  box(-4, -16, 116, 104, -4, 0, 6, 1.4);
  // the cliff: broken shoulders of rock, each narrower at its top
  const rock = (x0, y0, x1, y1, z0, z1, i, cut) => {
    const b = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], t = [[x0 + i, y0 + i], [x1 - i * cut, y0 + i], [x1 - i, y1 - i * 0.6], [x0 + i * cut, y1 - i * 0.6]];
    k.block([...b.map((q) => [...q, z0]), ...t.map((q) => [...q, z1])], "sil", 5);
    line([[...t[3], z1 - 0.5], [...t[2], z1 - 0.5], [...t[1], z1 - 0.5]]);
    line([[...t[2], z1 - 0.5], [x1 - i * 0.6, y1 - i * 0.3, z1 - 16]]);
  };
  rock(-2, -16, 40, 6, 0, 95, 7, 0.8);
  rock(14, -14, 76, 7, 0, 110, 7, 1.1);
  rock(58, -13, 106, 7.5, 0, 99, 6, 0.7);
  rock(86, -12, 114, 8, 0, 83, 5, 0.9);

  const steps = (x0, x1, y, z) => { for (let i = 5; i >= 0; i--) box(x0, y - 1, x1, y + 3 + (5 - i) * 3.4, z, z + (i + 1) * 5, 0.6, 0.5); };
  const pot = (x, y, z) => { k.lathe(x, y, [[1.8, z], [3, z + 5]]); k.lathe(x, y, [[2.6, z + 6], [4.2, z + 9], [2.4, z + 13]]); };
  const caves = CAVES.map(([cx, y, z, out, a], i) => ({ i, cx, y, z, out, a, c: P(cx, y + out, z + 12), d: tween(out), t: tween(a), last: "" }));
  const build = (c) => {
    k.group(g);
    c.sil = pth("", "sil"); c.rim = pth(""); c.hole = pth("", "lo"); c.win = pth("");
    c.leaves = [-1, 1].map((s) => ({ s, el: pth("", "sil") }));
    k.to = g;
  };
  // the top terrace, with its dome
  box(0, -4, 112, 36, 0, 2 * H, 4, 1.4);
  k.cyl(30, 19, 14, 2 * H, 2 * H + 12);
  const dome = Array.from({ length: 9 }, (_, i) => [14.6 * Math.cos(i * Math.PI / 16), 2 * H + 12 + 13 * Math.sin(i * Math.PI / 16)]);
  k.lathe(30, 19, dome);
  k.lathe(30, 19, [[2.4, 2 * H + 24.5], [2.4, 2 * H + 29]]);
  for (const x of [25.5, 33]) k.face(arch(x, 1.7, 2 * H + 3, 2 * H + 7, 8).map(([u, z]) => [u, 33, z]), "", 0.2);
  build(caves[0]);
  pot(104, 28, 2 * H);
  // the middle one
  box(-1, 34, 113, 68, 0, H, 4, 1.4);
  steps(5, 20, 36, H);
  build(caves[1]); build(caves[2]);
  pot(106, 60, H);
  // the lowest, on the ground
  steps(90, 106, 68, 0);
  build(caves[3]); build(caves[4]);
  pot(109, 97, 0);

  function draw(c, d, a) {
    const key = d.toFixed(2) + a.toFixed(1);
    if (key === c.last) return;
    c.last = key;
    const y = c.y + d, at = (q, v) => q.map(([u, z]) => P(u, v, z));
    const wall = arch(c.cx, R, c.z, c.z + 11.5), rim = arch(c.cx, R - 1.6, c.z, c.z + 11.5);
    c.sil.setAttribute("d", poly(hull([...at(wall, c.y), ...at(wall, y)])));
    c.rim.setAttribute("d", open(at(rim, y)));
    c.hole.setAttribute("d", poly(at(arch(c.cx, DW, c.z, c.z + 9.5), y)));
    c.win.setAttribute("d", [-1, 1].map((s) => poly(at(arch(c.cx + s * 9, 1.3, c.z + 6, c.z + 10, 6), y))).join("") + poly(circ(1.7, 16).map((q) => P(c.cx + q.u, y, c.z + 19.6 + q.v))));
    // each leaf is half the arch, turned on its jamb
    const co = Math.cos(rad(a)), si = Math.sin(rad(a));
    for (const f of c.leaves) {
      const half = [[0, 0], [1, 0], ...Array.from({ length: 8 }, (_, i) => { const b = (Math.PI / 2) * (1 - i / 7); return [1 - Math.cos(b), 9.5 + DW * Math.sin(b)]; })];
      f.el.setAttribute("d", poly(half.map(([u, z]) => P(c.cx + f.s * DW * (1 - u * co), y + 0.2 + u * DW * si, c.z + z))));
    }
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const c of caves) { draw(c, tval(c.d, now), tval(c.t, now)); if (!tdone(c.d, now) || !tdone(c.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function pick(a) {
    if (a === act) return;
    const now = performance.now(), from = caves[a < 0 ? Math.max(act, 0) : a];
    act = a;
    for (const c of caves) {
      const d = Math.hypot(c.c[0] - from.c[0], c.c[1] - from.c[1]), f = clamp(1 - d / 240, 0.2, 1);
      tset(c.d, a < 0 ? c.out : 6 + (OUT - 6) * f, now, (d / 45) * stag);
      tset(c.t, a < 0 ? c.a : 112 * f, now, (d / 45) * stag);
      for (const e of [c.sil, ...c.leaves.map((l) => l.el)]) e.classList.toggle("hi", c.i === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : "112°";
    B.wake();
  }
  pick(-1);
  bag.add(pointer(stage, {
    move: (p) => pick(caves.reduce((b, c) => (Math.hypot(c.c[0] - p[0], c.c[1] - p[1]) < Math.hypot(caves[b].c[0] - p[0], caves[b].c[1] - p[1]) ? c.i : b), 0)),
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cavehouse",
  means: "Cave houses cut into a cliff: the white front under the pointer draws out of the rock and its blue doors swing open.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[176, 234], [195, 164], [264, 119], null],
  mount,
});
