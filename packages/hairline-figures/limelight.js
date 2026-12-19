/**
 * Limelight: an old stage lamp on a stand, a round foot, a pole and a turning
 * plate, and on it the lamp house: a box with a chimney and its cap on top
 * and a lens tube out of the front. The pointer is where the light should
 * go: the whole hood swings round on the plate to face it, on a spring. At
 * rest it looks off to the left of us, its lens bright. The slider is the
 * spring.
 *
 * The pattern: a continuous aim (office chairs, one part); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HZ = 44, BZ0 = HZ + 3, BZ1 = HZ + 23, LZ = HZ + 13, REST = (112 * Math.PI) / 180;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  const ext = [[0, 0, HZ + 36]];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([26 * Math.cos(a), 26 * Math.sin(a), LZ], [18 * Math.cos(a), 18 * Math.sin(a), 0]); }
  fit(C, ext, 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(18, 48), circ(16.6, 48), 0, 3));
  put(solid(g), prism(P, front, circ(1.8, 16), null, 3, HZ));
  put(solid(g), prism(P, front, circ(6, 32), circ(5, 32), HZ, HZ + 3));

  const barrel = mk("g", {}, g), body = solid(g), chim = solid(g), cap = solid(g);
  const tube = mk("path", { class: "sil" }, barrel), lens = mk("path", { class: "nf hi" }, barrel);
  const [br, bi] = rings(-13, -9, 9, 9, 3, 1.2);
  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, toward = null;

  function ringOn(a, off, r) {
    const d = [Math.cos(a), Math.sin(a)], u = [-d[1], d[0]];
    return Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * Math.PI * 2;
      return P(d[0] * off + r * Math.cos(t) * u[0], d[1] * off + r * Math.cos(t) * u[1], LZ + r * Math.sin(t));
    });
  }
  function draw() {
    const a = Math.round(th.x * 1000) / 1000;
    if (a === last) return;
    last = a;
    put(body, prism(P, front, turn(br, a), turn(bi, a), BZ0, BZ1));
    const cx = -4 * Math.cos(a), cy = -4 * Math.sin(a);
    put(chim, prism(P, front, disc(cx, cy, 3.4), disc(cx, cy, 2.6), BZ1, BZ1 + 10));
    put(cap, prism(P, front, disc(cx, cy, 5.6), disc(cx, cy, 4.6), BZ1 + 10, BZ1 + 12.5));
    const lr = ringOn(a, 22, 6.8);
    tube.setAttribute("d", poly(hull(ringOn(a, 8, 5.6).concat(lr))));
    lens.setAttribute("d", poly(lr));
    const tw = Math.cos(a) + Math.sin(a) > 0;
    if (tw !== toward) { toward = tw; if (tw) cap.g.after(barrel); else body.g.before(barrel); }
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t, on) {
    th.t = th.t + wrap(t - th.t);
    const deg = Math.round((((t * 180) / Math.PI) % 360 + 360) % 360);
    read.textContent = on ? deg + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r > 90 || r < 4) aim(REST, false); else aim(Math.atan2(y, x), true);
    },
    leave: () => aim(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST, false);
  draw();
  return {
    set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "limelight",
  means: "A limelight stage lamp on its stand: the lamp house with its chimney and lens swings round on its plate to face the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[310, 246], [244, 290], [90, 290], null],
  mount,
});
