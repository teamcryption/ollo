/**
 * Gold leaf electroscope: a glass jar on a wooden base, a stopper in its
 * mouth, a brass rod through it with a ball on top and two gold leaves
 * hanging from its foot inside the jar. As the pointer nears the ball, the
 * charge rises and the leaves spread apart on a spring. At rest they hang
 * a little open, bright. The slider is how far they can spread.
 *
 * The pattern: one object answering how near the pointer is (spring); the
 * hit is the rest pose's screen centre, which never moves.
 */
const {
  Cam, clamp, fit, facing, fillet, poly, prism, proj, rings, seg, circ,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const RJ = 22, ZJ0 = 8, ZJ1 = 70, ZB = 92, LZ = 44, LL = 22, REST = 0.14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0], [0, 0, ZB + 7]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-30, -30, 30, 30, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, ZJ0));
  // the jar is glass: its outline only, so the leaves read through it
  mk("path", { class: "nf sil", d: prism(P, front, circ(RJ, 56), null, ZJ0, ZJ1).sil }, g);
  mk("path", { class: "nf lo", d: poly(circ(RJ - 2, 56).map((q) => P(q.u, q.v, ZJ1))) }, g);
  // the rod down into the jar, the hinge plate at its foot, the leaves
  mk("path", { class: "nf sil", d: seg(P(0, 0, ZJ1), P(0, 0, LZ - 2)) }, g);
  const u = [Math.SQRT1_2, -Math.SQRT1_2];
  const leaves = [mk("path", { class: "nf hi" }, g), mk("path", { class: "nf hi" }, g)];
  put(solid(g), prism(P, front, circ(9, 32), circ(7.6, 32), ZJ1 - 2, ZJ1 + 6));
  mk("path", { class: "nf sil", d: seg(P(0, 0, ZJ1 + 6), P(0, 0, ZB - 6)) }, g);
  const c = P(0, 0, ZB), rr = Math.hypot(...[0, 1].map((i) => P(0, 0, ZB + 7)[i] - c[i]));
  mk("path", { class: "sil", d: poly(Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return [c[0] + rr * Math.cos(t), c[1] + rr * Math.sin(t)]; })) }, g);
  mk("path", { class: "nf lo", d: poly(Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return [c[0] - rr * 0.35 + rr * 0.22 * Math.cos(t), c[1] - rr * 0.35 + rr * 0.22 * Math.sin(t)]; })) }, g);

  const sp = spring(REST), Q = P(0, 0, 60);
  let last = NaN;
  function leaf(s, a) {
    const d = [s * Math.sin(a), -Math.cos(a)], w = [Math.cos(a) * s, Math.sin(a)];
    const pt = (t, o) => { const h = t * d[0] + o * w[0], z = LZ + t * d[1] + o * w[1]; return P(h * u[0], h * u[1], z); };
    return poly(fillet([pt(0, -1.6), pt(LL, -2.4), pt(LL, 2.4), pt(0, 1.6)], [0.4, 1.2, 1.2, 0.4]));
  }
  function draw() {
    const a = Math.round(sp.x * 1000) / 1000;
    if (a === last) return;
    last = a;
    leaves[0].setAttribute("d", leaf(-1, a));
    leaves[1].setAttribute("d", leaf(1, a));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(pt) {
    const d = pt ? Math.hypot(pt[0] - Q[0], pt[1] - Q[1]) : Infinity, on = d < 180;
    const f = on ? 1 - clamp((d - 20) / 150, 0, 1) : 0;
    sp.t = REST + f * reach * 0.9;
    read.textContent = on ? Math.round((sp.t * 2 * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "electroscope",
  means: "A gold leaf electroscope: as the pointer nears the ball, the charge builds and the two gold leaves spread apart.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.75, 1],
  tour: [[200, 64], [200, 124], [200, 180], null],
  mount,
});
