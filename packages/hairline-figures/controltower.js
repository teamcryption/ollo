/**
 * Control tower: an airport tower on its terminal block, a round shaft, a cab
 * whose glass leans outward, a roof with a mast, and the signal light gun the
 * controller aims at an aircraft. The pointer is the aircraft: the light gun
 * swivels to face it, on a spring. At rest it points down the runway, bright.
 * The slider is the spring.
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rad, rings, ringAt, run, open, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BASE = 14, SH = 78, CT = 94, RT = 97, PIV = 104, REST = 60;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-36, -36, 0], [36, 36, 0], [36, -36, 0], [-36, 36, 0], [0, 0, 120]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-36, -36, 36, 36, 5, 2);
  put(solid(g), prism(P, front, br, bi, 0, BASE));
  put(solid(g), prism(P, front, circ(9, 32), circ(7.6, 32), BASE, SH));
  // the cab: glass leaning outward, a sill line and mullions
  const foot = circ(12, 32), top = circ(17, 32), inner = circ(15.6, 32);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, SH).concat(ringAt(P, top, CT)))), crease: open(ringAt(P, run(inner, front), CT)) });
  let m = open(ringAt(P, run(circ(12.6, 32), front), SH + 3));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8, cx = Math.cos(a), cy = Math.sin(a);
    if (cx + cy > 0.25) m += seg(P(12.4 * cx, 12.4 * cy, SH + 3), P(16.8 * cx, 16.8 * cy, CT - 0.5));
  }
  mk("path", { d: m, class: "nf lo" }, g);
  put(solid(g), prism(P, front, circ(19, 40), circ(17.4, 40), CT, RT));
  mk("path", { d: seg(P(-10, -10, RT), P(-10, -10, 120)) + seg(P(-10, -10, 112), P(-14, -6, 112)), class: "nf" }, g);
  mk("path", { d: seg(P(0, 0, RT), P(0, 0, PIV)), class: "nf" }, g);
  const beam = mk("path", { class: "nf dash" }, g);
  const gun = mk("path", { class: "sil" }, g), lens = mk("path", { class: "nf" }, g);
  const yaw = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, aim = REST;

  function draw() {
    const v = Math.round(yaw.x * 10) / 10;
    if (v === last) return;
    last = v;
    const a = rad(v), p = -0.28, c = Math.sqrt(1 - p * p), d = [Math.cos(a) * c, Math.sin(a) * c, p];
    let u = [d[1], -d[0], 0]; const un = Math.hypot(...u); u = u.map((x) => x / un);
    const w = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    const ring = (off, r) => Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * Math.PI * 2;
      return P(...[0, 1, 2].map((j) => [0, 0, PIV][j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * w[j])));
    });
    const back = ring(-8, 3.4), fr = ring(10, 5);
    beam.setAttribute("d", seg(P(d[0] * 12, d[1] * 12, PIV + d[2] * 12), P(d[0] * 70, d[1] * 70, PIV + d[2] * 70)));
    if (d[0] + d[1] < 0) g.prepend(beam); else gun.before(beam);
    gun.setAttribute("d", poly(hull(back.concat(fr))));
    lens.setAttribute("d", poly(fr));
  }

  const B = register(stage, (dt) => { const mv = stepS(yaw, dt); draw(); return mv; });
  bag.add(B.unregister);

  function set(deg) {
    const over = deg != null;
    const t = over ? deg : REST;
    yaw.t = yaw.x + ((((t - yaw.x) % 360) + 540) % 360) - 180;
    aim = t;
    gun.classList.toggle("hi", true);
    lens.classList.toggle("hi", over);
    read.textContent = over ? ((Math.round(aim) % 360) + 360) % 360 + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], 0), r = Math.hypot(x, y);
      set(r > 150 || r < 2 ? null : (Math.atan2(y, x) * 180) / Math.PI);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { yaw.k = 100 * v; yaw.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "controltower",
  means: "An airport control tower: the signal light gun on its cab swivels to aim at the pointer, the aircraft.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[301, 252], [70, 252], [214, 310], null],
  mount,
});
