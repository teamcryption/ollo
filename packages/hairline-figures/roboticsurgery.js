/**
 * Clinic building: a two-storey clinic with a glass entrance under a canopy
 * and a cross standing on its roof edge, and beside it the ambulance bay, a
 * lower block with a wide roller door and a drive. The pointer's place along
 * the drive rolls the door up and then brings the ambulance out to it. At
 * rest the ambulance stands with its nose in the open bay and the cross is
 * bright. The slider is how far out it drives.
 *
 * The pattern: one continuous part; a spring follows the pointer along the
 * drive on the ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 112, D = 104, F = 46, AX = 72, AW = 22, ZD = 30, REST = 0.55;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 0, 62], [W, 0, 0], [0, D, 0], [W, D, -4], [4, 4, 56], [24, 42, 71]], 200, 168);
  const P = proj(C), front = facing(C);
  // a rounded box, a line on it, and panels on the two kinds of upright face
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const qy = (x0, z0, x1, z1, y, r = 1) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const qx = (y0, z0, y1, z1, x, r = 1) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const g = mk("g", {}, svg);
  box(g, 0, 0, W, D, -4, 0, 4, 1.4);
  // the drive's kerbs, the path to the entrance
  ln(g, open([P(66, F, 0), P(66, D - 3, 0)]) + open([P(103, F, 0), P(103, D - 3, 0)]) + open([P(20, F + 8, 0), P(20, D - 3, 0)]) + open([P(44, F + 8, 0), P(44, D - 3, 0)]));

  // the clinic: two storeys, a parapet, an upper row of windows, plant on the roof
  box(g, 6, 6, 62, F, 0, 52, 2, 1.6);
  ln(g, poly(ringAtTop(9, 9, 59, F - 3, 52)));
  function ringAtTop(x0, y0, x1, y1, z) { return rrect(x0, y0, x1, y1, 1.5, 3).map((q) => P(q.u, q.v, z)); }
  box(g, 38, 11, 56, 23, 52, 58, 1.5, 1);
  ln(g, [0, 1, 2].map((k) => seg(P(42 + k * 5, 23, 54), P(42 + k * 5, 23, 56.4))).join(""));
  ln(g, seg(P(6.5, F, 27), P(61.5, F, 27)) + seg(P(62, F - 0.5, 48.6), P(62, 6.5, 48.6)) + seg(P(6.5, F, 48.6), P(61.5, F, 48.6)));
  for (let k = 0; k < 4; k++) ln(g, qy(10 + k * 12.6, 31, 19.6 + k * 12.6, 44, F), "nf");
  ln(g, [0, 1, 2, 3].map((k) => seg(P(14.8 + k * 12.6, F, 31), P(14.8 + k * 12.6, F, 44))).join("") + [0, 1].map((k) => qx(12 + k * 16, 40, 22 + k * 16, 46, 62)).join(""));
  // the entrance: sliding glass doors, a step, the canopy on two posts
  ln(g, qy(21, 0.5, 43, 20, F), "sil");
  ln(g, seg(P(32, F, 0.5), P(32, F, 20)) + qy(23, 2.5, 30.4, 18, F) + qy(33.6, 2.5, 41, 18, F) + qy(9, 7, 17, 18, F) + qy(47, 7, 57, 18, F));
  box(g, 18, F, 46, F + 12, 0, 1.6, 1.5, 0.8);
  box(g, 19, F + 9, 20.6, F + 10.6, 1.6, 21, 0.7, 0.3);
  box(g, 43.4, F + 9, 45, F + 10.6, 1.6, 21, 0.7, 0.3);
  box(g, 16, F, 48, F + 13, 21, 24, 2, 1);

  // a clipped hedge along the plot's edge
  box(g, 5, 56, 14, 98, 0, 9, 4, 1.6);

  // the cross on the roof edge: a solid mark, rest's bright spot
  const r = 8.5, w = 2.9, a0 = 26, c0 = 62, cross = mk("g", {}, g);
  box(g, 24, 40.5, 28, 43.5, 52, 53.6, 0.8, 0.4).g.after(cross);
  const pa = [[-w, -r], [w, -r], [w, -w], [r, -w], [r, w], [w, w], [w, r], [-w, r], [-w, w], [-r, w], [-r, -w], [-w, -w]].map(([a, b]) => [a0 + a, c0 + b]);
  const pn = pa.map(([x, z]) => P(x, 43.6, z)), pf = pa.map(([x, z]) => P(x, 40.4, z));
  ln(cross, poly(pf), "sil");
  pa.forEach((_, i) => { const j = (i + 1) % 12; ln(cross, poly([pf[i], pf[j], pn[j], pn[i]]), "fo"); });
  ln(cross, pa.map((_, i) => seg(pf[i], pn[i])).join(""), "sil nf");
  const face = ln(cross, poly(pn), "sil"), marks = [cross.firstChild, cross.childNodes[13], face];

  // the ambulance bay: a lower block, its side windows, the door's mouth
  box(g, 62, 10, 107, F, 0, 40, 2, 1.4);
  ln(g, poly(ringAtTop(65, 13, 104, F - 3, 40)) + [0, 1].map((k) => qx(14 + k * 15, 18, 25 + k * 15, 30, 107)).join("") + seg(P(62.5, F, 36.6), P(106.5, F, 36.6)) + seg(P(107, F - 0.5, 36.6), P(107, 10.5, 36.6)));
  ln(g, qy(67, 0, 102, 32, F, 0.8), "sil");
  ln(g, seg(P(69, F, 4), P(69, F, 31)) + seg(P(69, F, 31), P(100, F, 31)));
  const van = mk("g", {}, g), body = ln(van, "", "sil"), det = ln(van, ""), wheels = ln(van, "", "sil"), lamp = solid(van);
  const door = ln(g, "", "sil"), slats = ln(g, "");
  const prof = (n) => [[n, 3], [n, 13], [n - 10, ZD - 3], [n - 46, ZD - 3], [n - 46, 3]];
  const cut = (pts) => {
    const o = [];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      if (p[0] >= F) o.push(p);
      if ((p[0] >= F) !== (q[0] >= F)) o.push([F, lerp(p[1], q[1], (F - p[0]) / (q[0] - p[0]))]);
    });
    return o;
  };
  const circle = (y, z, rr) => Array.from({ length: 24 }, (_, k) => P(AX + AW, y + rr * Math.cos(k * Math.PI / 12), z + rr * Math.sin(k * Math.PI / 12)));

  const sp = spring(REST);
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const lift = clamp(t / 0.45, 0, 1), n = F + 0.5 + clamp((t - 0.4) / 0.6, 0, 1) * 52, x0 = AX, x1 = AX + AW;
    const pts = cut(prof(n)), vis = (y) => y > F + 0.3;
    const near = fillet(pts, pts.map(([y]) => y > F + 2 ? 2 : 0.01), 4);
    body.setAttribute("d", poly(hull(near.flatMap(([y, z]) => [P(x0, y, z), P(x1, y, z)]))));
    // the windscreen on the slope, grille and lamps on the nose, stripe and windows on the side
    const sl = (x, s) => { const y = n - 10 * s; return P(x, Math.max(F, y), y < F ? 13 + (n - F) * (ZD - 16) / 10 : 13 + s * (ZD - 16)); };
    let d = poly([sl(x0 + 2, 0.12), sl(x1 - 2, 0.12), sl(x1 - 3, 0.86), sl(x0 + 3, 0.86)]) + qy(x0 + 7, 6, x1 - 7, 10, n) + qy(x0 + 2, 7, x0 + 5, 10, n) + qy(x1 - 5, 7, x1 - 2, 10, n);
    if (vis(n - 4)) d += open(near.filter(([y]) => y > F + 0.4).slice(0, 14).map(([y, z]) => P(x1, y, z)));
    const strip = (a, b, z0, z1) => { const p = Math.max(F, n - b), q = n - a; if (q - p > 2) d += qx(p, z0, q, z1, x1, 1); };
    strip(11, 19, 14, 23); strip(23, 44, 14, 23); strip(2, 44, 10, 12);
    det.setAttribute("d", d);
    wheels.setAttribute("d", [9, 36].filter((o) => n - o - 5 > F).map((o) => poly(circle(n - o, 4.4, 4.4)) + poly(circle(n - o, 4.4, 1.8))).join(""));
    const ly = n - 15;
    if (vis(ly)) { const [o, i] = rings(x0 + 3, Math.max(F, ly - 3), x1 - 3, ly + 2, 1, 0.6); put(lamp, prism(P, front, o, i, ZD - 3, ZD + 0.4)); } else put(lamp, { sil: "", crease: "" });
    const zb = lift * 28;
    door.setAttribute("d", qy(69, zb, 100, 31, F, 0.6));
    let s = "";
    for (let z = 31 - 3.6; z > zb + 1.4; z -= 3.6) s += seg(P(70, F, z), P(99, F, z));
    slats.setAttribute("d", s);
    if ((n > F + 1) !== front1) { front1 = n > F + 1; if (front1) slats.after(van); else door.before(van); }
  }
  let front1 = false;

  const mark = (o) => { marks.forEach((m) => m.classList.toggle("hi", !o)); body.classList.toggle("hi", o); };
  const say = (p) => Math.round(p * 100) + "%";
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let on = null;
  function go(p) {
    sp.t = p === null ? REST : p;
    if ((p !== null) !== on) { on = p !== null; mark(on); }
    read.textContent = on ? say(p) : "rest";
    B.wake();
  }
  // the hit: how far along the drive the pointer is, on the ground
  const at = ([sx, sy]) => clamp((unproj(C, sx, sy, 0)[1] - 30) / (94 - 30), 0, 1) * lerp(0.75, 1, reach);
  go(null);
  bag.add(pointer(stage, { move: (p) => go(at(p)), leave: () => go(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "roboticsurgery",
  means: "A clinic with an ambulance bay: the door rolls up and the ambulance drives out as far as the pointer along the drive.",
  rules: [1, 3, 5, 8],
  range: [0, 0.8, 1],
  tour: [[242, 238], [203, 258], [172, 272], null],
  mount,
});
