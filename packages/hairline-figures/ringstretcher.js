/**
 * Ring stretcher: a low base with a tapered steel mandrel standing on it,
 * narrow at its foot and wide at its top, a ring around the mandrel and a
 * long lever on a bracket beside it. The pointer is where the hand pulls:
 * the lever swings toward it and the ring rides up the taper to a larger
 * size, on one spring. At rest the lever leans back and the ring sits low,
 * bright. The slider is how quickly they follow (a stiffer or softer spring).
 *
 * The pattern: a continuous pull (terrain's spring, on an angle and a height);
 * the hit is on the plane of the base's top, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 76, Y1 = 36, B = 12, MX = 22, MY = 18, R0 = 4, R1 = 11.5, ZT = 66, LX = 64, LL = 42, REST = 0.22;
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const mr = (z) => lerp(R0, R1, (z - B) / (ZT - B));
const theta = (t) => (lerp(-24, 36, t) * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[0, 0, 0], [X1, Y1, 0], [X1, 0, 0], [0, Y1, 0], [MX, MY, ZT + 3], [LX, MY - LL * Math.sin(0.42), B + LL + 4], [LX, MY + LL * Math.sin(0.63), B + LL * Math.cos(0.63)]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, X1, Y1, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, B));
  // the mandrel: a cone wider at the top, so its silhouette is the hull of its two rings
  const m = solid(g);
  m.sil.setAttribute("d", poly(hull(ringAt(P, disc(MX, MY, R0), B).concat(ringAt(P, disc(MX, MY, R1), ZT)))));
  m.cr.setAttribute("d", poly(ringAt(P, disc(MX, MY, R1 - 1.4), ZT)) + poly(ringAt(P, disc(MX, MY, R1 - 4.5), ZT)));
  const ring = mk("path", { class: "sil hi" }, g), seam = mk("path", { class: "nf lo" }, g);
  const [kr, ki] = rings(LX - 4, MY - 5, LX + 4, MY + 5, 2, 0.8);
  put(solid(g), prism(P, front, kr, ki, B, B + 7));
  const lever = mk("path", { class: "sil" }, g), knob = mk("path", { class: "sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  // a round bar along a direction in the y–z plane, as the hull of its two end circles
  const bar = (y0, z0, dy, dz, len, r) => {
    const pts = [];
    for (const s of [0, len]) for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; pts.push(P(LX + r * Math.cos(a), y0 + dy * s - dz * r * Math.sin(a), z0 + dz * s + dy * r * Math.sin(a))); }
    return pts;
  };
  function draw(t) {
    const q = Math.round(t * 500) / 500;
    if (q === last) return;
    last = q;
    const h = lerp(20, 50, q), r = mr(h + 3.5) + 1.6;
    ring.setAttribute("d", poly(hull(ringAt(P, disc(MX, MY, r), h).concat(ringAt(P, disc(MX, MY, r), h + 3.5)))));
    seam.setAttribute("d", open(ringAt(P, run(disc(MX, MY, r - 0.7), front), h + 3.5)));
    const th = theta(q), dy = Math.sin(th), dz = Math.cos(th);
    lever.setAttribute("d", poly(hull(bar(MY, B + 4, dy, dz, LL, 1.8))));
    const tip = bar(MY + dy * LL, B + 4 + dz * LL, dy, dz, 6, 3.4);
    knob.setAttribute("d", poly(hull(tip)));
  }
  draw(REST);
  const L = register(stage, (dt) => { const mv = stepS(sp, dt); draw(sp.x); return mv; });
  bag.add(L.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, B);
    if (x < -20 || x > X1 + 24 || y < -30 || y > Y1 + 40) return null;
    return clamp((y + 4) / 50, 0, 1);
  }
  function aim(t) {
    sp.t = t === null ? REST : t;
    const d = lerp(14.1, 22.2, t ?? 0);
    read.textContent = t === null ? "rest" : "size " + Math.max(0, Math.round(((d - 11.63) / 0.8128) * 2) / 2);
    L.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(hit(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "ringstretcher",
  means: "A ring stretcher: the lever pulls toward the pointer and the ring rides up the tapered mandrel to a larger size.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[245, 190], [200, 212], [203, 232], null],
  mount,
});
