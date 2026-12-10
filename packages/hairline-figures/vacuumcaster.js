/**
 * Vacuum caster: a low cabinet with a round platform on top, a glass bell
 * jar hanging over it and a round vacuum gauge on the cabinet's front. The
 * pointer is how far the cycle has gone: the jar lowers onto the platform
 * and the gauge's needle swings round as the air comes out, on one spring.
 * At rest the jar hangs open and the needle sits a little off its stop,
 * bright. The slider is how quickly they follow (a stiffer or softer spring).
 *
 * The pattern: a continuous press (terrain's spring, on a height and an
 * angle); the hit is on the plane of the cabinet's top, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 70, Y1 = 56, TOP = 26, JX = 30, JY = 26, JR = 18, WALL = 20, DOME = 10, LIFT = 24, GX = 52, GZ = 13, GR = 8, REST = 0.12;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const ang = (t) => Math.PI * (1.25 - 1.5 * t);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[0, 0, 0], [X1, Y1, 0], [X1, 0, 0], [0, Y1, 0], [JX, JY, TOP + 2 + LIFT + WALL + DOME + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, X1, Y1, 6, 1.8);
  const body = solid(g);
  put(body, prism(P, front, br, bi, 0, TOP));
  // the gauge on the front face: a bezel, a few ticks round its sweep, the needle's hub
  const onFace = (a, r) => P(GX + r * Math.cos(a), Y1, GZ + r * Math.sin(a));
  let gd = poly(Array.from({ length: 32 }, (_, i) => onFace((i / 32) * Math.PI * 2, GR)));
  for (let i = 0; i <= 6; i++) gd += seg(onFace(ang(i / 6), GR - 1.2), onFace(ang(i / 6), GR - 2.6));
  mk("path", { class: "nf lo", d: gd + seg(P(8, Y1, 8), P(22, Y1, 8)) }, body.g);
  const needle = mk("path", { class: "nf hi" }, g);
  put(solid(g), prism(P, front, disc(JX, JY, JR + 3), disc(JX, JY, JR + 1.4), TOP, TOP + 2));
  const jar = mk("path", { class: "sil" }, g), lip = mk("path", { class: "nf lo" }, g), knob = mk("path", { class: "nf" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(t) {
    const q = Math.round(t * 500) / 500;
    if (q === last) return;
    last = q;
    const base = TOP + 2 + LIFT * (1 - q), pts = ringAt(P, disc(JX, JY, JR, 36), base);
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); pts.push(...ringAt(P, disc(JX, JY, JR * Math.cos(a), 36), base + WALL + DOME * Math.sin(a))); }
    jar.setAttribute("d", poly(hull(pts)));
    lip.setAttribute("d", poly(ringAt(P, disc(JX, JY, JR, 36), base + WALL)));
    const kz = base + WALL + DOME;
    knob.setAttribute("d", poly(hull(ringAt(P, disc(JX, JY, 2.6, 16), kz - 0.5).concat(ringAt(P, disc(JX, JY, 2.6, 16), kz + 3.5)))));
    needle.setAttribute("d", seg(onFace(ang(q) + Math.PI, 1.6), onFace(ang(q), GR - 1.6)) + poly(Array.from({ length: 12 }, (_, i) => onFace((i / 12) * Math.PI * 2, 1))));
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // lower on screen is further toward the near corner of the cabinet's top
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP);
    if (x < -24 || y < -24 || x > X1 + 30 || y > Y1 + 30) return null;
    return clamp((x + y - 30) / (X1 + Y1 - 30), 0, 1);
  }
  function aim(t) {
    sp.t = t === null ? REST : t;
    read.textContent = t === null ? "rest" : -Math.round(t * 96) + " kPa";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(hit(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "vacuumcaster",
  means: "A vacuum casting machine: the bell jar lowers and the gauge needle swings round as the pointer comes down.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[192, 145], [200, 180], [207, 210], null],
  mount,
});
