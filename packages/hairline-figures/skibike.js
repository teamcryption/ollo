/**
 * Ski bike: a bike frame on two short skis, a fixed rear ski under the seat
 * and a front ski on a fork that steers, with a handlebar across the fork's
 * top. The pointer is where to go: the front ski and the bar turn toward it
 * on a spring, clamped to the fork's lock, the front ski bright. At rest it
 * is steered a little to one side. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle), read from
 * the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rad, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FX = 40, LOCK = 35, REST = 14, HB = 14;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function rod(P, a, b, r) {
  const e = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const u = unit(Math.abs(e[2]) > 0.95 ? cross(e, [1, 0, 0]) : cross(e, [0, 0, 1])), v = cross(u, e), pts = [];
  for (const o of [a, b]) for (let i = 0; i < 16; i++) {
    const t = (i / 16) * Math.PI * 2, q = (j) => o[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    pts.push(P(q(0), q(1), q(2)));
  }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-66, -6, 0], [66, 0, 0], [FX, 24, 0], [FX, -24, 0], [-40, 0, 36], [FX, 0, 50], [FX, HB, 50], [FX, -HB, 50]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const SKI = rrect(-24, -4.5, 24, 4.5, 4), SKII = rrect(-22.8, -3.3, 22.8, 3.3, 3);
  const MNT = rrect(-6, -3, 6, 3, 2), MNTI = rrect(-5, -2, 5, 2, 1.2);
  // the rear ski, its struts, the seat and the top tube
  put(solid(g), prism(P, front, turn(SKI, 0, -38, 0), turn(SKII, 0, -38, 0), 0, 2.5));
  put(solid(g), prism(P, front, turn(MNT, 0, -38, 0), turn(MNTI, 0, -38, 0), 2.5, 6));
  mk("path", { class: "sil", d: rod(P, [-42, 0, 5], [-34, 0, 30], 1.8) }, g);
  mk("path", { class: "sil", d: rod(P, [-34, 0, 5], [-28, 0, 29], 1.8) }, g);
  mk("path", { class: "sil", d: rod(P, [-30, 0, 30], [FX - 1, 0, 40], 2.2) }, g);
  mk("path", { class: "sil", d: rod(P, [-30, 0, 9], [FX - 1, 0, 18], 1.8) }, g);
  const seatR = rrect(-46, -6, -26, 6, 5), seatI = rrect(-44.5, -4.5, -27.5, 4.5, 3.6);
  put(solid(g), prism(P, front, seatR, seatI, 31, 35));
  // the steering parts, redrawn on the spring
  const ski = solid(g), mount2 = solid(g), fork = mk("path", { class: "sil" }, g), bar = mk("path", { class: "sil" }, g);
  ski.sil.classList.add("hi");
  const st = spring(rad(REST), { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const a = Math.round(st.x * 1000) / 1000;
    if (a === last) return;
    last = a;
    put(ski, prism(P, front, turn(SKI, a, FX, 0), turn(SKII, a, FX, 0), 0, 2.5));
    put(mount2, prism(P, front, turn(MNT, a, FX, 0), turn(MNTI, a, FX, 0), 2.5, 6));
    fork.setAttribute("d", rod(P, [FX, 0, 5], [FX, 0, 47], 2.2));
    const s = Math.sin(a), c = Math.cos(a);
    bar.setAttribute("d", rod(P, [FX + HB * s, -HB * c, 48], [FX - HB * s, HB * c, 48], 1.6));
  }
  const B = register(stage, (dt) => { const m = stepS(st, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(deg) {
    st.t = rad(deg ?? REST);
    read.textContent = deg == null ? "rest" : `${Math.round(deg)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.hypot(x - FX / 2, y) > 120) return aim(null);
      aim(clamp((Math.atan2(y, Math.max(x - 4, 12)) * 180) / Math.PI, -LOCK, LOCK));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { st.k = 100 * v; st.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "skibike",
  means: "A ski bike on two short skis: the front ski and the handlebar steer toward the pointer, up to the fork's lock.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[308, 251], [340, 215], [250, 275], null],
  mount,
});
