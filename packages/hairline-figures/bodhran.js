/**
 * Bodhran: a frame drum standing on its rim in a low cradle, skin facing
 * out, tacks round the hoop, and the double-headed tipper lying on the skin.
 * The pointer over the skin rolls the tipper across it toward the pointer,
 * the stick turning as it goes. At rest the tipper lies low and left, bright.
 * The slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous roll on two springs; the hit solves the pointer
 * onto the skin's fixed plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, poly, proj, rings, prism, facing, put, solid, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const S = 2.1, R = 46, D = 6, ZC = 52, SQ = Math.SQRT1_2, REST = [-20, -18];
const N = [Math.cos(0.42), Math.sin(0.42), 0], U = [Math.sin(0.42), -Math.cos(0.42), 0], W = [0, 0, 1];
function ring3(c, a, r, n = 24) {
  const h = Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [a[1] * h[2] - a[2] * h[1], a[2] * h[0] - a[0] * h[2], a[0] * h[1] - a[1] * h[0]];
  const lu = Math.hypot(...u); u = u.map((q) => q / lu);
  const v = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, c1 = Math.cos(t) * r, s1 = Math.sin(t) * r; return [0, 1, 2].map((j) => c[j] + u[j] * c1 + v[j] * s1); });
}
// a point on the skin's plane: a across, b up, f out from the skin
const onSkin = (a, b, f = 0) => [0, 1, 2].map((j) => N[j] * (D + f) + U[j] * a + W[j] * (ZC + b));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-30, -30, 0], [30, 30, 0], onSkin(-R, 0), onSkin(R, 0), onSkin(0, R + 2), onSkin(0, -R)], 200, 166);
  const P = proj(C), front = facing(C);
  const pp = (pts) => pts.map((q) => P(...q));
  const g = mk("g", {}, svg);
  // the cradle: a low block the rim sits in
  const [cr, ci] = rings(-22, -12, 22, 12, 6, 1.4);
  const turn = (ring) => ring.map((q) => ({ u: (q.u - q.v) * SQ, v: (q.u + q.v) * SQ, nu: (q.nu - q.nv) * SQ, nv: (q.nu + q.nv) * SQ }));
  put(solid(g), prism(P, front, turn(cr), turn(ci), 0, 9));
  // the frame: a shallow drum standing on edge
  const back = ring3(onSkin(0, 0, -2 * D), N, R, 48), skin = ring3(onSkin(0, 0), N, R, 48);
  mk("path", { class: "sil", d: poly(hull(pp(back.concat(skin)))) }, g);
  mk("path", { class: "nf lo", d: poly(pp(ring3(onSkin(0, 0), N, R - 3, 48))) }, g);
  const tacks = mk("g", {}, g);
  for (let k = 0; k < 14; k++) {
    const t = (k / 14) * Math.PI * 2, q = P(...onSkin((R - 1.5) * Math.cos(t), (R - 1.5) * Math.sin(t), 0.2));
    mk("circle", { class: "dot off", r: 1.1, cx: q[0].toFixed(2), cy: q[1].toFixed(2) }, tacks);
  }
  const tip = mk("path", { class: "sil hi" }, g), ends = mk("path", { class: "sil hi" }, g);
  const sx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), sy = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  function draw() {
    const key = sx.x.toFixed(2) + "," + sy.x.toFixed(2);
    if (key === last) return;
    last = key;
    // the tipper turns as it rolls: its angle follows where it sits on the skin
    const ang = 0.9 + sx.x / 28 - sy.x / 40, ca = Math.cos(ang) * 15, sa = Math.sin(ang) * 15;
    const a = P(...onSkin(sx.x - ca, sy.x - sa, 3)), b = P(...onSkin(sx.x + ca, sy.x + sa, 3));
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = 1.6, nx = (-(b[1] - a[1]) / l) * w, ny = ((b[0] - a[0]) / l) * w;
    const band = [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]];
    tip.setAttribute("d", poly(fillet(band, [1.4, 1.4, 1.4, 1.4], 3)));
    const knob = (s) => poly(hull(pp(ring3(onSkin(sx.x + s * ca, sy.x + s * sa, 3.5), N, 3.4, 16).concat(ring3(onSkin(sx.x + s * ca, sy.x + s * sa, 3.5), W, 3.4, 16)))));
    ends.setAttribute("d", knob(-1) + knob(1));
  }
  const B = register(stage, (dt) => { const m1 = stepS(sx, dt), m2 = stepS(sy, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  // the skin's plane on screen: its centre and the screen steps of one unit across and up
  const o = P(...onSkin(0, 0)), ea = P(...onSkin(1, 0)), eb = P(...onSkin(0, 1));
  const A = [ea[0] - o[0], ea[1] - o[1]], Bv = [eb[0] - o[0], eb[1] - o[1]], det = A[0] * Bv[1] - A[1] * Bv[0];
  let over = null;
  function retarget() {
    const [x, y] = over ?? REST;
    sx.t = x; sy.t = y;
    read.textContent = over ? Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - o[0], dy = p[1] - o[1], a = (dx * Bv[1] - dy * Bv[0]) / det, b = (A[0] * dy - A[1] * dx) / det, r = Math.hypot(a, b);
      if (r > R + 24) over = null;
      else { const k = Math.min(1, (R - 19) / (r || 1)); over = [clamp(a * k, -R, R), clamp(b * k, -R, R)]; }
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
  name: "bodhran",
  means: "A bodhran on its rim: the double-headed tipper rolls across the skin toward the pointer, turning as it goes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[249, 104], [100, 137], [195, 232], null],
  mount,
});
