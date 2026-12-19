/**
 * Lacrosse stick: a long shaft with its butt on the ground and a head at the
 * top, the flared plastic frame with its sidewall, a strung pocket and a ball
 * cradled in it. The pointer is the target: the stick swings round to face
 * it and, the nearer it is, the higher it flicks the head while the ball rolls
 * up the pocket to the lip. The read-out gives the shaft's angle. At rest the
 * stick leans low with the ball deep in the pocket, the frame bright.
 * The slider is how quickly the stick follows (a stiffer or softer spring).
 *
 * The pattern: three continuous values on springs (swing, lift, roll), from
 * the pointer on a fixed plane at the head's height, which never moves.
 */
const {
  clamp, fit, fillet, hull, lerp, open, poly, proj, rad, unproj, Cam, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const sub = (a, b) => a.map((v, i) => v - b[i]);
const norm = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (...vs) => vs.reduce((a, b) => a.map((x, i) => x + b[i]));
const mul = (a, k) => a.map((x) => x * k);
function tube(P, a, b, r, n = 20) {
  const d = norm(sub(b, a));
  let u = cross(d, [0, 0, 1]); if (Math.hypot(...u) < 1e-3) u = [1, 0, 0]; u = norm(u);
  const v = cross(u, d);
  const ring = (c) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...c.map((x, j) => x + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  return poly(hull(ring(a).concat(ring(b))));
}

const BUTT = [-30, 30, 0], SH = 46, PS0 = 34, PS1 = 56, YAW0 = -45, SWING = 25, RB = 4.8, HZ = 40, R = 75, K = 1.5;
const SIDE = [[0, 2.4], [6, 4.8], [14, 7.6], [22, 9.2], [27, 8.4], [30.5, 5], [32, 0]].map(([a, w]) => [a * K, w * K]);
const OUT = SIDE.concat(SIDE.slice(0, -1).reverse().map(([a, w]) => [a, -w]));
const wid = (a) => { for (let i = 1; i < SIDE.length; i++) if (a <= SIDE[i][0]) { const [a0, w0] = SIDE[i - 1], [a1, w1] = SIDE[i]; return lerp(w0, w1, (a - a0) / (a1 - a0)); } return 0; };
const sag = (a) => 8 * Math.sin(Math.PI * clamp((a - 1.5) / 43, 0, 1));

function frame(ps, yw) {
  const p = rad(ps), y = rad(yw);
  const d = [Math.cos(p) * Math.cos(y), Math.cos(p) * Math.sin(y), Math.sin(p)], v = [0.61, 0.61, 0.5];
  // the head's face is turned to the viewer: n is the view direction, square to the shaft
  const vd = v[0] * d[0] + v[1] * d[1] + v[2] * d[2], n = norm(sub(v, mul(d, vd)));
  return { d, s: cross(n, d), n, o: add(BUTT, mul(d, SH)) };
}
const at = (F, a, w, h) => add(F.o, mul(F.d, a), mul(F.s, w), mul(F.n, h));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  const ext = [BUTT];
  for (const ps of [PS0, PS1]) for (const yw of [YAW0 - SWING, YAW0, YAW0 + SWING]) { const F = frame(ps, yw); ext.push(at(F, 48, 0, 0), at(F, 33, 14, 0), at(F, 33, -14, 0), at(F, 22, 0, -8)); }
  fit(C, ext, 200, 166);
  const P = proj(C);
  const H0 = at(frame(PS0, YAW0), 24, 0, 0);
  const g = mk("g", {}, svg);
  const shaft = mk("path", { class: "sil" }, g), butt = mk("path", { class: "sil" }, g);
  const wall = mk("path", { class: "nf lo" }, g), net = mk("path", { class: "nf lo" }, g);
  const rim = mk("path", { class: "nf sil" }, g), ball = mk("path", { class: "sil" }, g);
  const opts = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const sy = spring(YAW0, opts), sp = spring(PS0, opts), sb = spring(15, opts), all = [sy, sp, sb];
  let key = "", over = false;

  function draw() {
    const k = sy.x.toFixed(2) + "," + sp.x.toFixed(2) + "," + sb.x.toFixed(2);
    if (k === key) return;
    key = k;
    const F = frame(sp.x, sy.x);
    shaft.setAttribute("d", tube(P, BUTT, at(F, 1, 0, 0), 1.7));
    butt.setAttribute("d", tube(P, BUTT, add(BUTT, mul(F.d, 4)), 2.5));
    const ring = (h) => { const q = OUT.map(([a, w]) => P(...at(F, a, w, h))); return poly(fillet(q, q.map(() => 2))); };
    wall.setAttribute("d", ring(-2.6));
    rim.setAttribute("d", ring(0));
    let nd = "";
    for (const f of [-0.6, 0, 0.6]) { const pts = []; for (let a = 1.5; a <= 44; a += 2.5) pts.push(P(...at(F, a, f * wid(a), -sag(a)))); nd += open(pts); }
    for (const a of [13, 24, 35]) { const pts = []; for (let f = -1; f <= 1.001; f += 0.25) pts.push(P(...at(F, a, f * wid(a) * 0.95, -sag(a) * (1 - f * f * 0.7)))); nd += open(pts); }
    net.setAttribute("d", nd);
    const c = P(...at(F, sb.x, 0, -sag(sb.x) + RB)), r = RB * C.S;
    ball.setAttribute("d", poly(Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; })));
  }
  const B = register(stage, (dt) => { let m = false; for (const s of all) if (stepS(s, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    rim.classList.toggle("hi", !over);
    ball.classList.toggle("hi", over);
    read.textContent = over ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], HZ), dist = Math.hypot(x - H0[0], y - H0[1]);
      over = dist < R;
      const t = over ? clamp((R - dist) / (R * 0.6), 0, 1) : 0;
      const aim = (Math.atan2(y - BUTT[1], x - BUTT[0]) * 180) / Math.PI;
      sy.t = over ? YAW0 + clamp(aim - YAW0, -SWING, SWING) : YAW0;
      sp.t = lerp(PS0, PS1, t);
      sb.t = lerp(15, 38, t);
      retarget();
    },
    leave: () => { over = false; sy.t = YAW0; sp.t = PS0; sb.t = 15; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return {
    set: (v) => { for (const s of all) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "lacrossestick",
  means: "A lacrosse stick: it swings to face the pointer and flicks its head up, rolling the ball to the lip of the pocket.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[205, 150], [255, 178], [270, 215], null],
  mount,
});
