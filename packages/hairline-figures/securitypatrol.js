/**
 * Security patrol car: a hatchback on a strip of car park, four wheels, a
 * tapered cabin, a light bar on the roof and a pillar spotlight on the near
 * side. The pointer is where the guard wants to look: the spotlight turns on
 * a spring to aim at it, and its pool of light follows on the tarmac. At rest
 * the lamp points ahead-left and the light bar is bright. The slider is how
 * quickly the lamp follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (spotlights); the hit is on the ground plane,
 * which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LAMP = [14, 13.5, 25], REST = [44, 26], LEN = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-64, -42, -3], [64, 46, -3], [64, -42, -3], [-64, 46, -3], [0, 0, 31]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [gr, gi] = rings(-64, -42, 64, 46, 10, 1.8);
  put(solid(g), prism(P, front, gr, gi, -3, 0));
  mk("path", { class: "nf lo", d: seg(P(-56, 34, 0), P(56, 34, 0)) + seg(P(-56, -34, 0), P(56, -34, 0)) }, g);
  const pool = mk("path", { class: "dash nf" }, g);
  const wheel = (x, y, dy) => {
    const circle = (yy, r) => Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(x + r * Math.cos(t), yy, 6.5 + r * Math.sin(t)); });
    mk("path", { class: "sil", d: poly(hull(circle(y, 6.5).concat(circle(y + dy, 6.5)))) }, g);
    mk("path", { class: "nf lo", d: poly(circle(y + dy, 3.2)) }, g);
  };
  wheel(-21, -13, -3); wheel(21, -13, -3);
  // body, then the tapered cabin, then the roof bar
  const [br, bi] = rings(-34, -14, 34, 14, 7, 1.6);
  put(solid(g), prism(P, front, br, bi, 4, 16));
  mk("path", { class: "nf lo", d: seg(P(34, -8, 12), P(34, 8, 12)) + seg(P(-6, 14, 6), P(-6, 14, 15)) }, g);
  const foot = rrect(-18, -13, 16, 13, 5, 6), top = rrect(-11, -10.5, 7, 10.5, 4, 6), inner = rrect(-10, -9.5, 6, 9.5, 3, 6);
  const cab = solid(g);
  put(cab, { sil: poly(hull(ringAt(P, foot, 16).concat(ringAt(P, top, 27)))), crease: open(ringAt(P, run(inner, front), 27)) });
  mk("path", { class: "nf lo", d: open([P(16, -12, 16.5), P(7, -10, 26.5), P(7, 10, 26.5), P(16, 12, 16.5)]) + seg(P(-3, 13, 16.5), P(-1, 10.5, 26.5)) }, g);
  const [lr, li] = rings(-5, -9, 1, 9, 1.6, 0.6);
  const bar = solid(g);
  put(bar, prism(P, front, lr, li, 27, 30.5));
  wheel(-21, 13, 3); wheel(21, 13, 3);
  // the pillar lamp: a short arm and a flared can
  mk("path", { class: "nf sil", d: seg(P(LAMP[0] - 2, LAMP[1] - 1.5, 21), P(LAMP[0], LAMP[1], LAMP[2])) }, g);
  const body = mk("path", { class: "sil" }, g), lens = mk("path", { class: "nf" }, g);
  const sx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), sy = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let key = "", over = null;

  function draw() {
    const k = sx.x.toFixed(2) + "," + sy.x.toFixed(2);
    if (k === key) return;
    key = k;
    const d0 = [sx.x - LAMP[0], sy.x - LAMP[1], -LAMP[2]], n = Math.hypot(...d0), d = d0.map((v) => v / n), z = [0, 0, 1];
    let u = [d[1] * z[2] - d[2] * z[1], d[2] * z[0] - d[0] * z[2], d[0] * z[1] - d[1] * z[0]];
    const un = Math.hypot(...u) || 1; u = u.map((v) => v / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    const ring = (off, r) => Array.from({ length: 20 }, (_, i) => {
      const t = (i / 20) * Math.PI * 2, q = (j) => LAMP[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
    const lr2 = ring(LEN / 2, 4.6);
    body.setAttribute("d", poly(hull(ring(-LEN / 2, 2.8).concat(lr2))));
    lens.setAttribute("d", poly(lr2));
    pool.setAttribute("d", poly(circ(16, 48).map((q) => P(sx.x + q.u, sy.x + q.v, 0.2))));
  }

  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(sy, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    sx.t = x; sy.t = y;
    body.classList.toggle("hi", !!over);
    bar.sil.classList.toggle("hi", !over);
    const deg = Math.round((Math.atan2(y - LAMP[1], x - LAMP[0]) * 180) / Math.PI);
    read.textContent = over ? deg + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < -80 || y < -60 || x > 80 || y > 64 ? null : [clamp(x, -46, 46), clamp(y, -24, 28)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sx.k = sy.k = 100 * v; sx.c = sy.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "securitypatrol",
  means: "A security patrol car with a roof light bar: its pillar spotlight turns to aim where the pointer is, and the pool follows.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[92, 151], [232, 246], [320, 190], null],
  mount,
});
