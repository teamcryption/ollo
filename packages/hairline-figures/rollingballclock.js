/**
 * Rolling ball clock: a long tray with a zigzag track cut in it, balanced on
 * a pivot between two posts on a plinth, and one steel ball in the track.
 * The pointer's x tilts the tray toward it on a spring, and the ball rolls
 * down the zigzag to the low end. Leaving lets the tray settle to a slight
 * tilt. The ball is the bright mark. The slider is the steepest tilt.
 *
 * The pattern: one part answering a continuous input (aim), a second
 * following it.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rad, rings, rrect, run, seg,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const H = 34, TX = 46, TY = 15, REST = -3, BR = 2.6, ZIG = 10;
const zig = Array.from({ length: ZIG + 1 }, (_, k) => [-TX + 5 + (k * (2 * TX - 10)) / ZIG, k % 2 ? 10 : -10]);

function mount({ stage, svg, read }, value) {
  let amp = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-TX - 2, -24, 0], [TX + 2, 24, 0], [-TX - 2, 24, 0], [TX + 2, -24, 0], [-TX, -TY, H + 14], [TX, TY, H + 14], [-TX, TY, H - 12], [TX, -TY, H - 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const o = P(0, 0, 0), sR = Math.hypot(P(1, -1, 0)[0] - o[0], P(1, -1, 0)[1] - o[1]) / Math.SQRT2;
  const g = mk("g", {}, svg);
  let [r, i] = rings(-TX - 2, -22, TX + 2, 22, 4, 1.6);
  put(solid(g), prism(P, front, r, i, 0, 6));
  [r, i] = rings(-3, -22, 3, -18, 1.2, 0.6);
  put(solid(g), prism(P, front, r, i, 6, H + 2));
  const tray = solid(g), track = mk("path", { class: "nf lo" }, g), ball = mk("path", { class: "sil hi" }, g);
  mk("path", { class: "nf lo", d: seg(P(0, -18, H), P(0, 18, H)) }, g);
  [r, i] = rings(-3, 18, 3, 22, 1.2, 0.6);
  put(solid(g), prism(P, front, r, i, 6, H + 2));
  const foot = rrect(-TX, -TY, TX, TY, 3, 4), inner = rrect(-TX + 1.4, -TY + 1.4, TX - 1.4, TY - 1.4, 1.6, 4);

  const th = spring(REST), s = spring(0.5 - REST / 30);
  let last = "";
  function draw() {
    const key = th.x.toFixed(3) + "," + s.x.toFixed(4);
    if (key === last) return;
    last = key;
    const sn = Math.sin(rad(th.x)), cs = Math.cos(rad(th.x));
    const T = (x, y, z) => P(x * cs, y, H + x * sn + z * cs);
    const ringT = (rg, z) => rg.map((q) => T(q.u, q.v, z));
    tray.sil.setAttribute("d", poly(hull(ringT(foot, 0).concat(ringT(foot, 3)))));
    tray.cr.setAttribute("d", open(ringT(run(inner, front), 3)));
    track.setAttribute("d", open(zig.map(([x, y]) => T(x, y, 3.05))));
    const f = clamp(s.x, 0, 1) * ZIG, k = Math.min(ZIG - 1, Math.floor(f)), u = f - k;
    const bx = zig[k][0] + (zig[k + 1][0] - zig[k][0]) * u, by = zig[k][1] + (zig[k + 1][1] - zig[k][1]) * u;
    const c = T(bx, by, 3 + BR);
    ball.setAttribute("d", poly(Array.from({ length: 24 }, (_, j) => { const t = (j / 24) * Math.PI * 2; return [c[0] + BR * sR * Math.cos(t), c[1] + BR * sR * Math.sin(t)]; })));
  }
  draw();
  const B = register(stage, (dt) => { const a = stepS(th, dt), b = stepS(s, dt); draw(); return a || b; });
  bag.add(B.unregister);

  const cx = P(0, 0, H)[0];
  function aim(t, on) {
    th.t = t;
    s.t = clamp(0.5 - t / 30, 0, 1);
    read.textContent = on ? Math.round(s.t * 15) + "s" : "rest";
    B.wake();
  }
  aim(REST, false);
  bag.add(pointer(stage, {
    move: ([sx]) => aim(-clamp((sx - cx) / 70, -1, 1) * amp, true),
    leave: () => aim(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "rollingballclock",
  means: "A rolling ball clock: the zigzag tray tilts toward the pointer and the ball rolls down its track to the low end.",
  rules: [1, 3, 5, 8],
  range: [8, 14, 16],
  tour: [[280, 200], [120, 140], [220, 170], null],
  mount,
});
