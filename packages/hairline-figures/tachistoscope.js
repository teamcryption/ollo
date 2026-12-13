/**
 * Tachistoscope: the flash-viewing box of the psychology lab, a cabinet with
 * an eyepiece hood on one end, a release button on top, and a hinged shutter
 * over the window on its side. The pointer is the subject's attention: the
 * nearer it comes to the window, the wider the shutter flips open, on a
 * spring, and the read-out gives the exposure. At rest the shutter is ajar
 * and the eyepiece is bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous falloff (terrain's spring, on one angle); the hit
 * is on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const V = [0.61, 0.61, 0.5], REST = 14, MAX = 104, HZ = 31, FL = 24, Y = 22;
const rd = (d) => (d * Math.PI) / 180;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[-30, -22, 0], [30, 22, 0], [-30, 22, 0], [30, -22, 0], [-30, -22, 42], [0, Y + FL + 2, HZ + 6], [46, 0, 13]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-30, -22, 30, 22, 5, 1.6);
  const body = solid(g);
  put(body, prism(P, front, br, bi, 0, 38));
  // the window on the near side, under the shutter
  mk("path", { class: "nf lo", d: poly(rrect(-15, 8, 15, 27, 2.5, 4).map((q) => P(q.u, Y, q.v))) }, body.g);
  put(solid(g), prism(P, front, disc(-14, -9, 3.2), disc(-14, -9, 2.2), 38, 41.5));
  // the eyepiece hood on the near end, tapering to its rim
  const A = rrect(-13, 9, 13, 31, 3, 4), Bq = rrect(-9, 13, 9, 27, 2.5, 4), Bi = rrect(-6.5, 15.5, 6.5, 24.5, 1.5, 4);
  const hood = solid(g);
  put(hood, { sil: poly(hull(A.map((q) => P(30, q.u, q.v)).concat(Bq.map((q) => P(46, q.u, q.v))))), crease: poly(Bq.map((q) => P(46, q.u, q.v))) });
  const eye = mk("path", { class: "nf hi", d: poly(Bi.map((q) => P(46, q.u, q.v))) }, g);
  // the shutter, hinged along the window's top
  const flap = solid(g);
  const tab = flatDot(g, C, 1.2, "dot off");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const b = rd(sp.x);
    if (Math.abs(b - drawn) < 1e-5) return;
    drawn = b;
    const d = [0, Math.sin(b), -Math.cos(b)], n = [0, Math.cos(b), Math.sin(b)];
    const W = (u, v, h) => P(u, Y + 0.6 + d[1] * v + n[1] * h, HZ + d[2] * v + n[2] * h);
    const ring = rrect(-18, 0, 18, FL, 2.5, 4), inner = rrect(-16.5, 1.5, 16.5, FL - 1.5, 1.2, 4);
    put(flap, {
      sil: poly(hull(ring.map((q) => W(q.u, q.v, 0)).concat(ring.map((q) => W(q.u, q.v, 1.6))))),
      crease: poly(inner.map((q) => W(q.u, q.v, 1.6))),
    });
    place(tab, W(0, FL - 3.5, 1.6));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(f) {
    sp.t = f == null ? REST : 6 + f * (MAX - 6);
    flap.sil.classList.toggle("hi", f != null);
    eye.setAttribute("class", f != null ? "nf lo" : "nf hi");
    read.textContent = f != null ? Math.round(10 + f * 490) + " ms" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), dd = Math.hypot(x, y - 40);
      retarget(dd > 105 ? null : clamp(1 - (dd - 8) / 90, 0, 1));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "tachistoscope",
  means: "A tachistoscope: its shutter flips open wider the nearer the pointer comes, and the read-out gives the exposure.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[117, 265], [146, 251], [180, 282], null],
  mount,
});
