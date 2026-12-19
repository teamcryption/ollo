/**
 * Francis turbine: a spiral casing that winds in from its inlet flange, a
 * ring of wicket gates, and the runner in the middle, nine curved blades on a
 * crown round a hub and shaft. The pointer is water let in: the nearer it
 * comes, the faster the runner spins, on a spring, and it coasts to a stop
 * when it leaves. One blade is bright, so the turn reads. The slider is how
 * quickly the runner takes up speed.
 *
 * The pattern: one continuous speed (terrain's spring) driving a phase; the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const ZC = 14, NB = 9, REACH = 100;
const TAU = Math.PI * 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  // the casing's footprint: a spiral from r 26 out to 44, then the inlet pipe
  const F = [];
  for (let i = 0; i <= 64; i++) { const t = (i / 64) * TAU, r = 26 + 18 * (i / 64); F.push([r * Math.cos(t), r * Math.sin(t)]); }
  F.push([44, 44], [30, 44]);
  const ext = F.map(([x, y]) => [x, y, 0]).concat([[0, 0, 40], [44, 47, ZC + 2], [30, 47, -1]]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the casing: its floor outline, its walls (fill only), its top
  mk("path", { class: "sil", d: poly(F.map(([x, y]) => P(x, y, 0))) }, g);
  let walls = "";
  F.forEach(([x, y], i) => { const [u, v] = F[(i + 1) % F.length]; walls += poly([P(x, y, 0), P(u, v, 0), P(u, v, ZC), P(x, y, ZC)]); });
  mk("path", { class: "fo", d: walls }, g);
  mk("path", { class: "sil", d: poly(F.map(([x, y]) => P(x, y, ZC))) }, g);
  // the inlet flange
  const fl = mk("path", { class: "sil" }, g);
  fl.setAttribute("d", poly([P(28, 44, -1), P(46, 44, -1), P(46, 44, ZC + 2), P(46, 47, ZC + 2), P(28, 47, ZC + 2), P(28, 47, -1)]));
  mk("path", { class: "nf lo", d: open([P(28, 44, ZC + 2), P(46, 44, ZC + 2)]) }, g);
  // stay ring, wicket gates, the runner's crown
  put(solid(g), prism(P, front, circ(21, 64), circ(19.6, 64), ZC, ZC + 3));
  for (let i = 0; i < 16; i++) { const t = (i / 16) * TAU; place(flatDot(g, C, 0.9, "dot off"), P(18 * Math.cos(t), 18 * Math.sin(t), ZC + 3)); }
  put(solid(g), prism(P, front, circ(15.5, 64), circ(14.3, 64), ZC + 3, ZC + 4.5));
  const blades = mk("path", { class: "nf sil" }, g), lead = mk("path", { class: "nf hi" }, g);
  put(solid(g), prism(P, front, circ(5, 32), circ(4, 32), ZC + 4.5, ZC + 11));
  put(solid(g), prism(P, front, circ(2.6, 24), null, ZC + 11, 40));

  const sp = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let phase = 0.4, drawn = NaN;
  const blade = (k) => {
    const pts = [];
    for (let j = 0; j <= 8; j++) { const r = 5.5 + (j / 8) * 9.5, t = phase + (k / NB) * TAU + 0.7 * (j / 8); pts.push(P(r * Math.cos(t), r * Math.sin(t), ZC + 4.6)); }
    return open(pts);
  };
  function draw() {
    if (Math.abs(phase - drawn) < 1e-4) return;
    drawn = phase;
    let d = "";
    for (let k = 1; k < NB; k++) d += blade(k);
    blades.setAttribute("d", d);
    lead.setAttribute("d", blade(0));
  }
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    phase = (phase + sp.x * dt * TAU) % TAU;
    draw();
    return m || Math.abs(sp.x) > 1e-3;
  });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t == null ? 0 : 0.25 + 0.75 * t;
    read.textContent = t == null ? "rest" : `${Math.round(sp.t * 400)} rpm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      aim(r > REACH ? null : clamp((REACH - r) / (REACH - 30), 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "francisturbine",
  means: "A Francis turbine: the runner spins inside its spiral casing, faster as the pointer comes near, and coasts to a stop.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 180], [260, 220], [140, 200], null],
  mount,
});
