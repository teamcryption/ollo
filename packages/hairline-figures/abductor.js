/**
 * Hip abductor: a gym machine with a base rail, a weight-stack tower, a tall
 * backrest, a seat, and two swing arms ending in upright knee pads. The
 * pointer is how wide to push: both pads swing apart on their pivots, on a
 * spring, as far as the pointer sits from the seat's centre line, and the pad
 * on the pointer's side is bright. At rest the pads stand nearly closed, the
 * seat bright. The slider is the spring's stiffness.
 *
 * The pattern: a continuous angle on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 14, PY = 4, MAXA = 42, REST = 8;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a, cx, cy, m) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => {
    const v = q.v * m, nv = q.nv * m;
    return { u: cx + q.u * c - v * s, v: cy + q.u * s + v * c, nu: q.nu * c - nv * s, nv: q.nu * s + nv * c };
  });
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-44, -14, 0], [50, 14, 0], [-44, 14, 0], [50, -14, 0], [-34, 0, 92], [44, 30, 0], [44, -30, 0]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };
  box(-44, -11, 50, 11, 4, 1.4, 0, 5);
  box(-42, -10, -28, 10, 2.5, 1, 5, 92);
  mk("path", { class: "nf lo", d: [20, 28, 36, 44, 52, 60].map((z) => seg(P(-28, -9, z), P(-28, 9, z))).join("") }, g);
  mk("path", { class: "nf sil", d: seg(P(-26, 0, 70), P(-17, 0, 70)) }, g);
  box(-19, -12, -14, 12, 2.2, 0.9, 30, 76);
  put(solid(g), prism(P, front, disc(0, 0, 3), null, 5, 27));
  const seat = box(-13, -13, 13, 13, 4.5, 1.4, 27, 32);
  mk("path", { class: "nf sil", d: seg(P(-4, -13, 30), P(-4, -19, 30)) + seg(P(-4, 13, 30), P(-4, 19, 30)) }, g);
  // the arms: local to their pivot, along +x, outward is +y
  const ARM = rings(0, -1.6, 26, 1.6, 0.8, 0.4), PAD = rings(14, 7, 30, 11, 1.8, 0.7), POST = rings(20, 1, 23, 8, 0.6, 0.3);
  const side = (m) => ({ m, g: mk("g", {}, g) });
  const L = side(-1), R = side(1);
  for (const s of [L, R]) { s.arm = solid(s.g); s.post = solid(s.g); s.pad = solid(s.g); }
  const sp = spring((REST * Math.PI) / 180, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    for (const s of [L, R]) {
      const T = (r) => turn(r, a * s.m, PX, PY * s.m, s.m);
      put(s.arm, prism(P, front, T(ARM[0]), T(ARM[1]), 26, 29));
      put(s.post, prism(P, front, T(POST[0]), T(POST[1]), 26, 30));
      put(s.pad, prism(P, front, T(PAD[0]), T(PAD[1]), 20, 46));
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(deg, m) {
    sp.t = ((deg ?? REST) * Math.PI) / 180;
    seat.sil.classList.toggle("hi", deg == null);
    L.pad.sil.classList.toggle("hi", deg != null && m < 0);
    R.pad.sil.classList.toggle("hi", deg != null && m > 0);
    read.textContent = deg == null ? "rest" : `${Math.round(deg * 2)}°`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x < -50 || x > 90 || Math.abs(y) > 80) return aim(null);
      aim(clamp((Math.abs(y) - 8) / 34, 0, 1) * MAXA, y < 0 ? -1 : 1);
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
  name: "abductor",
  means: "A hip abductor machine: its two knee pads swing apart as the pointer moves out from the seat; the pad on that side is bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 210], [260, 200], [180, 180], null],
  mount,
});
