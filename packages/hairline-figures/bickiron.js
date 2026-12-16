/**
 * Bick iron: a small anvil stake set in a block, a square post carrying a
 * head with a flat heel at one end and a long tapered horn at the other. The
 * pointer is where the horn should point: the head turns on its post to aim
 * the horn there, on a spring. At rest the horn points down to the left and
 * the heel is bright. The slider is how quickly the head follows.
 *
 * The pattern: a continuous aim on a spring (officechairs); the hit is on the
 * ground plane, which never moves. Horn and heel swap paint order as the
 * horn turns toward or away from the viewer.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 40, HZ = 12, HORN = 36, REST = 120;
const rot = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.2);
  const around = Array.from({ length: 12 }, (_, i) => [HORN * Math.cos(i * Math.PI / 6), HORN * Math.sin(i * Math.PI / 6), PZ + HZ]);
  fit(C, [[-17, -17, 0], [17, 17, 0], [17, -17, 0], [-17, 17, 0], ...around], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-17, -17, 17, 17, 4, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 10));
  const [pr, pi] = rings(-4, -4, 4, 4, 1.5, 0.8);
  put(solid(g), prism(P, front, pr, pi, 10, PZ));
  const heel = solid(g), horn = mk("path", { class: "sil" }, g);
  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const a = Math.round(ang.x * 100) / 100;
    if (a === last) return;
    last = a;
    const t = rad(a), dx = Math.cos(t), dy = Math.sin(t), zc = PZ + HZ / 2;
    const [hr, hi] = rings(-14, -6, 7, 6, 2, 1.2);
    put(heel, prism(P, front, rot(hr, t), rot(hi, t), PZ, PZ + HZ));
    const ring = (s, r) => Array.from({ length: 20 }, (_, i) => {
      const w = (i / 20) * Math.PI * 2;
      return P(dx * s - dy * r * Math.cos(w), dy * s + dx * r * Math.cos(w), zc + r * Math.sin(w));
    });
    horn.setAttribute("d", poly(hull(ring(6, 5.6).concat(ring(HORN, 1)))));
    if (dx + dy > 0) heel.g.after(horn); else horn.after(heel.g);
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const want = over === null ? REST : over;
    ang.t = ang.t + ((((want - ang.t) % 360) + 540) % 360) - 180;
    heel.sil.classList.toggle("hi", over === null);
    horn.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : ((Math.round(want) % 360) + 360) % 360 + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > 6 && r < 120 ? (Math.atan2(y, x) * 180) / Math.PI : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "bickiron",
  means: "A bick iron on its block: the head turns on its post so the long horn points toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[330, 180], [100, 220], [250, 290], null],
  mount,
});
