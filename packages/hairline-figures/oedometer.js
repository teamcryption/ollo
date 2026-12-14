/**
 * Oedometer: a soil consolidation press. A sample cell sits on a base plate,
 * a lever arm pivots on a column above it, presses a rod on the cell, and
 * carries a hanger of slotted weights at its far end. The pointer along the
 * arm loads the hanger: further out, more weights, and the arm tilts down
 * toward the pointer. At rest two weights hang, the top one bright. The
 * slider is the arm's play (how far one weight tilts it).
 *
 * The pattern: one of many along a single row, picked by screen x at rest.
 */
const {
  Cam, circ, fit, hull, open, poly, prism, proj, rings, rrect, run, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.612, 0.612, 0.5];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** An oriented rounded box: centre c, unit axes ex ey ez, half sizes; the crease sits on the +ez face. */
function obox(P, c, ex, ey, ez, hx, hy, hz, r, b = 1) {
  const at = (rg, w) => rg.map((q) => P(...[0, 1, 2].map((j) => c[j] + ex[j] * q.u + ey[j] * q.v + ez[j] * w)));
  const ring = rrect(-hx, -hy, hx, hy, r), inner = rrect(-hx + b, -hy + b, hx - b, hy - b, Math.max(0.3, r - b));
  const keep = (q) => dot3([0, 1, 2].map((j) => ex[j] * q.nu + ey[j] * q.nv), V) > 0;
  return { sil: poly(hull(at(ring, -hz).concat(at(ring, hz)))), crease: open(at(run(inner, keep), hz)) };
}

const PIV = [-30, 0, 72], N = 6, SLOT0 = 18, SLOT = 21, HANG = 124, ROD = 30, REST = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let play = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-42, -24, 0], [108, 24, 0], [108, -24, 0], [-42, 24, 0], [-38, 0, 80], [100, 0, 74]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const front = (q) => q.nu * Math.SQRT1_2 + q.nv * Math.SQRT1_2 >= -1e-6;
  const pr = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  pr(-44, -22, 108, 22, 6, 1.6, 0, 5);
  pr(-37, -7, -23, 7, 3, 1.2, 5, 66);
  put(solid(g), prism(P, front, disc(0, 0, 20), disc(0, 0, 18), 5, 9));
  put(solid(g), prism(P, front, disc(0, 0, 15), disc(0, 0, 13.5), 9, 23));
  put(solid(g), prism(P, front, disc(0, 0, 10), disc(0, 0, 8.6), 23, 27));
  const rod = solid(g), hrod = solid(g), plat = solid(g);
  const discs = Array.from({ length: N }, () => solid(g));
  const arm = solid(g), pin = solid(g);
  let last = NaN, n = REST;

  const ang = (k) => (-4 + k * 1.7 * play) * Math.PI / 180;
  const th = tween(ang(REST));
  function draw(t) {
    if (t === last) return;
    last = t;
    const ex = [Math.cos(t), 0, -Math.sin(t)], ez = [Math.sin(t), 0, Math.cos(t)], ey = [0, 1, 0];
    const at = (s, w = 0) => [0, 1, 2].map((j) => PIV[j] + ex[j] * s + ez[j] * w);
    put(arm, obox(P, at(62), ex, ey, ez, 70, 4.5, 3.2, 2.5, 1.2));
    put(pin, obox(P, PIV, [1, 0, 0], [0, 0, 1], [0, 1, 0], 4, 4, 7, 3.6, 1.2));
    const rt = at(ROD, -3.2)[2];
    put(rod, prism(P, front, disc(0, 0, 2.6, 16), disc(0, 0, 1.6, 16), 27, rt));
    const h = at(HANG, -3.2), pz = h[2] - 44;
    put(hrod, prism(P, front, disc(h[0], 0, 1.6, 16), disc(h[0], 0, 0.8, 16), pz + 2, h[2]));
    put(plat, prism(P, front, disc(h[0], 0, 9), disc(h[0], 0, 7.6), pz, pz + 2));
    discs.forEach((d, k) => {
      if (k >= n) { d.sil.setAttribute("d", ""); d.cr.setAttribute("d", ""); return; }
      const z0 = pz + 2 + k * 3.6;
      put(d, prism(P, front, disc(h[0], 0, 11.5), disc(h[0], 0, 9.5), z0, z0 + 3.2));
      d.sil.classList.toggle("hi", k === n - 1);
    });
  }

  const B = register(stage, (_dt, now) => { draw(tval(th, now)); return !tdone(th, now); });
  bag.add(B.unregister);

  const slots = Array.from({ length: N }, (_, k) => P(PIV[0] + SLOT0 + k * SLOT, 0, PIV[2]));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    slots.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 26 && Math.abs(slots[best][1] - sy) < 95 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    n = a < 0 ? REST : a + 1;
    last = NaN;
    tset(th, ang(n), performance.now(), 0);
    read.textContent = a < 0 ? "rest" : `${12.5 * 2 ** n} kPa`;
    B.wake();
  }
  setActive(-1);
  draw(ang(REST));
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { play = v; last = NaN; tset(th, ang(n), performance.now(), 0); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "oedometer",
  means: "A soil press on a lever: the pointer along the arm loads weights on the hanger, and the arm tilts down toward it.",
  rules: [1, 4, 5, 8],
  range: [0.4, 1, 1.4],
  tour: [[160, 95], [221, 120], [275, 148], null],
  mount,
});
