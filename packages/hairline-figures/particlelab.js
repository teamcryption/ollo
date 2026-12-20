/**
 * Particle accelerator: a ring of magnets on a round floor, a small booster
 * ring in the middle, and one big cutaway detector the beam runs through. The
 * pointer is where the bunch is: the magnets there rise in a wave that runs
 * round the ring, and the detector's layers slide further out as the bunch
 * nears it. At rest the bunch waits on the left, bright. The slider is how
 * quickly the bunch follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (terrain's spring, on an angle) with a
 * falloff; the hit is an angle on the floor's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 54, BASE = 81, DR = 28, DZ = 12, LOW = 11, RISE = 32, REST = 2.45, TAU = Math.PI * 2;
const RADII = [DR, 21, 14, 7];
const wrap = (a) => a - TAU * Math.round(a / TAU);
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.8), D = BASE * Math.SQRT1_2;
  fit(C, [[D, -D, -7], [-D, D, -7], [D, D, -7], [-D, -D, LOW + RISE]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo") => mk("path", { class: cls, d }, g);
  const ringLine = (r, z) => poly(circ(r, 72).map((q) => P(q.u, q.v, z)));
  put(solid(g), prism(P, front, circ(BASE, 80), circ(BASE - 2, 80), -7, 0));
  line(ringLine(R + 1.8, 2) + ringLine(R - 1.8, 2), "nf");

  // the magnets, long dipoles and short quadrupoles by turns, with a gap for the detector
  const mags = [];
  for (let k = 0; k < 18; k++) {
    const a = (k * TAU) / 18, w = wrap(a);
    if (w > -0.5 && w < 0.75) continue;
    const cx = R * Math.cos(a), cy = R * Math.sin(a), quad = k % 2, [o, i] = quad ? rings(-8, -4.4, 8, 4.4, 1.5, 1) : rings(-6.2, -8, 6.2, 8, 1.5, 1);
    mags.push({ a, cx, cy, up: quad ? 3 : 0, o: turn(o, a, cx, cy), i: turn(i, a, cx, cy) });
  }
  const add = (m) => { m.s = solid(g); };
  mags.sort((p, q) => p.cx + p.cy - (q.cx + q.cy));
  const last = (m) => m.a > 0.7 && m.a < 2.5;
  mags.filter((m) => !last(m)).forEach(add);

  // the booster ring: a low drum with a round well, and its transfer line out to the beam
  line([-1.4, 1.4].map((o) => seg(P(o - 12, -14, 2), P(o + 4, -R + 5, 2))).join(""), "nf");
  put(solid(g), prism(P, front, circ(22, 56), circ(20.6, 56), 0, 7));
  line(ringLine(13, 7), "nf");
  line(open(circ(13, 72).filter((q) => q.u + q.v < -2).sort((p, q) => p.u - p.v - q.u + q.v).map((q) => P(q.u, q.v, 2))));

  // the detector: layers on one axis (world y), each cut off by the floor
  const disc = (r, y) => circ(r, 48).map((q) => P(R + q.u, y, Math.max(0, DZ + q.v)));
  const layers = RADII.map(() => ({ body: mk("path", { class: "sil" }, g), face: mk("path", { class: "nf" }, g), ribs: mk("path", { class: "nf lo" }, g) }));
  mags.filter(last).forEach(add);

  const opts = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const th = spring(REST, opts), amp = spring(0.5, opts), out = spring(0.12, opts);
  let drawn = "";
  function draw() {
    const key = [th.x, amp.x, out.x].map((v) => v.toFixed(3)).join();
    if (key === drawn) return;
    drawn = key;
    for (const m of mags) {
      const d = wrap(m.a - th.x), h = LOW + m.up + RISE * amp.x * Math.exp(-((d / 0.75) ** 2));
      put(m.s, prism(P, front, m.o, m.i, 0, h));
    }
    layers.forEach((l, k) => {
      const r = RADII[k], y = 8 + k * 11 * out.x, z = (t, q) => Math.max(0, DZ + q * Math.sin(t));
      l.body.setAttribute("d", poly(hull([...disc(r, k ? 4 : -18), ...disc(r, y)])));
      l.face.setAttribute("d", poly(disc(r - 1.1, y)));
      let s = "";
      const inner = k < 3 ? RADII[k + 1] + 0.6 : 2;
      for (let i = 0; i < 12; i++) { const t = (i * TAU) / 12 + 0.26; if (DZ + inner * Math.sin(t) > 0) s += seg(P(R + inner * Math.cos(t), y, z(t, inner)), P(R + (r - 1.4) * Math.cos(t), y, z(t, r - 1.4))); }
      l.ribs.setAttribute("d", s);
    });
  }
  const B = register(stage, (dt) => { const m = [th, amp, out].map((s) => stepS(s, dt)).some(Boolean); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let a = REST;
    if (p) { const [x, y] = unproj(C, p[0], p[1], 0); a = Math.hypot(x, y) < 6 ? th.t : Math.atan2(y, x); }
    th.t += wrap(a - th.t);
    const w = wrap(a), gap = w > -0.43 && w < 0.78;
    amp.t = p ? 1 : 0.5;
    out.t = p ? lerp(0.25, 1.1, Math.max(0, 1 - Math.abs(w) / 2.6)) : 0.12;
    const near = gap ? null : mags.reduce((m, n) => (Math.abs(wrap(n.a - a)) < Math.abs(wrap(m.a - a)) ? n : m));
    for (const m of mags) m.s.sil.classList.toggle("hi", m === near);
    layers[0].body.classList.toggle("hi", gap);
    read.textContent = p ? (Math.round((w * 360) / TAU + 360) % 360) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { for (const s of [th, amp, out]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "particlelab",
  means: "A particle accelerator: magnets rise where the bunch runs round the ring, and the detector opens its layers as it nears.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[111, 213], [289, 175], [269, 228], null],
  mount,
});
