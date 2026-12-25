/**
 * Solar install: a house with one long roof slope turned to the reader, a
 * window and door in its gable end, rails laid down the tiles, a ladder at
 * the eave and a pile of solar panels on the ground. The pointer on the
 * slope says how far the array should reach: panels leave the pile, swing up
 * past the eave and slide up the rails into place, the nearest first. At rest
 * three are on and a fourth is halfway up, bright. The slider is the stagger.
 *
 * The pattern: a discrete count, one tween per panel, staggered by distance.
 */
const {
  Cam, clamp, circ, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = 20, RZ = 68, EX = 74, EZ = 32, PL = 27, PW = 21;
const SL = Math.hypot(EX - RX, RZ - EZ), CS = (EX - RX) / SL, SN = (RZ - EZ) / SL;
const on = (s, y, h) => [EX - CS * s + SN * h, y, EZ + SN * s + CS * h];
const SLOTS = [];
for (let c = 0; c < 4; c++) for (let r = 0; r < 2; r++) SLOTS.push({ s: 6 + r * (PL + 2), y: 8 + c * (PW + 3), c, r });
const REST = 3, HALF = 0.62;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.7);
  fit(C, [[-8, -8, -4], [124, 116, -4], [124, -8, -4], [-8, 116, -4], [RX, 0, RZ + 4], [RX, 106, RZ + 4]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => { const s = solid(par), [R, I] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, R, I, z0, z1)); return s; };
  const ln = (par, pts, cls = "nf lo") => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, par);
  const face = (par, pts, cls = "nf lo") => mk("path", { d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => 1.2), 3)), class: cls }, par);
  box(g, -8, -8, 124, 116, -4, 0, 5, 1.2);
  const YE = 106;
  // the house: walls, the far slope, the near slope with its tiles and rails
  box(g, 0, 0, 70, YE, 0, EZ, 1, 0.8);
  mk("path", { class: "sil", d: poly([P(-4, -2, EZ - 3), P(RX, -2, RZ), P(RX, YE + 2, RZ), P(-4, YE + 2, EZ - 3)]) }, g);
  const slope = [on(-4, -2, 0), on(SL, -2, 0), on(SL, YE + 2, 0), on(-4, YE + 2, 0)];
  mk("path", { class: "sil", d: poly(slope.map((p) => P(...p))) }, g);
  let tl = "";
  for (let s = 6; s < SL; s += 7) tl += seg(P(...on(s, -2, 0)), P(...on(s, YE + 2, 0)));
  mk("path", { class: "nf lo", d: tl }, g);
  let rl = "";
  for (let c = 0; c < 4; c++) for (const o of [4, PW - 4]) rl += seg(P(...on(2, 8 + c * (PW + 3) + o, 0.8)), P(...on(SL - 4, 8 + c * (PW + 3) + o, 0.8)));
  mk("path", { class: "nf", d: rl }, g);
  // the gable end facing us: wall, window, door, the eave's thickness
  mk("path", { d: poly([P(0, YE, 0), P(70, YE, 0), P(70, YE, EZ), P(RX, YE, RZ - 3), P(0, YE, EZ - 6)]) }, g);
  mk("path", { class: "nf", d: poly([P(-4, YE + 2, EZ - 3), P(RX, YE + 2, RZ), P(EX, YE + 2, EZ)]) + poly([P(-4, YE + 2, EZ - 6), P(RX, YE + 2, RZ - 3), P(EX + 1, YE + 2, EZ - 3)]) }, g);
  face(g, [[14, YE, 26], [26, YE, 26], [26, YE, 40], [14, YE, 40]]);
  face(g, [[44, YE, 0], [55, YE, 0], [55, YE, 20], [44, YE, 20]]);
  box(g, 41, YE, 58, YE + 6, 0, 2, 0.8, 0.5);
  face(g, [[70, 20, 8], [70, 36, 8], [70, 36, 22], [70, 20, 22]]);
  face(g, [[70, 60, 8], [70, 76, 8], [70, 76, 22], [70, 60, 22]]);

  // the panels: flat on the pile, up past the eave, along the rails
  const pile = mk("g", {}, g), roofG = mk("g", {}, g), fly = mk("g", {}, g);
  const panels = SLOTS.map((sl, i) => ({ ...sl, i, el: solid(i < REST ? roofG : pile), grid: null, t: tween(i < REST ? 1 : i === REST ? HALF : 0), last: NaN, mid: P(...on(sl.s + PL / 2, sl.y + PW / 2, 1)) }));
  panels.forEach((p) => { p.grid = mk("path", { class: "nf lo" }, p.el.g); p.lv = SLOTS.length - 1 - p.i; });
  // the ladder at the eave
  const lad = mk("g", {}, g);
  let rungs = "";
  for (let t = 0.12; t < 1; t += 0.12) rungs += seg(P(lerp(104, 77, t), 94, lerp(0, 36, t)), P(lerp(104, 77, t), 100, lerp(0, 36, t)));
  for (const y of [94, 100]) mk("path", { class: "sil", d: poly(hull([P(105, y - 0.8, 0), P(105, y + 0.8, 0), P(76, y - 0.8, 38), P(76, y + 0.8, 38)])) }, lad);
  mk("path", { class: "nf", d: rungs }, lad);

  function pose(p, t) {
    const pz = 2 + p.lv * 2.6, base = [[110, 40, pz], [83, 40, pz]];
    const roof = (s) => [on(s, p.y, 1), on(s + PL, p.y, 1)];
    let lo, hi, y;
    if (t < 0.4) { const u = t / 0.4, e = roof(-30); lo = base[0].map((v, j) => lerp(v, e[0][j], u)); hi = base[1].map((v, j) => lerp(v, e[1][j], u)); y = lerp(40, p.y, u); lo[2] += Math.sin(Math.PI * u) * 12; hi[2] += Math.sin(Math.PI * u) * 12; }
    else { const e = roof(lerp(-30, p.s, (t - 0.4) / 0.6)); [lo, hi] = e; y = p.y; }
    return [lo, hi, y];
  }
  function draw(p, t) {
    if (t === p.last) return;
    p.last = t;
    const [lo, hi, y] = pose(p, t), pts = [];
    for (const q of [lo, hi]) for (const yy of [y, y + PW]) for (const dz of [0, 2]) pts.push(P(q[0], yy, q[2] + dz));
    p.el.sil.setAttribute("d", poly(fillet(hull(pts), Array(hull(pts).length).fill(1), 3)));
    const at = (a, b) => P(lerp(lo[0], hi[0], a), lerp(y, y + PW, b), lerp(lo[2], hi[2], a) + 2);
    p.grid.setAttribute("d", seg(at(0.5, 0.05), at(0.5, 0.95)) + seg(at(0.05, 0.5), at(0.95, 0.5)) + seg(at(0.25, 0.05), at(0.25, 0.95)) + seg(at(0.75, 0.05), at(0.75, 0.95)));
    const par = t < 0.002 ? pile : t > 0.6 ? roofG : fly;
    if (p.el.g.parentNode !== par) par.appendChild(p.el.g);
  }
  const B = register(stage, (_dt, now) => { let m = false; for (const p of panels) { draw(p, tval(p.t, now)); if (!tdone(p.t, now)) m = true; } return m; });
  bag.add(B.unregister);

  let act = -2;
  function set(n, q) {
    if (n === act) return;
    const now = performance.now();
    act = n;
    for (const p of panels) {
      const to = n < 0 ? (p.i < REST ? 1 : p.i === REST ? HALF : 0) : p.i < n ? 1 : 0;
      tset(p.t, to, now, q ? Math.hypot(p.mid[0] - q[0], p.mid[1] - q[1]) / 12 * stag : 0);
      p.el.sil.classList.toggle("hi", p.i === (n < 0 ? REST : n - 1));
    }
    read.textContent = n < 0 ? "rest" : n + " panels";
    B.wake();
  }
  // the hit: the slot whose resting middle is nearest the pointer on screen
  function hit([sx, sy]) {
    let best = -1, bd = 26;
    panels.forEach((p) => { const d = Math.hypot(p.mid[0] - sx, p.mid[1] - sy); if (d < bd) { bd = d; best = p.i; } });
    return best < 0 ? -1 : best + 1;
  }
  set(-1);
  bag.add(pointer(stage, { move: (q) => set(hit(q), q), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "roofinghouse",
  means: "Solar install: the pointer on the roof says how far the array reaches, and panels slide up from the pile onto the rails.",
  rules: [1, 2, 5, 6],
  range: [0, 35, 60],
  tour: [[231, 96], [180, 120], [135, 144], null],
  mount,
});
