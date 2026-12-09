/**
 * Crash tender: an airport fire truck, a long tank body on six wheels behind a
 * low cab, with a foam turret on the cab roof. The pointer is the fire: the
 * turret swings its nozzle to aim at it, on a spring, the foam stream drawn as
 * a dashed arc. At rest the nozzle points ahead, bright. Slider: the spring.
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rad, rings, ringAt, open, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TX = 28, PIV = 36, WR = 8, REST = 15, XW = [-30, -10, 28];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-46, -22, 0], [44, 22, 0], [44, -22, 0], [-46, 22, 0], [-20, 0, 52], [44, 0, 52]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (x, y0, y1) => {
    const ring = (y) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(x + WR * Math.cos(t), y, WR + WR * Math.sin(t)); });
    mk("path", { d: poly(hull(ring(y0).concat(ring(y1)))), class: "sil" }, g);
    const hub = Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return P(x + 3.6 * Math.cos(t), y1, WR + 3.6 * Math.sin(t)); });
    mk("path", { d: poly(hub), class: "nf lo" }, g);
  };
  for (const x of XW) wheel(x, -19, -13);
  const [br, bi] = rings(-44, -13, 17, 13, 4, 1.6);
  put(solid(g), prism(P, front, br, bi, 6, 32));
  mk("path", { d: seg(P(-42, 13, 19), P(15, 13, 19)), class: "nf lo" }, g);
  const [cr, ci] = rings(15, -13, 42, 13, 4, 1.6);
  put(solid(g), prism(P, front, cr, ci, 6, 27));
  const quad = (pts) => poly(pts.map((q) => P(...q)));
  mk("path", { d: quad([[42, -10, 15], [42, 10, 15], [42, 9, 24], [42, -9, 24]]) + quad([[20, 13, 15], [35, 13, 15], [35, 13, 24], [20, 13, 24]]), class: "nf lo" }, g);
  for (const x of XW) wheel(x, 13, 19);
  const at = (r) => circ(r, 24).map((q) => ({ ...q, u: q.u + TX }));
  put(solid(g), prism(P, front, at(5), at(4), 27, 32));
  mk("path", { d: seg(P(TX, 0, 32), P(TX, 0, PIV)), class: "nf" }, g);
  const stream = mk("path", { class: "nf dash" }, g), noz = mk("path", { class: "sil hi" }, g), tip = mk("path", { class: "nf" }, g);
  const yaw = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const v = Math.round(yaw.x * 10) / 10;
    if (v === last) return;
    last = v;
    const a = rad(v), p = 0.22, c = Math.sqrt(1 - p * p), d = [Math.cos(a) * c, Math.sin(a) * c, p];
    let u = [d[1], -d[0], 0]; const un = Math.hypot(...u); u = u.map((x) => x / un);
    const w = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    const o = [TX, 0, PIV];
    const ring = (off, r) => Array.from({ length: 20 }, (_, i) => {
      const t = (i / 20) * Math.PI * 2;
      return P(...[0, 1, 2].map((j) => o[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * w[j])));
    });
    const back = ring(-5, 3.4), fr = ring(15, 1.8);
    noz.setAttribute("d", poly(hull(back.concat(fr))));
    tip.setAttribute("d", poly(fr));
    const arc = [];
    for (let i = 0; i <= 9; i++) { const s = 17 + i * 3; arc.push(P(o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s - 0.012 * (s - 17) * (s - 17))); }
    stream.setAttribute("d", open(arc));
  }

  const B = register(stage, (dt) => { const mv = stepS(yaw, dt); draw(); return mv; });
  bag.add(B.unregister);

  function set(deg) {
    const over = deg != null, t = over ? deg : REST;
    yaw.t = yaw.x + ((((t - yaw.x) % 360) + 540) % 360) - 180;
    tip.classList.toggle("hi", over);
    read.textContent = over ? (((Math.round(t) % 360) + 360) % 360) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], 0), dx = x - TX, r = Math.hypot(dx, y);
      set(r > 160 || r < 2 ? null : (Math.atan2(y, dx) * 180) / Math.PI);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { yaw.k = 100 * v; yaw.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "crashtender",
  means: "An airport crash tender: the foam turret on its cab roof swings its nozzle to aim at the pointer, the fire.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[367, 235], [55, 207], [257, 309], null],
  mount,
});
