/**
 * Sulky plough: a horse-drawn riding plough on a field, a tall spoked land
 * wheel and a smaller furrow wheel on a cranked axle, a frame with its hitch
 * pole, a pan seat on a spring stem, a lift lever on a notched quadrant, and
 * the share hanging under the frame. The nearer the pointer comes to the
 * lever, the further it is pulled back and the share rises out of the soil,
 * on a spring. At rest the share cuts deep, bright. The slider is the lift.
 *
 * The pattern: a continuous value (terrain's spring); the hit is on the
 * field's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DEEP = 12, REST = 3, PIV = [-4, -16, 27];

function tube(P, a, b, r, n = 16) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const h = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  const A = ring(a), B = ring(b);
  return { sil: poly(hull(A.concat(B))), b: poly(B) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-58, -46, -6], [72, 46, -6], [72, -46, -6], [-58, 46, -6], [0, -32, 46], [-34, -16, 62], [-26, 0, 50]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const pipe = (a, b, r, cls = "sil") => { const t = tube(P, a, b, r); mk("path", { d: t.sil, class: cls }, g); return t; };
  function wheel(x, y0, y1, cz, r) {
    const t = tube(P, [x, y0, cz], [x, y1, cz], r, 36);
    mk("path", { d: t.sil, class: "sil" }, g);
    mk("path", { d: t.b, class: "nf lo" }, g);
    const sp = [];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; sp.push(seg(P(x, y1, cz), P(x + (r - 2) * Math.cos(a), y1, cz + (r - 2) * Math.sin(a)))); }
    mk("path", { d: sp.join("") + tube(P, [x, y1, cz], [x, y1 + 2, cz], 3).sil, class: "nf lo" }, g);
  }

  // the field and the furrow line ahead of the share
  box(-58, -46, 72, 46, -6, 0, 6, 2);
  mk("path", { d: seg(P(42, 6, 0), P(70, 6, 0)), class: "dash" }, g);
  // far land wheel, the quadrant and lever, frame, axle
  wheel(0, -32, -27, 23, 23);
  const quad = [];
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.45 + (0.5 * i) / 10); quad.push(P(PIV[0] + 12 * Math.cos(a), PIV[1], PIV[2] + 12 * Math.sin(a))); }
  mk("path", { d: poly([P(...PIV), ...quad]), class: "sil" }, g);
  const lever = mk("path", { class: "sil" }, g), grip = mk("path", { class: "sil" }, g);
  pipe([0, -27, 23], [0, -8, 23], 2.4);
  box(-8, -8, 40, 8, 23, 27, 3, 1.2);
  // the share and its standard, under the frame
  const std = mk("path", { class: "sil" }, g), share = mk("path", { class: "sil hi" }, g), fold = mk("path", { class: "nf lo" }, g);
  pipe([38, 0, 25], [72, 0, 28], 2);
  pipe([0, 8, 23], [4, 26, 18], 2.4);
  // the seat on its spring stem
  pipe([-4, 0, 27], [-24, 0, 44], 1.8);
  box(-33, -8, -17, 8, 44, 48, 7, 1.5);
  wheel(4, 26, 30, 18, 18);

  const lift = spring(REST);
  let last = NaN, over = false;
  function draw(L) {
    const v = Math.round(L * 20) / 20;
    if (v === last) return;
    last = v;
    const th = lerp(0.1, 1.0, v / 14), top = [PIV[0] - 36 * Math.sin(th), PIV[1], PIV[2] + 36 * Math.cos(th)];
    lever.setAttribute("d", tube(P, PIV, top, 1.6).sil);
    const gt = [top[0] - 6 * Math.sin(th), PIV[1], top[2] + 6 * Math.cos(th)];
    grip.setAttribute("d", tube(P, top, gt, 2.6).sil);
    const z0 = v - DEEP, cl = (x, y, z) => P(x, y, Math.max(0, z));
    const pts = [[46, -4, z0], [14, -5, z0], [10, 10, z0 + 20], [26, 18, z0 + 17], [38, 10, z0 + 8]];
    share.setAttribute("d", poly(hull(pts.map((p) => cl(...p)))));
    fold.setAttribute("d", open([cl(46, -4, z0), cl(28, 8, z0 + 10), cl(12, 10, z0 + 19)]));
    std.setAttribute("d", tube(P, [26, 4, Math.max(0, z0 + 12)], [28, 0, 24], 2.6).sil);
  }
  const B = register(stage, (dt) => { const m = stepS(lift, dt); draw(lift.x); return m; });
  bag.add(B.unregister);
  function aim(t) {
    lift.t = over ? lerp(1, most, t) : REST;
    read.textContent = over ? `${Math.round(Math.max(0, DEEP - lift.t) * 2)} cm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > -68 && x < 82 && y > -56 && y < 56;
      aim(clamp(1 - Math.hypot(x - PIV[0], y - PIV[1]) / 110, 0, 1));
    },
    leave: () => { over = false; aim(0); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(0);
  draw(REST);
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "sulkyplough",
  means: "A horse-drawn sulky plough: the nearer the pointer comes to the lever, the higher it lifts the share out of the soil.",
  rules: [1, 3, 5, 8],
  range: [8, 14, 16],
  tour: [[207, 176], [250, 230], [180, 140], null],
  mount,
});
