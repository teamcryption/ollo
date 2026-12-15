/**
 * Oil refinery: two ringed columns, a pair of gas spheres on legs, a pipe
 * rack and a flare stack, with three storage tanks along the front. The tanks
 * have telescoping roofs: those near the pointer rise, and the flare burns
 * taller the fuller they are. At rest the tanks stand at uneven levels and
 * the flare is bright. The slider is how high a roof can rise.
 *
 * The pattern: a field answering by distance (terrain).
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 150, D = 118, Z = 5, R = 20, TH = 20, FX = 134, FY = 16, FH = 84;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const REST = [0.05, 0.3, 0.12];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let rise = value;
  const C = Cam(45, 0.5, 1.52);
  fit(C, [[0, 0, 0], [L, D, 0], [L, 0, 0], [0, D, 0], [FX, FY, FH + 48], [20, 20, 104]], 200, 163);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (x, y, r, z0, z1, b = 1.2, par = g) => { const s = solid(par); put(s, prism(P, front, disc(x, y, r), disc(x, y, Math.max(0.3, r - b)), z0, z1)); return s; };
  const line = (d, cls = "nf lo", par = g) => mk("path", { d, class: cls }, par);
  const dome = (x, y, r, z, h) => { const pts = []; for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI / 2; pts.push(...ringAt(P, disc(x, y, r * Math.cos(t)), z + h * Math.sin(t))); } return poly(hull(pts)); };
  box(0, 0, L, D, 0, Z, 5, 1.6);

  // the columns: a shell, ringed platforms, a domed head
  const column = (x, y, r, h, n) => {
    cyl(x, y, r + 2.5, Z, Z + 5);
    mk("path", { d: dome(x, y, r, Z + h, r * 0.7), class: "sil" }, g);
    cyl(x, y, r, Z + 5, Z + h, 0.1).cr.remove();
    for (let i = 1; i <= n; i++) { const z = Z + 5 + (i * (h - 8)) / n; cyl(x, y, r + 3, z - 2, z, 2.4); if (i === n) mk("path", { d: dome(x, y, r, z, r * 0.8 + 3), class: "sil" }, g); }
  };
  column(22, 20, 9, 84, 4);
  column(50, 16, 6.5, 60, 3);
  // the spheres, each on its ring of legs
  for (const x of [78, 108]) {
    const y = 20, r = 13, z = Z + 20, leg = (a) => { const u = x + r * 0.9 * Math.cos(a), v = y + r * 0.9 * Math.sin(a); return seg(P(u, v, Z), P(u, v, z)); };
    line([3.6, 4.6, 5.4].map(leg).join(""));
    const c = P(x, y, z), q = P(0, 0, 0), k = P(0, 0, 1), s = Math.hypot(k[0] - q[0], k[1] - q[1]) / 0.8660254 * r;
    mk("path", { d: poly(circ(s, 48).map((m) => [c[0] + m.u, c[1] + m.v])), class: "sil" }, g);
    line(open(ringAt(P, disc(x, y, r).filter((m) => front(m)), z)));
    line([-0.5, 0.45, 1.3, 2.2].map(leg).join(""), "nf");
  }
  // the flare stack, guyed on its own foot
  cyl(FX, FY, 5, Z, Z + 6);
  const flame = mk("path", { class: "sil hi" }, g), core = mk("path", { class: "nf lo" }, g);
  cyl(FX, FY, 2.4, Z + 6, FH, 0.8); cyl(FX, FY, 3.6, FH - 5, FH, 1);
  // the pipe rack: trestles under three long pipes
  for (let i = 0; i < 6; i++) { const x = 10 + i * 25; for (const y of [44, 60]) box(x, y, x + 3, y + 3, Z, Z + 17, 0.5, 0.5); box(x, 43, x + 3, 64, Z + 17, Z + 20, 0.5, 0.5); }
  for (const y of [45, 52, 59]) box(4, y, L - 4, y + 4, Z + 20, Z + 24, 1.2, 1.2);

  const tanks = [0, 1, 2].map((k) => {
    const x = 27 + k * 48, y = 92, t = { x, y, sp: spring(REST[k]), last: NaN, lift: solid(g), lidEl: null, bands: null };
    t.bands = mk("path", { class: "nf lo" }, t.lift.g); t.dome = mk("path", { class: "nf" }, t.lift.g); t.vent = mk("path", { class: "" }, t.lift.g);
    const shell = [...disc(x, y, R, 56)], arc = (z, r = R) => open(ringAt(P, disc(x, y, r, 56).filter((m) => front(m)), z));
    // the fixed wall goes in front of the roof it holds: near half only, plus the far rim behind
    const rim = mk("path", { d: poly(ringAt(P, shell, Z + TH)), class: "sil" }, g);
    g.insertBefore(rim, t.lift.g);
    const fr = disc(x, y, R, 56).filter((m) => front(m)), run0 = order(fr);
    mk("path", { d: poly(ringAt(P, run0, Z + TH).concat(ringAt(P, run0, Z).reverse())), class: "fo" }, g);
    const L0 = ringAt(P, run0, Z), T0 = ringAt(P, run0, Z + TH);
    mk("path", { d: open([T0[0], ...L0, T0[T0.length - 1]]), class: "nf sil" }, g);
    mk("path", { d: open(T0), class: "nf sil" }, g);
    line(open(ringAt(P, run0, Z + TH - 3)));
    const a = run0[Math.floor(run0.length * 0.3)], b = run0[Math.floor(run0.length * 0.3) + 2];
    line(seg(P(a.u, a.v, Z), P(a.u, a.v, Z + TH)) + seg(P(b.u, b.v, Z), P(b.u, b.v, Z + TH)) + [5, 9, 13, 17].map((z) => seg(P(a.u, a.v, Z + z), P(b.u, b.v, Z + z))).join(""));
    t.arc = arc;
    return t;
  });
  // the samples facing us as one run, left edge to right edge
  function order(list) { return list.slice().sort((p, q) => P(p.u, p.v, 0)[0] - P(q.u, q.v, 0)[0]); }

  function drawTank(t) {
    const v = t.sp.x;
    if (v === t.last) return;
    t.last = v;
    const z = Z + TH + 2 + v * rise, r = R - 2.5, o = disc(t.x, t.y, r, 56), run0 = order(o.filter((m) => front(m)));
    put(t.lift, prism(P, front, o, disc(t.x, t.y, r - 1.5, 56), Z + TH - 4, z));
    t.lift.cr.setAttribute("d", "");
    let d = ""; for (let q = z - 9; q > Z + TH; q -= 9) d += open(ringAt(P, run0, q));
    t.bands.setAttribute("d", d);
    t.dome.setAttribute("d", dome(t.x, t.y, r, z, 8));
    t.vent.setAttribute("d", poly(hull(ringAt(P, disc(t.x, t.y, 2.5, 16), z + 7).concat(ringAt(P, disc(t.x, t.y, 2.5, 16), z + 11)))));
  }
  let fl = NaN;
  function drawFlare(v) {
    if (v === fl) return;
    fl = v;
    const [cx, cy] = P(FX, FY, FH - 1), h = 18 + v * 44, w = 6 + v * 7;
    const shape = (k) => { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push([cx - w * k * Math.sin(Math.PI * Math.pow(t, 0.62)) * (1 - t * 0.35) + h * k * 0.2 * t * t, cy - h * k * t]); } for (let i = 23; i > 0; i--) { const t = i / 24; pts.push([cx + w * k * Math.sin(Math.PI * Math.pow(t, 0.62)) * (1 - t * 0.35) + h * k * 0.2 * t * t, cy - h * k * t]); } return poly(pts); };
    flame.setAttribute("d", shape(1)); core.setAttribute("d", shape(0.5));
  }
  const mean = () => tanks.reduce((s, t) => s + t.sp.x, 0) / 3;
  const B = register(stage, (dt) => { let m = false; for (const t of tanks) { if (stepS(t.sp, dt)) m = true; drawTank(t); } drawFlare(mean()); return m; });
  bag.add(B.unregister);

  function light(k) { flame.classList.toggle("hi", k < 0); tanks.forEach((t, i) => { t.lift.sil.classList.toggle("hi", i === k); t.dome.classList.toggle("hi", i === k); }); }
  function leave() { tanks.forEach((t, k) => { t.sp.t = REST[k]; }); light(-1); read.textContent = "rest"; B.wake(); }
  function move([sx, sy]) {
    if (sx < 30 || sx > 370 || sy < 20 || sy > 305) return leave();
    const [wx] = unproj(C, sx, sy, Z + TH);
    let best = 0;
    tanks.forEach((t, k) => { const d = Math.abs(t.x - wx); t.sp.t = clamp(1.2 - d / 120, 0.25, 1); if (d < Math.abs(tanks[best].x - wx)) best = k; });
    light(best);
    read.textContent = Math.round((tanks.reduce((s, t) => s + t.sp.t, 0) / 3) * 100) + "%";
    B.wake();
  }
  tanks.forEach(drawTank); drawFlare(mean()); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { rise = v; tanks.forEach((t) => { t.last = NaN; }); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "oilrefinery",
  means: "A refinery with three storage tanks: the roofs near the pointer rise, and the flare burns taller the fuller they are.",
  rules: [3, 4, 5, 6],
  range: [20, 46, 52],
  tour: [[120, 190], [180, 220], [250, 250], null],
  mount,
});
