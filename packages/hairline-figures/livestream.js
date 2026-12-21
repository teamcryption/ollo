/**
 * Live streaming desk: a desk with a monitor, a camera and a boom mic, a big
 * high-backed chair pulled up to it and a ring light on its pole behind. The
 * pointer is where the light points: the ring turns on its pole to face it.
 * At rest the ring is turned a little off the chair, bright.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, seg, poly, unproj, clamp, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = -6, RY = -26, RZ = 66, R0 = 13, R1 = 9.5, ZD = 30, REST = 90 + 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-32, -30, 0], [32, -30, 0], [32, 44, 0], [-32, 44, 0], [RX, RY, RZ + R0], [RX - R0, RY, RZ], [RX + R0, RY, RZ], [-8, 42, 58]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const cyl = (x, y, r, z0, z1) => put(solid(g), prism(P, front, circ(r, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), null, z0, z1));

  // the ring light: a foot, its pole, the yoke, then the ring
  cyl(RX, RY, 6, 0, 1.5);
  cyl(RX, RY, 1.2, 1.5, RZ - R0 - 1);
  const ring = mk("path", { class: "sil", "fill-rule": "evenodd" }, g), inner = mk("path", { class: "nf lo" }, g);
  // the desk: two panel legs and the top
  box(-30, -12, -26, 12, 0, ZD);
  box(26, -12, 30, 12, 0, ZD);
  box(-32, -14, 32, 14, ZD, ZD + 3, 3, 1.2);
  // the monitor on its stand
  box(-4, -9, 4, -5, ZD + 3, ZD + 4);
  box(-1, -8, 1, -6, ZD + 4, ZD + 9, 0.8, 0.3);
  box(-15, -9, 15, -6.5, ZD + 9, ZD + 27, 1.6, 0.6);
  // the boom mic: post, arm, capsule
  cyl(-24, -8, 1.3, ZD + 3, ZD + 18);
  mk("path", { class: "nf sil", d: seg(P(-24, -8, ZD + 18), P(-16, 2, ZD + 20)) }, g);
  const [mo, mi] = rings(-19, -1, -13, 5, 3, 0.8);
  put(solid(g), prism(P, front, mo, mi, ZD + 12, ZD + 21));
  // the camera on a small tripod, facing the chair
  mk("path", { class: "nf sil", d: [[-3, -3], [3, -2], [0, 3]].map(([dx, dy]) => seg(P(20, 0, ZD + 9), P(20 + dx, dy, ZD + 3))).join("") }, g);
  box(16, -4, 24, 4, ZD + 9, ZD + 15);
  box(18, 4, 22, 7, ZD + 10, ZD + 14, 1.6, 0.5);
  // the chair: base, column, seat, arms, tall back
  cyl(-4, 28, 9, 0, 2);
  cyl(-4, 28, 1.6, 2, 18);
  box(-15, 18, 7, 38, 18, 23, 4, 1.2);
  box(-17, 20, -14, 36, 23, 30, 1.4, 0.5);
  box(6, 20, 9, 36, 23, 30, 1.4, 0.5);
  box(-15, 36, 7, 42, 22, 60, 4, 1.2);

  const yaw = spring(rad(REST), { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const a = yaw.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const ux = -Math.sin(a), uy = Math.cos(a);
    const circle = (r, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(RX + r * Math.cos(t) * ux, RY + r * Math.cos(t) * uy, RZ + r * Math.sin(t)); });
    ring.setAttribute("d", poly(circle(R0)) + poly(circle(R1)));
    inner.setAttribute("d", poly(circle(R0 - 1.2)) + seg(P(RX, RY, RZ - R0 - 1), P(RX, RY, RZ - R0)));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(yaw, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(active, deg) {
    yaw.t = rad(deg);
    ring.classList.toggle("hi", true);
    read.textContent = active ? Math.round(deg - 90) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZD);
      if (Math.abs(x) > 50 || y < -50 || y > 60) return set(false, REST);
      set(true, clamp(Math.atan2(y - RY, x - RX) * 180 / Math.PI, 30, 150));
    },
    leave: () => set(false, REST),
  }));
  bag.add(() => svg.replaceChildren());
  set(false, REST);
  return { set: (v) => { yaw.k = 100 * v; yaw.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "livestream",
  means: "A streaming desk with monitor, camera, mic and a big chair: the ring light behind turns on its pole to face the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[238, 198], [316, 184], [120, 176], null],
  mount,
});
