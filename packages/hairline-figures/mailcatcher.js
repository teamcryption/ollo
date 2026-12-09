/**
 * Mail bag catcher: a trackside crane, one post on a footing beside the rails,
 * with two braced swing arms that hold a mailbag by its top and its foot. The
 * pointer is where the train will pass: the arms swing out toward it on a
 * spring, carrying the bag, clamped short of folding back on the post. At
 * rest the arms stand half stowed and the bag is bright. The read-out is the
 * swing off square to the track. The slider is how quickly the arms follow.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is on
 * the ground's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, open, prism, proj, rad, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 40, UP = 100, LOW = 44, BT = 93, BB = 52, POST = 112, RAIL = [40, 52];
const SQ = Math.PI / 2, REST = SQ + rad(40), SWING = rad(80);
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  const ext = [[-62, RAIL[1], 0], [62, RAIL[0], 0], [0, 0, POST + 3]];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([(L + 8) * Math.cos(a), (L + 8) * Math.sin(a), BB - 4]); }
  fit(C, ext, 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "nf lo", d: RAIL.map((y) => seg(P(-62, y, 0), P(62, y, 0))).join("") }, g);
  const [fr, fi] = rings(-10, -10, 10, 10, 3, 1);
  put(solid(g), prism(P, front, fr, fi, 0, 4));
  const postG = mk("g", {}, g), armG = mk("g", {}, g);
  const [pr, pi] = rings(-3, -3, 3, 3, 1.5, 0.7), [cr, ci] = rings(-4.5, -4.5, 4.5, 4.5, 2, 0.8);
  put(solid(postG), prism(P, front, pr, pi, 4, POST));
  put(solid(postG), prism(P, front, cr, ci, POST, POST + 3));
  const lowStrap = mk("path", { class: "nf sil" }, armG), lowArm = solid(armG), lowBrace = mk("path", { class: "nf sil" }, armG);
  const sack = solid(armG), belt = mk("path", { class: "nf lo" }, armG);
  const upBrace = mk("path", { class: "nf sil" }, armG), upStrap = mk("path", { class: "nf sil" }, armG), upArm = solid(armG);
  const ARM = rings(2, -1.4, L + 2, 1.4, 0.9, 0.5), BAG = circ(7.5, 32), BAGI = circ(6.3, 32);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, armFirst = null;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const tx = L * Math.cos(a), ty = L * Math.sin(a), at = (f, z) => P(f * tx, f * ty, z);
    const ring = turn(ARM[0], a), inner = turn(ARM[1], a);
    put(lowArm, prism(P, front, ring, inner, LOW, LOW + 3));
    put(upArm, prism(P, front, ring, inner, UP, UP + 3));
    lowBrace.setAttribute("d", seg(at(0.08, LOW - 12), at(0.55, LOW)));
    upBrace.setAttribute("d", seg(at(0.08, UP - 12), at(0.55, UP)));
    lowStrap.setAttribute("d", seg(at(1, LOW + 3), at(1, BB)));
    upStrap.setAttribute("d", seg(at(1, BT), at(1, UP)));
    const b = BAG.map((q) => ({ ...q, u: q.u + tx, v: q.v + ty })), bi = BAGI.map((q) => ({ ...q, u: q.u + tx, v: q.v + ty }));
    put(sack, prism(P, front, b, bi, BB, BT));
    belt.setAttribute("d", open(ringAt(P, run(b, front), (BB + BT) / 2)));
    // the arms are painted in front of the post when they swing toward the viewer
    const first = Math.cos(a) + Math.sin(a) > 0;
    if (first !== armFirst) { armFirst = first; if (first) postG.after(armG); else armG.after(postG); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const over = p && Math.hypot(p[0], p[1]) > 6 && Math.hypot(p[0], p[1]) < L + 50;
    sp.t = over ? SQ + clamp(Math.atan2(p[1], p[0]) - SQ, -SWING, SWING) : REST;
    upArm.sil.classList.toggle("hi", !!over);
    lowArm.sil.classList.toggle("hi", !!over);
    sack.sil.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(((sp.t - SQ) * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => aim(unproj(C, q[0], q[1], 0)),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "mailcatcher",
  means: "A trackside mail crane: its two arms swing out toward the pointer, carrying the hanging mailbag over the rails.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[176, 274], [134, 210], [261, 274], null],
  mount,
});
