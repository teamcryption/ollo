/**
 * Dounce homogenizer: a glass tube with a round bottom and a wide reservoir
 * at its head, a little sample standing in it, and the glass pestle in it:
 * a ball head on a long rod, a knob to hold. The pointer's height is where
 * the head goes: the pestle plunges down the tube and draws back up after
 * it, on a spring, and every pass that reaches the bottom counts a stroke.
 * At rest the pestle is halfway in, its head bright. The slider is the
 * spring's stiffness.
 *
 * The pattern: a continuous plunge (terrain's spring, on one number); the
 * hit reads the pointer's height against the tube's fixed axis.
 */
const {
  Cam, circ, clamp, fit, hull, open, poly, proj, ringAt, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const PROF = [[4, 0], [10, 2], [13.5, 6], [15, 12], [15, 86], [19, 93], [26, 100], [26, 124], [28.5, 126]];
const RH = 13.4, ROD = 3.4, LEN = 84, RK = 9, LO = 15, HI = 64, REST = 42, LIQ = 34;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.02);
  fit(C, [[0, 0, 0], [0, 0, HI + LEN + RK], [28, 28, 126], [-28, -28, 126]], 200, 162);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const side = (r, z) => { const pts = ringAt(P, circ(r, 32), z); let a = pts[0], b = pts[0]; for (const p of pts) { if (p[0] < a[0]) a = p; if (p[0] > b[0]) b = p; } return [a, b]; };
  const frontArc = (r, z) => open(circ(r, 48).filter((q) => q.u + q.v > -0.05).sort((p, q) => Math.atan2(p.v, p.u) - Math.atan2(q.v, q.u)).map((q) => P(q.u, q.v, z)));

  // the glass: outline and the rim's far half, behind the pestle
  const L = PROF.map(([r, z]) => side(r, z)), top = PROF[PROF.length - 1];
  mk("path", { class: "nf sil", d: open(L.map((s) => s[0])) + open(L.map((s) => s[1])) + poly(ringAt(P, circ(top[0], 48), top[1])) + frontArc(4, 0) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(15, 40), LIQ)) }, g);
  // the pestle: rod, then head and knob as rounded balls
  const rod = mk("path", {}, g), head = mk("path", { class: "sil hi" }, g), knob = mk("path", { class: "sil" }, g);
  const headCr = mk("path", { class: "nf lo" }, g), knobCr = mk("path", { class: "nf lo" }, g);
  // the near halves of the glass's rings, in front of the pestle
  mk("path", { class: "nf lo", d: frontArc(15, 86) + frontArc(26, 100) + frontArc(15, LIQ) }, g);
  mk("path", { class: "nf sil", d: frontArc(28.5, 126) }, g);

  function ball(r, zc, squash) {
    const pts = [];
    for (let i = -6; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); pts.push(...ringAt(P, circ(r * Math.cos(a), 28), zc + r * squash * Math.sin(a))); }
    return poly(hull(pts));
  }
  const hz = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, strokes = 0, armed = false, over = false;
  function draw() {
    const z = Math.round(hz.x * 4) / 4;
    if (z === last) return;
    last = z;
    const kz = z + LEN;
    rod.setAttribute("d", poly(hull(ringAt(P, circ(ROD, 16), z).concat(ringAt(P, circ(ROD, 16), kz)))));
    head.setAttribute("d", ball(RH, z, 0.8));
    knob.setAttribute("d", ball(RK, kz, 0.9));
    headCr.setAttribute("d", frontArc(RH - 1.5, z + 2));
    knobCr.setAttribute("d", frontArc(RK - 1.4, kz + 2.5));
  }
  const B = register(stage, (dt) => {
    const m = stepS(hz, dt);
    if (hz.x > LO + 24) armed = true;
    if (armed && hz.x < LO + 3) { armed = false; strokes++; if (over) read.textContent = strokes + " str"; }
    draw();
    return m;
  });
  bag.add(B.unregister);

  const base = P(0, 0, 0), dz = base[1] - P(0, 0, 1)[1];
  function set(z) {
    over = z != null;
    hz.t = over ? z : REST;
    read.textContent = over ? strokes + " str" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const z = (base[1] - sy) / dz;
      set(Math.abs(sx - base[0]) > 70 || z < -12 || z > HI + LEN + 20 ? null : clamp(z, LO, HI));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { hz.k = 100 * v; hz.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "dounce",
  means: "A Dounce homogenizer: the glass pestle plunges down the tube after the pointer, and each pass to the bottom is a stroke.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 271], [200, 60], [200, 290], null],
  mount,
});
