/**
 * Door viewer: a round flange set in a patch of door, its lens in the middle
 * and a cover flap hung on a pin above it. The pointer, moving right, swings
 * the flap off the lens on a spring, round its pin; the read-out gives the
 * angle. At rest the flap is pushed a little aside and the lens is bright.
 * The slider is how far the flap may swing.
 *
 * The pattern: a continuous swing read from the pointer's x (spotlights).
 */
const {
  Cam, circ, clamp, fit, hull, poly, proj, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const LZ = 50, PZ = 74, ARM = 24, REST = 70;
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const disc = (u, v, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + u, v: q.v + v }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.3);
  const fp = (u, v, w) => [u, -w, v];
  fit(C, [[-36, -8, 0], [36, 12, 0], [-36, -8, 112], [36, 12, 112]], 200, 166);
  const P = proj(C);
  const SG = Math.sign(area(rrect(0, 0, 10, 10, 2, 4).map((q) => P(q.u, q.v, 0))));
  function slab(s, ring, inner, w0, w1) {
    const A = ring.map((q) => P(...fp(q.u, q.v, w0))), B = ring.map((q) => P(...fp(q.u, q.v, w1)));
    const wf = area(B) * SG > 0 ? w1 : w0;
    put(s, { sil: poly(hull(A.concat(B))), crease: poly(inner.map((q) => P(...fp(q.u, q.v, wf)))) });
  }
  const g = mk("g", {}, svg);
  slab(solid(g), rrect(-36, 0, 36, 112, 6, 6), rrect(-34, 2, 34, 110, 4, 6), 0, 8);
  slab(solid(g), disc(0, LZ, 15), disc(0, LZ, 13), -4, 0);
  const lens = solid(g);
  slab(lens, disc(0, LZ, 7), disc(0, LZ, 4.5), -6.5, -4);
  const flap = solid(g), pin = solid(g);
  const th = spring(REST);
  let last = NaN, tgt = null;

  function draw() {
    const a = Math.round(th.x * 10) / 10;
    if (a === last) return;
    last = a;
    const r = (a * Math.PI) / 180, cu = ARM * Math.sin(r), cv = PZ - ARM * Math.cos(r);
    const pts = hull(disc(cu, cv, 16).concat(disc(0, PZ, 6, 20)).map((q) => [q.u, q.v])).map(([u, v]) => ({ u, v }));
    const ctr = [cu * 0.5, (cv + PZ) * 0.5];
    const inn = pts.map((q) => ({ u: ctr[0] + (q.u - ctr[0]) * 0.86, v: ctr[1] + (q.v - ctr[1]) * 0.86 }));
    slab(flap, pts, inn, -10, -7.5);
    slab(pin, disc(0, PZ, 3, 16), disc(0, PZ, 1.6, 16), -12, -7.5);
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  const L = P(...fp(0, LZ, -6));
  function retarget() {
    th.t = tgt ?? REST;
    lens.sil.classList.toggle("hi", tgt === null);
    flap.sil.classList.toggle("hi", tgt !== null);
    read.textContent = tgt === null ? "rest" : Math.round(tgt) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      tgt = Math.abs(sx - L[0]) > 130 || Math.abs(sy - L[1]) > 130 ? null : clamp((sx - L[0] + 30) / 110, 0, 1) * max;
      retarget();
    },
    leave: () => { tgt = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; if (tgt !== null) { tgt = clamp(tgt, 0, max); retarget(); } }, destroy: bag.dispose };
}

hairline({
  name: "doorviewer",
  means: "A door viewer: moving the pointer right swings the cover flap off the lens round its pin, and reads out the angle.",
  rules: [1, 3, 5, 8],
  range: [60, 120, 150],
  tour: [[170, 160], [210, 188], [262, 206], null],
  mount,
});
