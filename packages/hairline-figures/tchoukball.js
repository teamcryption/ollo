/**
 * Tchoukball frame: a square rebound net in a tubular frame, hinged at the
 * front bar of a U-shaped base and held back by two telescopic struts. The
 * pointer, in front of the net, is where the thrower stands: the frame tilts
 * to face it, steeper for a far throw, laid back for a near one. At rest it
 * leans at a balanced angle, its rim bright.
 *
 * The pattern: one continuous angle on a spring; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rad, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HW = 30, SIDE = 60, Z0 = 9, REST = 38, MIN = 14, MAX = 62, TH = 2.4;

function tube(P, a, b, r, n = 10) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), w = d.map((x) => x / l);
  let u = [-w[1], w[0], 0]; const un = Math.hypot(...u) || 1; u = un < 1e-6 ? [1, 0, 0] : u.map((x) => x / un);
  const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const pts = [];
  for (const c of [a, b]) for (let i = 0; i < n; i++) { const s = (i / n) * Math.PI * 2; pts.push(P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(s) * u[j] + Math.sin(s) * v[j])))); }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  const corner = (th) => [-HW, -SIDE * Math.sin(rad(th)), Z0 + SIDE * Math.cos(rad(th))];
  fit(C, [[-HW - 4, -46, 0], [HW + 4, 8, 0], [HW + 4, -46, 0], [-HW - 4, 8, 0], corner(MIN), corner(MAX), [HW, -SIDE * Math.sin(rad(MIN)), Z0 + SIDE * Math.cos(rad(MIN))]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const bar = (x0, y0, x1, y1) => { const [r, i] = rings(x0, y0, x1, y1, 2, 0.8); put(solid(g), prism(P, front, r, i, 0, 4)); };
  bar(-HW - 4, -46, -HW + 2, 8);
  bar(HW - 2, -46, HW + 4, 8);
  bar(-HW - 4, 2, HW + 4, 8);
  const struts = [-1, 1].map(() => [mk("path", { class: "sil" }, g), mk("path", { class: "sil" }, g)]);
  for (const sx of [-1, 1]) { const [r, i] = rings(sx * HW - 2.5, 2, sx * HW + 2.5, 7, 1.5, 0.7); put(solid(g), prism(P, front, r, i, 4, Z0 + 2)); }
  const back = mk("path", { class: "sil hi" }, g), face = mk("path", { class: "nf lo" }, g), net = mk("path", { class: "nf lo" }, g);
  const outer = rrect(-HW, 0, HW, SIDE, 6, 4), inner = rrect(-HW + 4, 4, HW - 4, SIDE - 4, 3, 4);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const th = Math.round(sp.x * 100) / 100;
    if (th === last) return;
    last = th;
    const sn = Math.sin(rad(th)), cs = Math.cos(rad(th)), N = [0, cs, sn];
    const at = (s, t, off = 0) => P(s, -t * sn + N[1] * off, Z0 + t * cs + N[2] * off);
    back.setAttribute("d", poly(hull(outer.map((q) => at(q.u, q.v, 0)).concat(outer.map((q) => at(q.u, q.v, -TH))))));
    face.setAttribute("d", poly(inner.map((q) => at(q.u, q.v))));
    let d = "";
    for (let k = 1; k < 8; k++) {
      const s = -HW + 4 + (k * (2 * HW - 8)) / 8, t = 4 + (k * (SIDE - 8)) / 8;
      d += seg(at(s, 4), at(s, SIDE - 4)) + seg(at(-HW + 4, t), at(HW - 4, t));
    }
    net.setAttribute("d", d);
    [-1, 1].forEach((sx, k) => {
      const foot = [sx * (HW - 1), -44, 4], top = [sx * (HW - 1), -42 * sn - 2, Z0 + 42 * cs], mid = foot.map((x, j) => (x + top[j]) / 2);
      struts[k][0].setAttribute("d", tube(P, foot, mid, 1.9));
      struts[k][1].setAttribute("d", tube(P, mid, top, 1.3));
    });
  }
  draw();
  const R = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(R.unregister);

  function aim(t, over) {
    sp.t = t;
    read.textContent = over ? `${Math.round(90 - t)}°` : "rest";
    R.wake();
  }
  aim(REST, false);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (y < 8 || Math.abs(x) > 90 || y > 140) return aim(REST, false);
      aim(clamp(MAX - (y - 8) * 0.55, MIN, MAX), true);
    },
    leave: () => aim(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "tchoukball",
  means: "A tchoukball rebound frame: the square net tilts on its hinged base to face a thrower at the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[147, 247], [100, 271], [40, 300], null],
  mount,
});
