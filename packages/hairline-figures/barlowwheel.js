/**
 * Barlow wheel: a toothed star wheel hung on an axle from a post, its lowest
 * teeth dipping into a trough of mercury, a horseshoe magnet lying round the
 * trough on a base. The pointer is the current: moving it right along the
 * figure turns the wheel further through the mercury, on a spring, and the
 * read-out gives the speed. At rest the wheel sits part-turned, bright.
 * The slider is how quickly the wheel follows (a stiffer or softer spring).
 *
 * The pattern: a continuous input on a spring (spotlights); the hit is a
 * fixed screen band across the figure's rest pose.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 20, RI = 13, CZ = 27, TEETH = 10, REST = 0.35, TURN = Math.PI * 0.9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.4);
  fit(C, [[-32, -16, 0], [26, 16, 0], [26, -16, 0], [-32, 16, 0], [0, 0, CZ + R], [-R, 0, CZ], [R, 0, CZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // back to front: base, the magnet's far arm and yoke, the post and axle
  box(-32, -16, 26, 16, 5, 2, 0, 4);
  box(-24, -12, -6, -7, 2, 0.8, 4, 10);
  box(-28, -12, -22, 12, 2, 0.8, 4, 10);
  box(-2.5, -11, 2.5, -6, 1.5, 0.6, 4, CZ + 4);
  mk("path", { class: "nf", d: seg(P(0, -8, CZ), P(0, 1.5, CZ)) }, g);
  // the trough's outline, then the wheel, then the near wall hiding the dipped teeth
  const [to, ti] = rings(-15, -6, 15, 6, 3, 1.6), tp = prism(P, front, to, ti, 4, 13);
  mk("path", { class: "sil", d: tp.sil }, g);
  const far = mk("path", { class: "lo" }, g), near = mk("path", { class: "sil hi" }, g), hub = mk("path", { class: "nf" }, g);
  const wall = rrect(-14.4, 3, 14.4, 5.4, 2, 4);
  mk("path", { class: "fo", d: poly(hull(ringAt(P, wall, 4.4).concat(ringAt(P, wall, 12.4)))) }, g);
  mk("path", { class: "nf lo", d: tp.crease }, g);
  box(-24, 7, -6, 12, 2, 0.8, 4, 10);
  const hubPts = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return P(3 * Math.cos(a), 1.4, CZ + 3 * Math.sin(a)); });
  hub.setAttribute("d", poly(hubPts));

  function star(th, y) {
    const pts = [], rad = [];
    for (let i = 0; i < 2 * TEETH; i++) {
      const a = th + (i * Math.PI) / TEETH, r = i % 2 ? RI : R;
      pts.push([r * Math.cos(a), r * Math.sin(a)]);
      rad.push(i % 2 ? 2 : 1.2);
    }
    return poly(fillet(pts, rad, 3).map(([a, z]) => P(a, y, CZ + z)));
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const t = Math.round(sp.x * 2000) / 2000;
    if (t === last) return;
    last = t;
    const th = -Math.PI / 2 - t * TURN;
    far.setAttribute("d", star(th, -1.2));
    near.setAttribute("d", star(th, 1.2));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: a fixed screen band over the rest pose, read along x
  const L = P(-32, 16, 0)[0], Rr = P(26, -16, 0)[0], top = P(0, 0, CZ + R)[1] - 8, bot = P(26, 16, 0)[1] + 8;
  function set(over) {
    sp.t = over ?? REST;
    read.textContent = over == null ? "rest" : `${Math.round(over * 120)} rpm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => set(sx < L - 10 || sx > Rr + 10 || sy < top || sy > bot ? null : clamp((sx - L) / (Rr - L), 0, 1)),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "barlowwheel",
  means: "A star wheel dipping into mercury between a magnet's poles: moving the pointer along turns it, and the read-out gives its speed.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 190], [207, 120], [290, 215], null],
  mount,
});
