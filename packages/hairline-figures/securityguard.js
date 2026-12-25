/**
 * Security desk: a curved guard desk of three bays on one floor slab, a
 * monitor on a post on every bay, and the guard's swivel seat in the curve.
 * The pointer is what the guard wants to watch: every screen turns on its own
 * spring to face it, and the screen nearest it is bright. At rest the screens
 * face the seat, the middle one bright. The slider is how quickly the screens
 * follow (a stiffer or softer spring).
 *
 * The pattern: a continuous aim per part (officechairs); the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RD = 40, DH = 18, ANG = [-172, -135, -98], SEAT = 13;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-62, -62, -4], [34, 34, -4], [34, -62, -4], [-62, 34, -4], [-52, -20, DH + 26], [-20, -52, DH + 26]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-62, -62, 34, 34, 10, 1.8);
  put(solid(g), prism(P, front, sr, si, -4, 0));
  const BODY = rings(-6, -15, 6, 15, 2.5, 1), TOPR = rings(-7.5, -16.5, 7.5, 16.5, 3, 1.2);
  const SCR = rings(-1.2, -10, 1.2, 10, 0.8, 0.5);
  const bays = ANG.map((deg, k) => {
    const a = (deg * Math.PI) / 180, cx = RD * Math.cos(a), cy = RD * Math.sin(a);
    return { k, a, cx, cy, rest: a + Math.PI };
  }).sort((p, q) => p.cx + p.cy - (q.cx + q.cy));
  for (const b of bays) {
    const grp = mk("g", {}, g), T = (r) => turn(r, b.a, b.cx, b.cy);
    put(solid(grp), prism(P, front, T(BODY[0]), T(BODY[1]), 0, DH));
    put(solid(grp), prism(P, front, T(TOPR[0]), T(TOPR[1]), DH, DH + 2));
    put(solid(grp), prism(P, front, disc(b.cx, b.cy, 4, 20), null, DH + 2, DH + 3));
    put(solid(grp), prism(P, front, disc(b.cx, b.cy, 1.2, 12), null, DH + 3, DH + 9));
    b.scr = solid(grp);
    b.sp = spring(b.rest, { k: 100 * value, c: 18 * Math.sqrt(value) });
    b.drawn = NaN;
  }
  // the guard's seat in the curve: star foot, column, seat, and a back turned to us
  const ch = mk("g", {}, g);
  put(solid(ch), prism(P, front, disc(0, 0, 9, 28), disc(0, 0, 7.8, 28), 0, 1.6));
  put(solid(ch), prism(P, front, disc(0, 0, 1.6, 12), null, 1.6, SEAT));
  const T45 = (r) => turn(r, Math.PI / 4, 0, 0);
  const SR = rings(-9, -9, 9, 9, 4, 1.2);
  put(solid(ch), prism(P, front, T45(SR[0]), T45(SR[1]), SEAT, SEAT + 3));
  const BK = rings(9, -8, 12, 8, 1.4, 0.6);
  put(solid(ch), prism(P, front, T45(BK[0]), T45(BK[1]), SEAT + 2, SEAT + 19));

  function draw(b) {
    const a = b.sp.x;
    if (Math.abs(a - b.drawn) < 1e-4) return;
    b.drawn = a;
    const T = (r) => turn(r, a, b.cx, b.cy);
    put(b.scr, prism(P, front, T(SCR[0]), T(SCR[1]), DH + 8, DH + 24));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const b of bays) { if (stepS(b.sp, dt)) m = true; draw(b); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = null, bd = Infinity;
    for (const b of bays) {
      if (over) {
        const d = Math.hypot(over[0] - b.cx, over[1] - b.cy);
        if (d < bd) { bd = d; near = b; }
        const aim = b.rest + clamp(wrap(Math.atan2(over[1] - b.cy, over[0] - b.cx) - b.rest), -1.1, 1.1);
        b.sp.t = aim;
      } else b.sp.t = b.rest;
    }
    for (const b of bays) b.scr.sil.classList.toggle("hi", over ? b === near : b.k === 1);
    const mid = bays.find((b) => b.k === 1);
    read.textContent = over ? Math.round(((mid.sp.t - mid.rest) * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < -70 || y < -70 || x > 44 || y > 44 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const b of bays) { b.sp.k = 100 * v; b.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "securityguard",
  means: "A curved guard desk with three monitors and a seat: every screen turns to face the pointer, and the nearest one lights.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[216, 232], [140, 190], [260, 170], null],
  mount,
});
