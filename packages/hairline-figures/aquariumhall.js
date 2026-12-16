/**
 * Aquarium tunnel: a glass tank with an arched tunnel running through it,
 * ribbed like a barrel, its mouth standing out of the front glass with a
 * grown-up and a child before it. A shark and seven fish hang in the water over
 * and beside the arch. The fish swim toward the pointer, the near ones most,
 * turning to face it. At rest they keep a loose shoal round the shark, bright.
 * The slider is how far they will come.
 *
 * The pattern: things that lean to the pointer (terrain's falloff on
 * springs); it is measured from each fish's home, which never moves.
 */
const {
  Cam, clamp, circ, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 128, D = 84, H = 78, WATER = 70, CX = 64, RO = 27, RI = 22, SILL = 12, OUT = 12;
// home x, y, z; length; facing (1 right, -1 left); kind 0 fish, 1 tall fish, 2 shark
const SHOAL = [
  [24, 26, 54, 34, 1, 0], [86, 10, 58, 30, -1, 1], [62, 40, 66, 74, -1, 2], [14, 70, 46, 30, 1, 1],
  [9, 79, 28, 22, 1, 0], [118, 34, 46, 32, -1, 0], [112, 62, 22, 34, -1, 1], [100, 78, 50, 30, -1, 0],
];
const FAV = 2;
const SHAPE = [
  [[0.5, 0], [0.36, -0.13], [0.12, -0.22], [-0.12, -0.17], [-0.3, -0.05], [-0.5, -0.2], [-0.44, 0], [-0.5, 0.2], [-0.3, 0.05], [-0.12, 0.17], [0.12, 0.22], [0.36, 0.13]],
  [[0.5, 0.02], [0.3, -0.2], [0.02, -0.52], [-0.12, -0.24], [-0.28, -0.06], [-0.5, -0.2], [-0.46, 0], [-0.5, 0.2], [-0.28, 0.06], [-0.12, 0.24], [0.02, 0.52], [0.3, 0.22]],
  [[0.5, 0], [0.3, -0.1], [0.1, -0.13], [-0.03, -0.29], [-0.09, -0.11], [-0.36, -0.035], [-0.52, -0.22], [-0.45, 0], [-0.5, 0.13], [-0.36, 0.035], [-0.1, 0.1], [0, 0.11], [-0.04, 0.27], [0.13, 0.12], [0.32, 0.09]],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 1.82;
  let reach = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, H], [X1, 0, H], [X1, D + 24, -5], [0, D + 24, -5], [X1, 0, -5]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b, par = g) => {
    const s = solid(par), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const arch = (R, y, n = 30) => {
    const pts = [[CX - R, y, 0]];
    for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); pts.push([CX + R * Math.cos(a), y, SILL + R * Math.sin(a)]); }
    return pts.concat([[CX + R, y, 0]]).map((p) => P(...p));
  };

  // the floor, the back glass and the water line along it
  box(0, 0, X1, D + 24, -5, 0, 4, 1.6);
  const tank = rrect(3, 3, X1 - 3, D, 5, 6), far = (s) => !front(s);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(tank, far), 0)) + open(ringAt(P, run(tank, far), WATER)) }, g);

  // the tunnel through the tank: a ribbed barrel, painted before the fish that swim round it
  mk("path", { class: "sil", d: poly(hull(arch(RO, 3).concat(arch(RO, D + OUT)))) }, g);
  let ribs = "";
  for (let k = 1; k < 5; k++) ribs += open(arch(RO, 3 + k * 16.4).slice(5));
  mk("path", { class: "nf lo", d: ribs }, g);

  const fish = SHOAL.map(([x, y, z, len, dir, kind], k) => {
    const grp = mk("g", {}, g), home = P(x, y, z);
    return {
      k, home, len, kind, dir, x: spring(home[0]), y: spring(home[1]), a: spring(dir > 0 ? 0.12 : -0.12), f: spring(dir), last: "",
      sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), eye: mk("circle", { class: "dot m", r: 1.1 }, grp),
    };
  });

  // the front glass: its foot, the water, and the rim of the tank
  mk("path", { class: "nf lo", d: open(ringAt(P, run(tank, front), WATER)) }, g);
  const rim = ringAt(P, tank, H);
  mk("path", { class: "nf sil", d: poly(hull(ringAt(P, tank, 0).concat(ringAt(P, tank, H)))) }, g);
  mk("path", { class: "nf sil", d: poly(rim) }, g);

  // the mouth of the tunnel, out in front of the glass, and the walk inside it
  mk("path", { class: "sil", d: poly(hull(arch(RO + 2, D + 2).concat(arch(RO + 2, D + OUT)))) }, g);
  mk("path", { class: "sil", d: poly(arch(RI, D + OUT)) }, g);
  const inner = arch(RI, D - 14).filter((p, i, all) => i > all.length * 0.42);
  mk("path", { class: "nf lo", d: open(inner) + seg(P(CX + RI, D + OUT, 0), P(CX + RI, D - 8, 0)) }, g);

  // two visitors
  const person = (x, y, h, r) => {
    const s = solid(g), at = (R) => circ(R, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), [hx, hy] = P(x, y, h + r * 1.5);
    put(s, { sil: poly(hull(ringAt(P, at(r * 0.8), 0).concat(ringAt(P, at(r), h * 0.8), ringAt(P, at(r * 0.5), h)))), crease: "" });
    mk("ellipse", { class: "sil", cx: hx, cy: hy, rx: r * 1.55, ry: r * 1.7 }, g);
  };
  person(CX - 4, D + 17, 17, 3.6);
  person(CX + 8, D + 17, 10, 2.8);

  function draw(f) {
    const key = [f.x.x, f.y.x, f.a.x, f.f.x].map((n) => n.toFixed(2)).join();
    if (key === f.last) return;
    f.last = key;
    const c = Math.cos(f.a.x), s = Math.sin(f.a.x), w = Math.abs(f.f.x) < 0.12 ? 0.12 : f.f.x;
    const at = ([u, v]) => { const px = u * f.len * w, py = v * f.len; return [f.x.x + px * c - py * s, f.y.x + px * s + py * c]; };
    const pts = SHAPE[f.kind];
    f.sil.setAttribute("d", poly(HL.fillet(pts.map(at), pts.map((_, i) => (i === 0 ? 2 : 3)), 4)));
    f.cr.setAttribute("d", f.kind === 2 ? open([[0.24, -0.07], [0.22, 0], [0.24, 0.05]].map(at)) + open([[0.19, -0.07], [0.17, 0], [0.19, 0.05]].map(at)) : open([[0.2, -0.15], [0.14, 0], [0.2, 0.15]].map(at)));
    const e = at(f.kind === 2 ? [0.37, -0.03] : [0.33, -0.05]);
    f.eye.setAttribute("cx", e[0].toFixed(2)); f.eye.setAttribute("cy", e[1].toFixed(2));
  }
  const B = register(stage, (dt) => {
    let moving = false;
    for (const f of fish) { for (const sp of [f.x, f.y, f.a, f.f]) if (stepS(sp, dt)) moving = true; draw(f); }
    return moving;
  });
  bag.add(B.unregister);

  // the tank's outline on screen, which never moves: the pointer counts only inside it
  const wall = hull(ringAt(P, tank, 2).concat(ringAt(P, tank, H)));
  const inside = ([x, y]) => {
    let sg = 0;
    for (let i = 0; i < wall.length; i++) {
      const a = wall[i], b = wall[(i + 1) % wall.length], v = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
      if (Math.abs(v) < 1e-6) continue;
      if (sg && Math.sign(v) !== sg) return false;
      sg = Math.sign(v);
    }
    return true;
  };
  function aim(p) {
    const on = p && inside(p);
    let best = FAV, bd = Infinity, n = 0;
    for (const f of fish) {
      const dx = on ? p[0] - f.home[0] : 0, dy = on ? p[1] - f.home[1] : 0, d = Math.hypot(dx, dy) || 1;
      if (on && d < bd) { bd = d; best = f.k; }
      const go = on ? Math.min(Math.max(0, d - f.len * 0.8 - 6), reach * clamp(1.15 - d / 260, 0.25, 1)) : 0;
      if (on && go > 8) n++;
      f.x.t = f.home[0] + (dx / d) * go; f.y.t = f.home[1] + (dy / d) * go;
      const dir = on ? (dx < 0 ? -1 : 1) : f.dir;
      f.f.t = dir; f.a.t = on ? clamp(Math.atan2(dy * dir, Math.abs(dx) + 8), -0.95, 0.95) : 0.12 * dir;
    }
    for (const f of fish) f.sil.classList.toggle("hi", f.k === best);
    read.textContent = on ? n + " fish" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "aquariumhall",
  means: "A glass tunnel through an aquarium: the fish turn and swim toward the pointer, the near ones farthest.",
  rules: [1, 3, 4, 5],
  range: [36, 68, 96],
  tour: [[221, 203], [174, 57], [321, 209], null],
  mount,
});
