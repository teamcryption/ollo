/**
 * Mochi pounder: a wooden tub mortar (usu) holding a mound of rice dough, and
 * a long-handled wooden mallet (kine) whose barrel head strikes with its end
 * face. The pointer's height sets how high the mallet is lifted: it swings
 * about the far end of its handle, and each time it comes down onto the
 * dough a strike is counted. At rest the mallet is poised half way and the
 * dough is bright. The slider is how far the mallet can swing up.
 *
 * The pattern: one continuous value from the pointer's height (a spring).
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, proj, rad, ringAt, run, spring, stepS,
  disposer, mk, pointer, register, solid,
} = HL;

const RF = 18, RT = 22, H = 24, HR = 7, HL2 = 9, LH = 64, A0 = 12, REST = 0.45, MAXA = 60;
const HZ = H + 4 + HL2, PX = LH * Math.cos(rad(A0)), PZ = HZ + LH * Math.sin(rad(A0));
const DOUGH = [[14, -1], [12.5, 2.5], [9, 4.6], [3, 5.6]];
const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];

// the mallet at swing angle f (degrees): d runs from head to grip, n is the head's axis
function pose(f) {
  const a = rad(f), d = [Math.cos(a), 0, Math.sin(a)], n = [-Math.sin(a), 0, Math.cos(a)];
  return { d, n, c: [PX - LH * d[0], 0, PZ - LH * d[2]] };
}
function cap(m, s) {
  const o = add(m.c, m.n, s * HL2), pts = [];
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; pts.push(add(add(o, m.d, HR * Math.cos(a)), [0, 1, 0], HR * Math.sin(a))); }
  return pts;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amax = value;
  const C = Cam(45, 0.5, 2.7);
  const ext = [pose(A0), pose(-MAXA)].flatMap((m) => cap(m, 1).concat(cap(m, -1), [add([PX, 0, PZ], m.d, 8)]));
  fit(C, ext.concat([[-RT, -RT, 0], [RT, RT, 0], [RT, -RT, 0], [-RT, RT, 0]]), 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the usu: a tub wider at the mouth, one carved groove, the bowl's mouth as its crease
  const tub = solid(g);
  tub.sil.setAttribute("d", poly(hull(ringAt(P, circ(RF, 48), 0).concat(ringAt(P, circ(RT, 48), H)))));
  tub.cr.setAttribute("d", poly(ringAt(P, circ(RT - 3, 48), H)));
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(lerp(RF, RT, 0.3), 48), front), H * 0.3)) }, tub.g);
  const dough = mk("path", { class: "sil", d: poly(hull(DOUGH.flatMap(([r, z]) => ringAt(P, circ(r, 28), H + z)))) }, g);

  // the kine: barrel head, then the handle, which is nearer the viewer
  const head = solid(g), handle = mk("path", { class: "sil" }, g);
  let last = NaN;
  function draw(f) {
    if (f === last) return;
    last = f;
    const m = pose(f), top = cap(m, 1).map((p) => P(...p));
    head.sil.setAttribute("d", poly(hull(top.concat(cap(m, -1).map((p) => P(...p))))));
    head.cr.setAttribute("d", poly(top));
    const a = P(...add(m.c, m.d, HR)), b = P(...add([PX, 0, PZ], m.d, 8)), r = 1.8 * C.S, pts = [];
    for (const q of [a, b]) for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; pts.push([q[0] + r * Math.cos(t), q[1] + r * Math.sin(t)]); }
    handle.setAttribute("d", poly(hull(pts)));
  }
  const angle = (t) => lerp(A0, -amax, t);
  const sp = spring(angle(REST));

  const B = register(stage, (dt) => {
    const moving = stepS(sp, dt);
    draw(sp.x);
    return moving;
  });
  bag.add(B.unregister);

  // the hit: a fixed box round the figure; the pointer's height maps to the lift
  const box = ext.concat([[-RT, RT, 0], [RT, -RT, 0], [RT, RT, 0]]).map((p) => P(...p));
  const bx0 = Math.min(...box.map((q) => q[0])) - 8, bx1 = Math.max(...box.map((q) => q[0])) + 8;
  const by0 = Math.min(...box.map((q) => q[1])) - 8, by1 = Math.max(...box.map((q) => q[1])) + 8;
  function lift([sx, sy]) {
    if (sx < bx0 || sx > bx1 || sy < by0 || sy > by1) return -1;
    const up = P(...pose(-amax).c)[1], dn = P(...pose(A0).c)[1];
    return clamp((dn - sy) / (dn - up), 0, 1);
  }

  let strikes = 0, armed = true, act = null;
  function setLift(t) {
    const on = t >= 0;
    if (on && t < 0.1 && armed) { strikes++; armed = false; }
    if (on && t > 0.4) armed = true;
    sp.t = angle(on ? t : REST);
    if (on !== act) { dough.classList.toggle("hi", !on); head.sil.classList.toggle("hi", on); act = on; }
    read.textContent = on ? "strike " + strikes : "rest";
    B.wake();
  }
  setLift(-1);
  bag.add(pointer(stage, { move: (p) => setLift(lift(p)), leave: () => setLift(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amax = v; }, destroy: bag.dispose };
}

hairline({
  name: "mochipounder",
  means: "A mochi tub and long-handled mallet: the mallet lifts to the pointer's height and pounds the dough, counting strikes.",
  rules: [3, 5, 8],
  range: [30, 45, 60],
  tour: [[195, 90], [175, 178], [185, 120], null],
  mount,
});
