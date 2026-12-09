/**
 * Crawler crane: two tracks, a slewing cab with its counterweight, and a long
 * lattice boom with a hook on a rope. The pointer is where the load should
 * go: the boom luffs up or down, on a spring, until its tip stands over the
 * pointer's reach. At rest the boom leans at 48°, the hook block bright. The
 * slider is how quickly the boom follows (a stiffer or softer spring).
 *
 * The pattern: one continuous angle (terrain's spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, open, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 100, PX = 16, PZ = 18, AMIN = 22, AMAX = 74, AREST = 48, ROPE = 34;
const rad = (d) => (d * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  const tip = (a) => [PX + L * Math.cos(rad(a)), 0, PZ + L * Math.sin(rad(a))];
  const t0 = tip(AMIN), t1 = tip(AMAX);
  fit(C, [[-36, -24, 0], [36, 24, 0], [36, -24, 0], [-36, 24, 0], t0, t1, [t0[0], 0, t0[2] - ROPE - 4], [-20, 0, 44]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  // tracks, far then near, then the counterweight behind the cab
  box(-36, -24, 36, -13, 5, 1.2, 0, 9);
  box(-36, 13, 36, 24, 5, 1.2, 0, 9);
  box(-20, -11, 12, 11, 8, 1.2, 9, 12);
  box(-34, -13, -22, 13, 3, 1, 13, 30);
  box(-24, -14, 18, 14, 4, 1.4, 12, 34);
  // the gantry and its pendant to the boom tip
  mk("path", { class: "nf sil", d: seg(P(-18, -8, 34), P(-18, 0, 46)) + seg(P(-18, 8, 34), P(-18, 0, 46)) }, g);
  const pendant = mk("path", { class: "nf lo" }, g);
  const chords = mk("path", { class: "nf sil" }, g), lacing = mk("path", { class: "nf lo" }, g);
  const rope = mk("path", { class: "nf sil" }, g);
  const hook = solid(g);
  hook.sil.classList.add("hi");
  const [hr, hi] = rings(-3, -3, 3, 3, 1.4, 0.6);

  const a = spring(AREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(a.x - drawn) < 0.01) return;
    drawn = a.x;
    const c = Math.cos(rad(a.x)), s = Math.sin(rad(a.x));
    const at = (d, side) => { const w = 9 * (1 - d / L) + 2.5; return P(PX + d * c, side * w, PZ + d * s); };
    const N = 14, A = [], Bn = [], Z = [];
    for (let i = 0; i <= N; i++) { const d = (i / N) * L; A.push(at(d, -1)); Bn.push(at(d, 1)); Z.push(at(d, i % 2 ? 1 : -1)); }
    chords.setAttribute("d", open(A) + open(Bn));
    lacing.setAttribute("d", open(Z));
    const [tx, , tz] = [PX + L * c, 0, PZ + L * s];
    pendant.setAttribute("d", seg(P(-18, 0, 46), P(tx, 0, tz)));
    rope.setAttribute("d", seg(P(tx, 0, tz), P(tx, 0, tz - ROPE)));
    const ring = (q) => q.map((p) => ({ ...p, u: p.u + tx }));
    put(hook, prism(P, front, ring(hr), ring(hi), tz - ROPE - 5, tz - ROPE));
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(x) {
    a.t = x == null ? AREST : (Math.acos(clamp((x - PX) / L, Math.cos(rad(AMAX)), Math.cos(rad(AMIN)))) * 180) / Math.PI;
    read.textContent = x == null ? "rest" : `${Math.round(a.t)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      aim(Math.abs(y) > 70 || x < -40 || x > 150 ? null : x);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "crawlercrane",
  means: "A crawler crane: its lattice boom luffs up or down until the hook hangs over the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[225, 265], [300, 290], [260, 250], null],
  mount,
});
