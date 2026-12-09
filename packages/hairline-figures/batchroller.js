/**
 * Batch roller: four tapered rollers laid in a cradle between two stands,
 * tilted down toward the small end, and the cone of candy batch lying in
 * them. The pointer is the speed dial: along the figure it sets the rpm, the
 * rollers turn on a spring to the matching stroke (their seams roll round)
 * and the batch turns the other way on them. At rest the batch is bright.
 * The slider is how quickly the rollers follow (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is a fixed
 * band across the rest pose's screen box.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const YS = [-15, -5, 5, 15], ZS = [23, 20.5, 20.5, 23], R0 = 5.2, R1 = 2.6, XA = -34, XB = 36, DROP = 8;
const V = [0.612, 0.612, 0.5], REST = 0.9, A0 = 0.4, A1 = 6.2;

function frame(a, b) {
  const d0 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d0), d = d0.map((q) => q / n);
  let u = [d[1], -d[0], 0];
  const un = Math.hypot(...u); u = u.map((q) => q / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return { u, v };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  const ext = [[-44, -26, 0], [44, 26, 0], [44, -26, 0], [-44, 26, 0], [-34, 0, 54], [-44, -22, 32]];
  fit(C, ext, 200, 170);
  const P = proj(C), front = facing(C);
  const sc = ext.map((q) => P(...q)), xs = sc.map((q) => q[0]), ys = sc.map((q) => q[1]);
  const L = Math.min(...xs), R = Math.max(...xs), T = Math.min(...ys), Bm = Math.max(...ys);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-44, -26, 44, 26, 7, 1.8, 0, 7);
  box(-44, -22, -35, 22, 3, 1, 7, 32);
  box(31, -20, 39, 20, 3, 1, 7, 18);

  // a cone from a (radius r0) to b (radius r1): its silhouette, and seams at angle ph that face us
  function cone(a, b, r0, r1) {
    const { u, v } = frame(a, b);
    const at = (c, r, t) => { const k = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]); return [k(0), k(1), k(2)]; };
    const ring = (c, r) => Array.from({ length: 24 }, (_, i) => P(...at(c, r, (i / 24) * Math.PI * 2)));
    const seams = (ph, n) => {
      let d = "";
      for (let i = 0; i < n; i++) {
        const t = ph + (i / n) * Math.PI * 2, nn = [0, 1, 2].map((j) => Math.cos(t) * u[j] + Math.sin(t) * v[j]);
        if (nn[0] * V[0] + nn[1] * V[1] + nn[2] * V[2] > 0.15) d += seg(P(...at(a, r0 * 0.98, t)), P(...at(b, r1 * 0.98, t)));
      }
      return d;
    };
    return { sil: poly(hull(ring(a, r0).concat(ring(b, r1)))), cap: poly(ring(b, r1 * 0.55)), seams };
  }

  const rollers = YS.map((y, k) => {
    const c = cone([XA, y, ZS[k] + DROP], [XB, y, ZS[k]], R0, R1);
    return { c, sil: mk("path", { class: "sil", d: c.sil }), cr: mk("path", { class: "nf lo" }), last: NaN };
  });
  const bc = cone([-30, 0, 45], [26, 0, 30], 12, 5);
  const batch = { c: bc, sil: mk("path", { class: "sil hi", d: bc.sil }), cr: mk("path", { class: "nf lo" }) };
  // far rollers, the batch on them, then the near rollers
  [rollers[0], rollers[1], batch, rollers[2], rollers[3]].forEach((it) => { g.append(it.sil, it.cr); });

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const ph = sp.x;
    if (Math.abs(ph - last) < 1e-4) return;
    last = ph;
    rollers.forEach((r) => r.cr.setAttribute("d", r.c.cap + r.c.seams(ph, 3)));
    batch.cr.setAttribute("d", batch.c.cap + batch.c.seams(-ph * 0.45 + 0.6, 2));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t === null ? REST : lerp(A0, A1, t);
    read.textContent = t === null ? "rest" : Math.round(5 + t * 35) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => aim(sx >= L && sx <= R && sy >= T && sy <= Bm ? clamp((sx - L) / (R - L), 0, 1) : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "batchroller",
  means: "A candy batch roller: the pointer sets the speed, the tilted cone rollers turn and roll the batch lying in them.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 160], [210, 170], [280, 190], null],
  mount,
});
