/**
 * Drift sight: a bomb-aimer's sight, a round base plate with a turning ring
 * strung with parallel drift wires, and an eyepiece on a bracket looking down
 * through them. The pointer is the line the ground drifts along: the ring
 * turns its wires toward it on a spring. At rest the wires sit a little
 * askew, the centre wire bright. The slider is how quickly the ring follows.
 *
 * The pattern: a continuous aim (a spring on an angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, fit, facing, open, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 44, RR = 37, RW = 32, ZR = 9, REST = rad(24);
const wrapH = (a) => a - Math.PI * Math.round(a / Math.PI);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [-38, 18, 48], [0, 0, 48]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, p = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return put(solid(p), prism(P, front, o, i, z0, z1)); };
  // bracket at the back corner, painted first
  box(-42, 14, -34, 22, 2.5, 1, 4, 46);
  put(solid(g), prism(P, front, circ(RB, 72), circ(RB - 2, 72), 0, 5));
  const ring = solid(g);
  put(ring, prism(P, front, circ(RR, 72), circ(RW + 1, 72), 5, ZR));
  const wires = mk("path", { class: "nf lo" }, g), mid = mk("path", { class: "nf hi" }, g);
  const lug = mk("g", {}, g);
  const lugS = solid(lug);
  // the arm over to the eyepiece, then the eyepiece itself
  const armA = P(-38, 18, 44), armB = P(0, 0, 44);
  mk("path", { class: "nf sil", d: seg(armA, armB) }, g);
  box(-3.5, -3.5, 3.5, 3.5, 3, 1, 24, 40);
  box(-6, -6, 6, 6, 5.5, 1.2, 40, 47);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const c = Math.cos(a), s = Math.sin(a), at = (along, o) => P(along * c - o * s, along * s + o * c, ZR + 0.2);
    let d = "";
    for (let o = -24; o <= 24; o += 8) {
      if (o === 0) continue;
      const h = Math.sqrt(RW * RW - o * o);
      d += seg(at(-h, o), at(h, o));
    }
    wires.setAttribute("d", d);
    mid.setAttribute("d", open([at(-RW, 0), at(RW, 0)]));
    const lx = (RR + 3) * c, ly = (RR + 3) * s, [lo, li] = rings(lx - 3, ly - 3, lx + 3, ly + 3, 2, 0.8);
    put(lugS, prism(P, front, lo, li, 5, ZR + 1));
    if (lx + ly > 0) mid.after(lug); else ring.g.before(lug);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    sp.t = over ? sp.t + wrapH(Math.atan2(p[1], p[0]) - sp.t) : sp.t + wrapH(REST - sp.t);
    ring.sil.classList.toggle("hi", over);
    const deg = Math.round((wrapH(sp.t) * 180) / Math.PI);
    read.textContent = over ? deg + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const w = unproj(C, p[0], p[1], 0), r = Math.hypot(w[0], w[1]);
      over = r > 4 && r < RB + 34;
      retarget(w);
    },
    leave: () => { over = false; retarget(null); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "driftsight",
  means: "A drift sight: the ring of parallel drift wires under the eyepiece turns to line up with the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[267, 181], [140, 215], [210, 250], null],
  mount,
});
