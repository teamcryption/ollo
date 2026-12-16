/**
 * Engraving vise: a heavy steel ball sat in a ring pad, its top cut flat and
 * carrying a jaw bar with two jaws gripping a blank, and a graver resting its
 * point on the blank. The pointer is how far the ball is turned: across the
 * vise the jaws and blank swing round on a spring under the still graver. At
 * rest the vise sits a little turned and the graver is bright. The slider is
 * how quickly the vise follows (a stiffer or softer spring).
 *
 * The pattern: a continuous turn (one spring, on an angle); the hit is a fixed
 * screen band taken from the rest pose, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.6124, 0.6124, 0.5], R = 22, Z0 = 26, ZC = 40, REST = 0.6;
function cyl(P, c, d, r, L, r1 = r, n = 28) {
  const ref = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (off, rr) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * off + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const dv = d[0] * V[0] + d[1] * V[1] + d[2] * V[2];
  return { sil: poly(hull(ring(-L / 2, r).concat(ring(L / 2, r1)))), crease: poly(dv > 0 ? ring(L / 2, r1 - 0.7) : ring(-L / 2, r - 0.7)) };
}
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const deg = (s) => Math.round(lerp(-90, 90, s));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.4);
  const GD = [0.5, 0.42, 0.76], gn = Math.hypot(...GD), D = GD.map((x) => x / gn), TIP = [3, 0, 46.2];
  const gp = (o) => TIP.map((x, j) => x + D[j] * o);
  const ext = [[-24, -24, 0], [24, 24, 0], [15.6, -15.6, Z0], [-15.6, 15.6, Z0], gp(40), [0, 0, ZC + 10]];
  for (let k = 0; k < 8; k++) ext.push([17 * Math.cos(k * 0.785), 17 * Math.sin(k * 0.785), ZC + 10]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(24, 64), circ(22.6, 64), 0, 6));
  const pts = [];
  for (let z = 6; z <= ZC + 0.01; z += 2) for (const q of circ(Math.sqrt(R * R - (z - Z0) ** 2), 48)) pts.push(P(q.u, q.v, z));
  mk("path", { class: "sil", d: poly(hull(pts)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(Math.sqrt(R * R - (ZC - Z0) ** 2) - 1, 48), ZC)) }, g);
  const top = mk("g", {}, g);
  const bar = solid(top);
  const parts = [solid(top), solid(top), solid(top)];
  const blank = parts[1];
  const [barR, barI] = rings(-17, -5, 17, 5, 2, 0.8);
  const SH = [rings(-17, -5, -12, 5, 1.4, 0.6), rings(-12, -3.6, 12, 3.6, 1.2, 0.5), rings(12, -5, 17, 5, 1.4, 0.6)];
  const ZS = [[43, 51], [43, 46], [43, 51]], CX = [-14.5, 0, 14.5];
  const graver = solid(g), handle = solid(g);
  put(graver, cyl(P, gp(12), D, 0.9, 24));
  put(handle, cyl(P, gp(30), D, 3.6, 12, 2.6));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const s = sp.x;
    if (Math.abs(s - drawn) < 1e-4) return;
    drawn = s;
    const a = (deg(s) * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a);
    put(bar, prism(P, front, turn(barR, a), turn(barI, a), ZC, 43));
    SH.forEach(([r, i], k) => put(parts[k], prism(P, front, turn(r, a), turn(i, a), ZS[k][0], ZS[k][1])));
    const key = (k) => CX[k] * (c + sn);
    [0, 1, 2].sort((p, q) => key(p) - key(q)).forEach((k) => top.append(parts[k].g));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const box = ext.map((q) => P(...q)), xs = box.map((q) => q[0]), ys = box.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  let over = null;
  function retarget() {
    sp.t = over ?? REST;
    const on = over !== null;
    handle.sil.classList.toggle("hi", !on);
    graver.sil.classList.toggle("hi", !on);
    blank.sil.classList.toggle("hi", on);
    read.textContent = on ? `${deg(over)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const inside = p[0] > X0 - 10 && p[0] < X1 + 10 && p[1] > Y0 - 10 && p[1] < Y1 + 10;
      over = inside ? clamp((p[0] - X0) / (X1 - X0), 0, 1) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "engravingvise",
  means: "An engraving ball vise: across it the jaws and blank on the heavy ball turn round under the still graver.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 91], [130, 200], [270, 200], null],
  mount,
});
