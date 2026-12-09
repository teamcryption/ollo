/**
 * Kamado: a Japanese clay rice stove, a rounded block with an arched fire
 * mouth on its front, an iron pot sunk in its top and a wooden lid with a
 * bar across it. The pointer's height above the pot is how far the lid
 * lifts: it rises and tips back toward the pointer, and steam climbs out of
 * the pot as it opens. At rest the lid sits a little ajar, bright, with a
 * wisp of steam. The slider is how quickly the lid follows.
 *
 * The pattern: a continuous lift on one spring; the hit is a fixed band of
 * screen over the stove, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 34, POT = 46, REST = 5, MAX = 24, LR = 18;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-30, -24, 0], [30, 24, 0], [30, -24, 0], [-30, 24, 0], [-31, -23, POT + MAX + 14], [5, 13, POT + MAX]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-30, -24, 30, 24, 8, 2);
  put(solid(g), prism(P, front, sr, si, 0, TOP));
  // the fire mouth: an arch on the stove's +y face
  const arch = [[10, 3], [-10, 3]];
  for (let i = 0; i <= 10; i++) { const t = (i / 10) * Math.PI; arch.push([-10 * Math.cos(t), 11 + 8 * Math.sin(t)]); }
  mk("path", { class: "nf", d: poly(arch.map(([x, z]) => P(x, 24, z))) }, g);
  mk("path", { class: "nf lo", d: open([P(-14, 24, 1.5), P(14, 24, 1.5)]) }, g);
  // the pot: a brim on the stove top, then its shoulder narrowing to the mouth
  put(solid(g), prism(P, front, disc(0, 0, 22), disc(0, 0, 20.5), TOP, TOP + 2));
  const sh = solid(g);
  sh.sil.setAttribute("d", poly(hull(ringAt(P, disc(0, 0, 17), TOP + 2).concat(ringAt(P, disc(0, 0, 14), POT)))));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(0, 0, 12.5), POT)) }, g);
  const steam = mk("path", { class: "nf lo" }, g), lid = mk("g", {}, g);

  const sp = spring(REST);
  const set = (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); };
  set(value);
  let last = NaN;
  function draw() {
    const L = sp.x;
    if (Math.abs(L - last) < 0.01) return;
    last = L;
    // steam: three wisps out of the mouth, taller as the lid opens
    let d = "";
    for (const [x0, y0, ph] of [[-5, -3, 0], [1, -6, 2], [5, 1, 4]]) {
      const pts = [], h = 4 + L * 1.1;
      for (let i = 0; i <= 12; i++) { const z = (i / 12) * h; pts.push(P(x0 + 2.2 * Math.sin(ph + z / 4), y0 - 1.5 * Math.cos(ph + z / 5), POT + 1 + z)); }
      d += open(pts);
    }
    steam.setAttribute("d", d);
    // the lid: lifted by L, drawn aside up the left and tipped a little
    const tip = Math.tan((L * 0.6 * Math.PI) / 180), base = POT + 0.6 + L, ox = -0.55 * L, oy = -0.2 * L;
    const at = (ring, dz) => ring.map((q) => P(q.u + ox, q.v + oy, base + dz - q.u * tip));
    lid.replaceChildren();
    const s = solid(lid);
    s.sil.setAttribute("d", poly(hull(at(disc(0, 0, LR), 0).concat(at(disc(0, 0, LR), 3)))));
    s.sil.classList.add("hi");
    mk("path", { class: "nf lo", d: poly(at(disc(0, 0, LR - 1.6), 3)) }, lid);
    const [br, bi] = rings(-11, -2.5, 11, 2.5, 1.5, 0.6), bar = solid(lid);
    bar.sil.setAttribute("d", poly(hull(at(br, 3).concat(at(br, 6)))));
    bar.cr.setAttribute("d", open(at(run(bi, front), 6)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const [cx, y0] = P(0, 0, POT), zs = P(0, 0, 0)[1] - P(0, 0, 1)[1], foot = P(0, 0, 0)[1];

  function lift(p) {
    if (!p) { sp.t = REST; read.textContent = "rest"; }
    else { sp.t = Math.round(clamp((y0 - p[1]) / zs, 0, MAX)); read.textContent = Math.round(60 + (sp.t * 40) / MAX) + "°C"; }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => lift(Math.abs(p[0] - cx) < 80 && p[1] < foot + 20 ? p : null),
    leave: () => lift(null),
  }));
  bag.add(() => svg.replaceChildren());
  lift(null);
  draw();
  return { set, destroy: bag.dispose };
}

hairline({
  name: "kamado",
  means: "A Japanese clay rice stove: the wooden pot lid lifts aside toward the pointer as steam rises from the pot.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 117], [200, 89], [205, 150], null],
  mount,
});
