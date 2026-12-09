/**
 * Aircraft tripod jack: a hydraulic cylinder held up by three splayed legs
 * with braces and foot pads, a lock collar on top, and the ram with its
 * saddle pad rising out of it. The pointer is the wing's jacking point: the
 * ram extends up toward it on a spring, the collar riding along. At rest the
 * ram is part way out and the pad is bright. The slider is how quickly it
 * follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value (terrain's spring) read from a fixed
 * screen band, so the hit never moves with the ram.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rad, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FOOT = 40, TOP = 64, MAXE = 50, REST = 18, HR = 6.5, RR = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  const ext = [[0, 0, TOP + MAXE + 5]];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([FOOT * Math.cos(a), FOOT * Math.sin(a), 0]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const rod = (a, b, r) => {
    const pts = [];
    for (const c of [a, b]) for (let i = 0; i < 12; i++) {
      const t = (i / 12) * Math.PI * 2, cs = r * Math.cos(t), sn = r * Math.sin(t);
      pts.push(P(c[0] + cs, c[1] + sn, c[2]), P(c[0] + cs, c[1], c[2] + sn), P(c[0], c[1] + cs, c[2] + sn));
    }
    return poly(hull(pts));
  };
  const legs = [60, 180, 300].map((d) => {
    const a = rad(d), cx = Math.cos(a), cy = Math.sin(a);
    return { depth: cx + cy, cx, cy };
  });
  function leg({ cx, cy }) {
    const lg = mk("g", {}, g);
    mk("path", { class: "sil", d: rod([cx * (FOOT * 0.55), cy * (FOOT * 0.55), 22], [cx * HR, cy * HR, 14], 1.2) }, lg);
    mk("path", { class: "sil", d: rod([cx * FOOT, cy * FOOT, 4], [cx * HR, cy * HR, 50], 1.8) }, lg);
    const disc = circ(4.5, 24).map((q) => ({ ...q, u: q.u + cx * FOOT, v: q.v + cy * FOOT }));
    const inner = circ(3.6, 24).map((q) => ({ ...q, u: q.u + cx * FOOT, v: q.v + cy * FOOT }));
    put(solid(lg), prism(P, front, disc, inner, 0, 3));
  }
  legs.filter((l) => l.depth < 0).forEach(leg);
  // the cylinder, its lock collar, then the ram and its saddle
  put(solid(g), prism(P, front, circ(HR, 32), circ(HR - 1, 32), 10, TOP - 4));
  const ramG = mk("g", {}, g);
  const ram = solid(ramG), collar = solid(ramG), pad = solid(ramG);
  pad.sil.classList.add("hi");
  legs.filter((l) => l.depth >= 0).forEach(leg);
  // a near leg must not cover the ram above the cylinder: the ram goes last
  g.append(ramG);
  const base = solid(g);
  g.insertBefore(base.g, ramG);
  put(base, prism(P, front, circ(HR + 1.4, 32), circ(HR + 0.4, 32), TOP - 6, TOP));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  function draw() {
    const key = sp.x.toFixed(2);
    if (key === last) return;
    last = key;
    const e = sp.x;
    put(ram, prism(P, front, circ(RR, 28), circ(RR - 0.8, 28), TOP, TOP + e));
    put(collar, prism(P, front, circ(RR + 1.6, 28), circ(RR + 0.8, 28), TOP + e * 0.45, TOP + e * 0.45 + 3));
    put(pad, prism(P, front, circ(6.5, 32), circ(5.4, 32), TOP + e, TOP + e + 3.5));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const [ax, ay] = P(0, 0, TOP), dz = ay - P(0, 0, TOP + 1)[1], floor = P(0, 0, 0)[1] + 20;
  let over = false;
  function aim(p) {
    over = !!p && Math.abs(p[0] - ax) < 90 && p[1] < floor && p[1] > ay - (MAXE + 30) * dz;
    sp.t = over ? clamp((ay - p[1]) / dz - 4, 0, MAXE) : REST;
    read.textContent = over ? Math.round(sp.t) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "aircraftjack",
  means: "An aircraft tripod jack: its ram extends up toward the pointer, the lock collar riding along, from the cylinder on three legs.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 30], [200, 120], [200, 79], null],
  mount,
});
