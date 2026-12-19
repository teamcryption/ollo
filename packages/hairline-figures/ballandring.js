/**
 * Ball and ring: Gravesande's apparatus, a base with an upright rod, a ring on
 * a short arm, and a brass ball hung on a chain from its handle. The pointer
 * is how far the ball goes: it drops toward the pointer's height on a spring,
 * down into the ring and through it. At rest the ball hangs just above the
 * ring, the ring bright. The slider is how quickly the ball follows.
 *
 * The pattern: a continuous aim (terrain's spring, on one height); the hit is
 * a fixed band round the apparatus, which never moves. The ring is split in
 * two halves so the ball can pass between them.
 */
const {
  Cam, circ, clamp, facing, fit, poly, open, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZR = 46, RO = 12, RI = 9.6, RB = 8, ZTOP = 76, ZLOW = 24, REST = 62, CH = 26;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-36, -24, 0], [24, 24, 0], [24, -24, 0], [-36, 24, 0], [0, 0, ZTOP + CH + 8], [-28, 0, 66]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-36, -24, 24, 24, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  put(solid(g), prism(P, front, circ(2.6, 24).map((q) => ({ ...q, u: q.u - 28 })), null, 5, 66));
  const [ar, ai] = rings(-28, -1.8, -RO + 1, 1.8, 1.2, 0.5);
  put(solid(g), prism(P, front, ar, ai, ZR - 1.5, ZR + 1.5));

  // the ring: a flat band, its far half and near half as separate pieces
  const ph0 = Math.PI / 4;
  const half = (near) => {
    const pts = (r, z) => Array.from({ length: 25 }, (_, i) => { const t = ph0 + (near ? -Math.PI / 2 : Math.PI / 2) + (i / 24) * Math.PI; return P(r * Math.cos(t), r * Math.sin(t), z); });
    const oT = pts(RO, ZR + 1.5), oB = pts(RO, ZR - 1.5), iT = pts(RI, ZR + 1.5), iB = pts(RI, ZR - 1.5);
    const grp = mk("g", {}, g);
    const outline = near ? oB.concat([oT[24]], iT.slice().reverse(), [oT[0]]) : oT.concat([iT[24]], iB.slice().reverse(), [iT[0]]);
    const band = mk("path", { class: "sil", d: poly(outline) }, grp);
    mk("path", { class: "nf lo", d: open(near ? oT : iT) }, grp);
    return { grp, band };
  };
  const far = half(false);
  const ballG = mk("g", {}, g), chain = mk("path", { class: "nf lo" }, ballG), knob = solid(ballG), ball = mk("path", { class: "sil" }, ballG);
  const near = half(true);
  const o0 = P(0, 0, 0), RS = RB * Math.hypot(P(1, 0, 0)[0] - o0[0], P(0, 1, 0)[0] - o0[0]);
  const sphere = (z) => { const c = P(0, 0, z); return poly(Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * Math.PI * 2; return [c[0] + RS * Math.cos(t), c[1] + RS * Math.sin(t)]; })); };

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null, place = "";
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const z = sp.x;
    ball.setAttribute("d", sphere(z));
    chain.setAttribute("d", seg(P(0, 0, z + RB), P(0, 0, z + CH)));
    put(knob, prism(P, front, circ(2.4, 20), circ(1.6, 20), z + CH, z + CH + 7));
    const where = z - RB > ZR + 1.5 ? "above" : z + RB < ZR - 1.5 ? "below" : "in";
    if (where === place) return;
    place = where;
    if (where === "above") near.grp.after(ballG);
    else if (where === "below") far.grp.before(ballG);
    else { far.grp.after(ballG); ballG.after(near.grp); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over == null ? REST : over;
    far.band.classList.toggle("hi", over == null);
    near.band.classList.toggle("hi", over == null);
    ball.classList.toggle("hi", over != null);
    read.textContent = over == null ? "rest" : Math.round((ZTOP - over) * 2) + " mm";
    B.wake();
  }

  const top = P(0, 0, ZTOP)[1], low = P(0, 0, ZLOW)[1], cx = P(0, 0, 0)[0];
  bag.add(pointer(stage, {
    move: (p) => {
      if (Math.abs(p[0] - cx) > 90 || p[1] < top - 70 || p[1] > low + 70) { over = null; retarget(); return; }
      over = clamp(ZTOP - ((p[1] - top) / (low - top)) * (ZTOP - ZLOW), ZLOW, ZTOP);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ballandring",
  means: "A ball-and-ring apparatus: the ball on its chain drops toward the pointer's height, down into the ring and through it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[209, 120], [209, 165], [209, 225], null],
  mount,
});
