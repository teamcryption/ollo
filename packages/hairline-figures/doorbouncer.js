/**
 * Baby door bouncer: a doorway, a clamp on its lintel, a coiled spring strap
 * hanging from the clamp to a ring, and four straps from the ring to a round
 * fabric seat. The pointer's height pulls the seat down; it follows on an
 * underdamped spring, so it bounces before it settles, and the coil stretches
 * with it. At rest the seat hangs a little low and the clamp is bright. The
 * slider is how far the pointer travels for a full stretch.
 *
 * The pattern: a continuous input driving one part (airpump); the damping is
 * lowered on purpose, because a bounce is the object's whole gesture.
 */
const {
  Cam, clamp, circ, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 42, TOP = 132, CZ = 122, REST = 0.25, SR = 16, COILS = 9;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let span = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-6, -W - 6, 0], [6, W + 6, 0], [-6, -W - 6, TOP + 8], [6, W + 6, TOP + 8], [0, 0, 20]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-7, -W - 7, 7, W + 7, 2, 0.8);
  put(solid(g), prism(P, front, sr, si, 0, 2));
  for (const y of [-W, W]) { const [r, i] = rings(-5, y - 3.5, 5, y + 3.5, 2, 1); put(solid(g), prism(P, front, r, i, 2, TOP)); }
  const cl = solid(g), [cr, ci] = rings(-6, -5, 6, 5, 2, 1);
  put(cl, prism(P, front, cr, ci, CZ, TOP));
  const [lr, li] = rings(-6, -W - 5, 6, W + 5, 2.5, 1.2);
  put(solid(g), prism(P, front, lr, li, TOP, TOP + 8));
  const coil = mk("path", { class: "nf" }, g), ring = mk("path", { class: "nf" }, g);
  const straps = mk("path", { class: "nf lo" }, g), seat = solid(g), hole = mk("path", { class: "nf lo" }, g);
  const s = spring(REST, { k: 100, c: 6 });
  let last = NaN;

  function draw() {
    const v = Math.round(s.x * 500) / 500;
    if (v === last) return;
    last = v;
    const rz = CZ - 16 - 38 * v, sz = rz - 30, pts = [];
    for (let i = 0; i <= COILS * 8; i++) { const t = (i / 8) * Math.PI * 2; pts.push(P(3.2 * Math.cos(t), 3.2 * Math.sin(t), CZ - ((CZ - rz - 3) * i) / (COILS * 8))); }
    coil.setAttribute("d", open(pts));
    ring.setAttribute("d", poly(ringAt(P, disc(0, 0, 3.5, 20), rz)));
    const ang = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
    straps.setAttribute("d", ang.map((a) => seg(P(0, 0, rz), P(SR * Math.cos(a), SR * Math.sin(a), sz))).join(""));
    const bowl = [];
    for (const [r, z] of [[SR, 0], [SR - 1.5, -7], [SR - 4, -13], [SR - 9, -16]]) bowl.push(...ringAt(P, disc(0, 0, r, 40), sz + z));
    seat.sil.setAttribute("d", poly(hull(bowl)));
    seat.cr.setAttribute("d", open(ringAt(P, run(disc(0, 0, SR - 1.2, 40), front), sz - 1)));
    hole.setAttribute("d", poly(ringAt(P, disc(0, 0, SR - 4, 36), sz)));
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);
  const Y0 = P(0, 0, CZ - 30)[1];

  function aim(on, sy) {
    s.t = on ? clamp((sy - Y0) / span, 0, 1) : REST;
    seat.sil.classList.toggle("hi", on);
    cl.sil.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(lerp(4, 40, s.t)) + " cm" : "rest";
    B.wake();
  }
  aim(false, 0);
  bag.add(pointer(stage, { move: ([, sy]) => aim(true, sy), leave: () => aim(false, 0) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { span = v; }, destroy: bag.dispose };
}

hairline({
  name: "doorbouncer",
  means: "A baby door bouncer: the pointer's height pulls the seat down on its coiled strap, and it bounces before it settles.",
  rules: [1, 3, 5, 8],
  range: [60, 100, 140],
  tour: [[200, 180], [200, 270], [200, 110], null],
  mount,
});
