/**
 * Ox cart: a plank box on one axle between two big spoked wheels, the long
 * tongue running forward to a yoke with its two bows. The pointer picks a spot
 * along the road and the cart rolls there, the wheels turning as it goes. At
 * rest it stands a little back, the near wheel bright. The slider is how
 * stiffly it rolls.
 *
 * The pattern: a continuous position on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, rrect, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 24, W = 17, T = 2.4, NS = 10, X0 = -16, X1 = 16, REST = -7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[X0 - 27, -W - 3, 0], [X1 + 66, W + 3, 0], [X0 - 27, W + 3, 0], [X1 + 66, -W - 3, 0], [X0, 0, 2 * R], [X1, 0, 2 * R]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = (cx, y, cz, r, n = 36) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(cx + r * Math.cos(t), y, cz + r * Math.sin(t)); });

  function wheelEls() {
    const w = mk("g", {}, g);
    return { sil: mk("path", { class: "sil" }, w), rim: mk("path", { class: "nf lo" }, w), sp: mk("path", { class: "nf" }, w) };
  }
  const far = wheelEls();
  const bed = solid(g), bedIn = mk("path", { class: "nf lo" }, bed.g);
  const tongue = solid(g), yoke = solid(g), bows = mk("path", { class: "nf" }, g);
  const near = wheelEls();
  near.sil.classList.add("hi");

  const x = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function wheel(w, cx, yc, ang) {
    w.sil.setAttribute("d", poly(hull(disc(cx, yc - T, R, R).concat(disc(cx, yc + T, R, R)))));
    w.rim.setAttribute("d", poly(disc(cx, yc + T, R, R - 3.2)) + poly(disc(cx, yc + T, R, 4.5, 16)));
    let d = "";
    for (let k = 0; k < NS; k++) {
      const a = ang + (k / NS) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      d += seg(P(cx + 4.5 * c, yc + T, R + 4.5 * s), P(cx + (R - 3.2) * c, yc + T, R + (R - 3.2) * s));
    }
    w.sp.setAttribute("d", d);
  }

  function draw() {
    const cx = x.x;
    if (cx === last) return;
    last = cx;
    const ang = 0.25 - cx / R;
    wheel(far, cx, -W, ang);
    const [br, bi] = rings(cx - 26, -13, cx + 26, 13, 3, 1.2);
    put(bed, prism(P, front, br, bi, 21, 34));
    bedIn.setAttribute("d", poly(ringAt(P, rrect(cx - 23.5, -10.5, cx + 23.5, 10.5, 2, 4), 34)) + seg(P(cx - 25, 13, 27.5), P(cx + 25, 13, 27.5)));
    const [tr, ti] = rings(cx + 26, -2, cx + 66, 2, 1.6, 0.6);
    put(tongue, prism(P, front, tr, ti, 19, 22));
    const [yr, yi] = rings(cx + 60, -18, cx + 64, 18, 1.8, 0.6);
    put(yoke, prism(P, front, yr, yi, 22, 25.5));
    let b = "";
    for (const yb of [-11, 11]) {
      const pts = [];
      for (let i = 0; i <= 10; i++) { const t = (i / 10) * Math.PI; pts.push(P(cx + 62, yb + 4.5 * Math.cos(t), 22 - 9 * Math.sin(t))); }
      b += open(pts);
    }
    bows.setAttribute("d", b);
    wheel(near, cx, W, ang);
  }

  const B = register(stage, (dt) => { const m = stepS(x, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    x.t = t == null ? REST : t;
    read.textContent = t == null ? "rest" : ((t - X0) / 10).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [wx, wy] = unproj(C, p[0], p[1], 0);
      aim(Math.abs(wy) > 60 || wx < -80 || wx > 110 ? null : clamp(wx - 10, X0, X1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { x.k = 100 * v; x.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "oxcart",
  means: "An ox cart on two big spoked wheels: it rolls along the road to where the pointer is, wheels turning.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[135, 145], [290, 230], [100, 130], null],
  mount,
});
