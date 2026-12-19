/**
 * Wicker creel: a woven fishing basket with a latch peg on its front and a
 * hinged lid with a fish hole. The lid swings open on its back hinge as the
 * pointer comes near, wider the nearer it is. At rest it stands a little
 * ajar, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous angle on a spring, hit on the ground plane.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, rrect, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 48, D = 28, H = 30, T = 2.5, MIN = 10, MAX = 105, REST = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.2);
  fit(C, [[-2, -2, 0], [W + 2, D + 2, 0], [W + 2, -2, 0], [-2, D + 2, 0], [0, -10, H + D + 3], [W, -10, H + D + 3], [W, D, H + 8]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, W, D, 7, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, H));
  const vis = run(br, front);
  for (const z of [5, 10, 15, 20, 25]) mk("path", { class: "nf lo", d: open(ringAt(P, vis, z)) }, g);
  mk("path", { class: "nf", d: poly([P(W / 2 - 2, D, H - 9), P(W / 2 + 2, D, H - 9), P(W / 2 + 2, D, H - 4), P(W / 2 - 2, D, H - 4)]) }, g);

  const lid = mk("path", { class: "sil hi" }, g), lcr = mk("path", { class: "nf lo" }, g), hole = mk("path", { class: "nf" }, g);
  const outer = rrect(-1, 0, W + 1, D + 1, 7, 6), inner = rrect(2, 3, W - 2, D - 2, 5, 6);
  const fish = Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return { u: W / 2 + 7 * Math.cos(t), v: D * 0.6 + 4 * Math.sin(t) }; });
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const th = Math.round(sp.x * 10) / 10;
    if (th === last) return;
    last = th;
    const c = Math.cos(rad(th)), s = Math.sin(rad(th));
    const L = (ring, w) => ring.map((q) => P(q.u, q.v * c - w * s, H + q.v * s + w * c));
    lid.setAttribute("d", poly(hull(L(outer, 0).concat(L(outer, T)))));
    const w = -0.612 * s + 0.5 * c > 0 ? T : 0;
    lcr.setAttribute("d", poly(L(inner, w)));
    hole.setAttribute("d", poly(L(fish, w)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(th) {
    sp.t = th ?? REST;
    read.textContent = th == null ? "rest" : Math.round(th) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x - W / 2, y - D / 2);
      aim(d > 110 ? null : lerp(MAX, MIN + 8, clamp((d - 15) / 75, 0, 1)));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "wickercreel",
  means: "A woven fishing creel: its hinged lid with the fish hole swings open wider the nearer the pointer comes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[193, 147], [230, 200], [160, 230], null],
  mount,
});
