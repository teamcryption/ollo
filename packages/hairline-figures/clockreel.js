/**
 * Clock reel: a yarn-measuring reel on a stand, six spokes on an axle
 * carrying six crossbars, and a counting dial on the post whose hand creeps
 * round as the reel turns. The pointer sweeping across turns the reel and the
 * counter clicks off each turn. At rest the reel sits part-turned and the
 * dial's hand is bright.
 * The slider is how many turns a sweep makes.
 *
 * The pattern: a continuous turn on one spring, reel parts sorted by depth.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const AZ = 64, R = 36, X0 = 4, X1 = 40, N = 6, PX = -21, DZ = 40, REST = 0.3;
const depth = (q) => 0.612 * (q[0] + q[1]) + 0.5 * q[2];

function cyl(P, a, b, r) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), n = Math.hypot(...d) || 1, e = d.map((x) => x / n);
  const w = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * w[2] - e[2] * w[1], e[2] * w[0] - e[0] * w[2], e[0] * w[1] - e[1] * w[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]], pts = [];
  for (const c of [a, b]) for (let i = 0; i < 18; i++) {
    const t = (i / 18) * Math.PI * 2;
    pts.push(P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))));
  }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let turns = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-32, -24, 0], [44, 24, 0], [44, -24, 0], [-32, 24, 0], [X1, -R, AZ + R], [X0, R, AZ - R], [X0, 0, AZ + R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-32, -24, 44, 24, 0, 7, 5, 1.6);
  box(PX - 8, -6, PX + 8, 6, 7, AZ + 6, 3, 1.2);
  const dial = circ(7, 32).map((q) => P(PX + q.u, 6.3, DZ + q.v));
  mk("path", { d: poly(dial) }, g);
  const hand = mk("path", { class: "nf hi" }, g);
  const reel = mk("g", {}, g), parts = [];
  const add = () => { const el = mk("path", {}, reel); const p = { el, d: 0 }; parts.push(p); return p; };
  const axle = add(), hubs = [add(), add()], spokes = Array.from({ length: 2 * N }, add), bars = Array.from({ length: N }, add);
  const th = spring(REST);
  let last = "";
  function draw() {
    const key = th.x.toFixed(3);
    if (key === last) return;
    last = key;
    const tip = (x, k) => { const a = th.x + (k / N) * Math.PI * 2; return [x, R * Math.cos(a), AZ + R * Math.sin(a)]; };
    axle.el.setAttribute("d", cyl(P, [PX + 8, 0, AZ], [X1 + 6, 0, AZ], 1.8)); axle.d = depth([X0, 0, AZ]) - 1;
    [X0, X1].forEach((x, h) => { hubs[h].el.setAttribute("d", cyl(P, [x - 2.5, 0, AZ], [x + 2.5, 0, AZ], 4.5)); hubs[h].d = depth([x, 0, AZ]) + 0.2; });
    for (let k = 0; k < N; k++) [X0, X1].forEach((x, h) => {
      const s = spokes[k * 2 + h], t = tip(x, k);
      s.el.setAttribute("d", cyl(P, [x, 0, AZ], t, 1.3)); s.d = depth([x, t[1] / 2, (AZ + t[2]) / 2]);
      if (h) { const b = bars[k]; b.el.setAttribute("d", cyl(P, tip(X0 - 3, k), tip(X1 + 3, k), 2.2)); b.d = depth(tip((X0 + X1) / 2, k)) + 0.4; }
    });
    [...parts].sort((p, q) => p.d - q.d).forEach((p) => reel.appendChild(p.el));
    const ha = (th.x - REST) / 10 + 0.9;
    hand.setAttribute("d", seg(P(PX, 6.4, DZ), P(PX + 5.5 * Math.sin(ha), 6.4, DZ + 5.5 * Math.cos(ha))));
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    let on = false;
    if (p && p[0] > 60 && p[0] < 340 && p[1] > 30 && p[1] < 295) {
      on = true;
      th.t = REST + clamp((p[0] - 70) / 260, 0, 1) * Math.PI * 2 * 12 * turns;
    }
    if (!on) th.t = REST;
    read.textContent = on ? `${Math.floor((th.t - REST) / (Math.PI * 2) + 0.001)} turns` : "rest";
    B.wake();
  }
  draw();
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { turns = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "clockreel",
  means: "A clock reel for measuring yarn: sweeping the pointer across spins the reel, and the dial's hand clicks off each turn.",
  rules: [1, 3, 5, 8],
  range: [0.25, 0.5, 1],
  tour: [[120, 160], [217, 133], [300, 170], null],
  mount,
});
