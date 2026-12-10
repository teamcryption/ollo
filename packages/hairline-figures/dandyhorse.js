/**
 * Dandy horse: the running machine, two equal spoked wheels under a long
 * wooden beam, a padded saddle on the beam, stays down to the rear hub and a
 * front fork on a steering head with a cross bar. The pointer is where the
 * rider wants to go: the fork, wheel and bar steer toward it on a spring,
 * clamped at full lock. At rest the fork stands a little turned, the saddle
 * bright. The slider is how far the fork may turn.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is on the
 * ground plane, which never moves.
 */
const { Cam, fit, facing, hull, poly, prism, proj, rings, seg, unproj, clamp, spring, stepS, disposer, flatDot, mk, place, pointer, put, register, solid } = HL;

const R = 24, RX = -38, FX = 38, BZ = 2 * R + 8, TW = 1.6, REST = -0.24;
const ring = (P, c, r, yaw, off, n = 40) => {
  const dx = Math.cos(yaw), dy = Math.sin(yaw), o = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * 2 * Math.PI; o.push(P(c[0] + r * Math.cos(t) * dx - off * dy, c[1] + r * Math.cos(t) * dy + off * dx, c[2] + r * Math.sin(t))); }
  return o;
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lock = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[RX - R - 2, -14, 0], [FX + R + 2, 14, 0], [RX - R, 0, BZ + 4], [FX, 0, BZ + 18], [FX + R, 0, R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  place(flatDot(g, C, 1.6, "dot off"), P(RX, 0, 0));
  place(flatDot(g, C, 1.6, "dot off"), P(FX, 0, 0));
  const mkW = () => ({ t: mk("path", { class: "sil" }, g), r: mk("path", { class: "nf lo" }, g), s: mk("path", { class: "nf lo" }, g) });
  const wheel = (w, c, yaw, n) => {
    w.t.setAttribute("d", poly(hull(ring(P, c, R, yaw, -TW).concat(ring(P, c, R, yaw, TW)))));
    w.r.setAttribute("d", poly(ring(P, c, R - 2.6, yaw, TW)));
    const rim = ring(P, c, R - 2.6, yaw, TW, n), hub = P(c[0] - TW * Math.sin(yaw), c[1] + TW * Math.cos(yaw), c[2]);
    w.s.setAttribute("d", rim.map((q) => seg(hub, q)).join(""));
  };
  const rear = mkW();
  wheel(rear, [RX, 0, R], 0, 10);
  mk("path", { class: "nf sil", d: seg(P(RX, -3, R), P(RX + 12, -2, BZ)) + seg(P(RX, 3, R), P(RX + 12, 2, BZ)) }, g);
  const [br, bi] = rings(RX - 6, -2.2, FX - 2, 2.2, 1.6, 0.6);
  put(solid(g), prism(P, front, br, bi, BZ, BZ + 4));
  const [sr, si] = rings(-22, -6, 2, 6, 5, 1.4);
  const saddle = solid(g);
  put(saddle, prism(P, front, sr, si, BZ + 4, BZ + 8));
  const fw = mkW(), fork = mk("path", { class: "nf sil" }, g), bar = mk("path", { class: "nf sil" }, g);
  const sp = spring(REST);
  let drawn = NaN, over = false;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    wheel(fw, [FX, 0, R], a, 10);
    const nx = -Math.sin(a), ny = Math.cos(a), h = P(FX, 0, BZ + 2);
    fork.setAttribute("d", seg(h, P(FX + 3.5 * nx, 3.5 * ny, R)) + seg(h, P(FX - 3.5 * nx, -3.5 * ny, R)) + seg(h, P(FX, 0, BZ + 14)));
    bar.setAttribute("d", seg(P(FX - 13 * nx, -13 * ny, BZ + 14), P(FX + 13 * nx, 13 * ny, BZ + 14)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t;
    saddle.sil.classList.toggle("hi", !over);
    fw.t.classList.toggle("hi", over);
    bar.classList.toggle("hi", over);
    read.textContent = over ? Math.round((t * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) < 110 && Math.abs(y) < 80;
      if (!over) return aim(REST);
      const max = 0.75 * lock;
      aim(clamp(Math.atan2(y, Math.max(x - FX, 0) + 30), -max, max));
    },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); aim(REST);
  return { set: (v) => { lock = v; }, destroy: bag.dispose };
}

hairline({
  name: "dandyhorse",
  means: "A dandy horse, the wooden running machine: its front fork, wheel and bar steer toward the pointer, up to full lock.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[259, 155], [275, 250], [150, 170], null],
  mount,
});
