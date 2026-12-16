/**
 * Eye model: a classroom eyeball on a post and round foot, split into two
 * halves; the front half carries the cornea's bulge and the ring of the iris.
 * The front half turns to face the pointer and parts from the back half, so
 * the cut face shows between them; the read-out gives its bearing. At rest
 * the eye is slightly open toward the viewer's left and the iris is bright.
 * The slider is the stiffness.
 *
 * The pattern: a continuous aim on a spring (an angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 30, CZ = 58, GAP0 = 5, GAP1 = 14, REST = 100, V = [0.61, 0.61, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-30, -30, 0], [30, 30, 0], [-50, 0, CZ + R], [50, 0, CZ + R], [0, -50, CZ - R], [0, 50, CZ - R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(26, 48), circ(24, 48), 0, 6));
  put(solid(g), prism(P, front, circ(4, 20), circ(3, 20), 6, CZ - R + 2));
  const halves = [0, 1].map(() => { const s = solid(g); s.cr.setAttribute("class", "nf lo"); return s; });
  const iris = mk("path", { class: "nf" }, halves[0].g);
  const opts = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const ang = spring(REST, opts), gap = spring(GAP0, opts);
  let lastKey = "", on = false;

  // a point on the sphere: θ from the pole d, t round it
  const pt = (c, d, rr, th, t) => {
    const u = [-d[1], d[0], 0], ct = Math.cos(th), st = Math.sin(th);
    return [0, 1, 2].map((j) => c[j] + rr * (ct * d[j] + st * (Math.cos(t) * u[j] + Math.sin(t) * (j === 2 ? 1 : 0))));
  };

  function draw() {
    const key = ang.x.toFixed(2) + "," + gap.x.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    const a = (ang.x * Math.PI) / 180, d = [Math.cos(a), Math.sin(a), 0], nd = [-d[0], -d[1], 0];
    const cf = [d[0] * gap.x, d[1] * gap.x, CZ], cb = [0, 0, CZ];
    const half = (c, dir, bulge) => {
      const pts = [];
      for (let i = 0; i <= 8; i++) for (let j = 0; j < 24; j++) pts.push(pt(c, dir, R, (i / 8) * (Math.PI / 2), (j / 24) * Math.PI * 2));
      if (bulge) for (let j = 0; j < 24; j++) pts.push(pt(c, dir, R * 1.13, 0.32, (j / 24) * Math.PI * 2), pt(c, dir, R * 1.16, 0.12, (j / 24) * Math.PI * 2));
      return poly(hull(pts.map((q) => P(...q))));
    };
    const cut = (c, dir) => poly(Array.from({ length: 40 }, (_, j) => P(...pt(c, dir, R - 2, Math.PI / 2, (j / 40) * Math.PI * 2))));
    const dot = (n) => n[0] * V[0] + n[1] * V[1];
    halves[0].sil.setAttribute("d", half(cf, d, true));
    halves[0].cr.setAttribute("d", dot(nd) > 0 ? cut(cf, d) : "");
    iris.setAttribute("d", dot(d) > -0.1 ? poly(Array.from({ length: 32 }, (_, j) => P(...pt(cf, d, R * 1.02, 0.42, (j / 32) * Math.PI * 2)))) + poly(Array.from({ length: 24 }, (_, j) => P(...pt(cf, d, R * 1.15, 0.16, (j / 24) * Math.PI * 2)))) : "");
    halves[1].sil.setAttribute("d", half(cb, nd, false));
    halves[1].cr.setAttribute("d", dot(d) > 0 ? cut(cb, nd) : "");
    // the half nearer the viewer is painted last
    const near = dot(d) > 0 ? 0 : 1;
    g.appendChild(halves[1 - near].g); g.appendChild(halves[near].g);
    const deg = ((Math.round(ang.x) % 360) + 360) % 360;
    read.textContent = on ? deg + "°" : "rest";
  }

  const B = register(stage, (dt) => { const m1 = stepS(ang, dt), m2 = stepS(gap, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function set(target, active) {
    on = active;
    // turn the short way round
    let t = target;
    while (t - ang.x > 180) t -= 360;
    while (t - ang.x < -180) t += 360;
    ang.t = t; gap.t = active ? GAP1 : GAP0;
    halves[0].sil.classList.toggle("hi", active);
    iris.classList.toggle("hi", !active);
    lastKey = "";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r > 110 || r < 4) return set(REST, false);
      set((Math.atan2(y, x) * 180) / Math.PI, true);
    },
    leave: () => set(REST, false),
  }));
  set(REST, false);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { ang.k = gap.k = 100 * v; ang.c = gap.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "eyemodel",
  means: "A split eyeball model on a stand: the front half, cornea and iris, turns to face the pointer and parts from the back half.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 200], [200, 290], [90, 214], null],
  mount,
});
