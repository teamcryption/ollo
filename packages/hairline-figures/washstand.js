/**
 * Washstand: a small table on four legs with a low shelf, a basin on its top
 * and a jug beside it. The pointer over the stand tips the jug on its foot
 * towards the basin: the nearer the basin, the further it tips, until it
 * pours and the water in the basin rises. The read-out is what has poured.
 * At rest the jug leans a little, bright. The slider is how quickly it tips.
 *
 * The pattern: a continuous tilt (spring), hit on the stand top's plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 72, Y = 46, TOP = 50, BX = 23, BY = 23, JX = 55, JY = 23, REST = 0.12, MAX = 1.05;
const JUG = [[6, 0], [8, 9], [7.5, 15], [5, 20], [6.5, 24]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-3, -3, 0], [X + 3, Y + 3, 0], [X + 3, -3, 0], [-3, Y + 3, 0], [JX, JY, TOP + 27], [30, JY, TOP + 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(0, 0, 5, 5, 0, TOP - 4, 1.5, 0.8);
  box(X - 5, 0, X, 5, 0, TOP - 4, 1.5, 0.8);
  box(0, Y - 5, 5, Y, 0, TOP - 4, 1.5, 0.8);
  box(6, 6, X - 6, Y - 6, 12, 15, 2, 1);
  box(X - 5, Y - 5, X, Y, 0, TOP - 4, 1.5, 0.8);
  box(-3, -3, X + 3, Y + 3, TOP - 4, TOP, 3, 1.5);
  const disc = (r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + BX, v: q.v + BY }));
  mk("path", { d: poly(hull(ringAt(P, disc(12), TOP).concat(ringAt(P, disc(19), TOP + 10)))), class: "sil" }, g);
  mk("path", { d: poly(ringAt(P, disc(17), TOP + 10)), class: "lo" }, g);
  const water = mk("path", { class: "nf lo" }, g), stream = mk("path", { class: "nf lo" }, g);
  const body = mk("path", { class: "sil hi" }, g), mouth = mk("path", { class: "nf lo" }, g), handle = mk("path", { class: "nf sil" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const a = Math.round(sp.x * 1000) / 1000;
    if (a === last) return;
    last = a;
    const t = a * MAX, c = Math.cos(t), s = Math.sin(t);
    const W = (x, y, z) => { const px = x + 6; return [JX - 6 + px * c - z * s, JY + y, TOP + px * s + z * c]; };
    const T = (x, y, z) => P(...W(x, y, z));
    const pts = [];
    for (const [r, z] of JUG) pts.push(...circ(r, 24).map((q) => T(q.u, q.v, z)));
    pts.push(T(-10, 0, 25.5));
    body.setAttribute("d", poly(hull(pts)));
    mouth.setAttribute("d", poly(circ(6.5, 24).map((q) => T(q.u, q.v, 24))));
    handle.setAttribute("d", open([T(6.5, 0, 21), T(12, 0, 19), T(13, 0, 12), T(8, 0, 7)]));
    const lv = 2 + 5 * a;
    water.setAttribute("d", poly(ringAt(P, disc(11.5 + lv * 0.7, 32), TOP + 2 + lv)));
    const sp0 = W(-10, 0, 25.5);
    stream.setAttribute("d", a > 0.55 ? seg(P(...sp0), P(sp0[0], sp0[1], TOP + 2 + lv)) : "");
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(v) {
    sp.t = v ?? REST;
    read.textContent = v == null ? "rest" : Math.round(clamp((v - 0.5) * 2, 0, 1) * 12) * 50 + " ml";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      aim(x > -15 && x < X + 15 && y > -20 && y < Y + 20 ? clamp((JX + 6 - x) / (JX + 6 - BX), 0.15, 1) : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "washstand",
  means: "A washstand with basin and jug: the pointer tips the jug towards the basin until it pours and the water rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[256, 141], [180, 103], [140, 83], null],
  mount,
});
