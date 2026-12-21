/**
 * Bike puncture: a bicycle wheel off its frame, standing in a repair stand
 * by its axle, spokes and hub inside the rim, and the inner tube pulled out
 * of the tyre between two tyre levers. The pointer picks a place round the
 * wheel: the tube bulges out there, most under the pointer and less to each
 * side, staggered from it, and the levers slide round to bracket it. At rest
 * the tube loops out at the top right and the levers are bright.
 *
 * The pattern: one of many round a ring; the hit solves the pointer onto the
 * wheel's own fixed plane.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = 40, CZ = 36, WY = 20, RO = 28, RI = 21.5, K = 16, BH = 15, REST = 2, FALL = [1, 0.62, 0.24];
const TAU = Math.PI * 2, ang = (k) => (k / K) * TAU;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[0, 0, 0], [80, 40, 0], [80, 0, 0], [0, 40, 0], [CX, WY, CZ + RO + BH + 4], [CX - RO - BH, WY, CZ], [CX + RO + BH, WY, CZ]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const at = (r, a, y) => P(CX + r * Math.cos(a), y, CZ + r * Math.sin(a));
  const ring = (r, y, n = 48) => Array.from({ length: n }, (_, i) => at(r, (i / n) * TAU, y));
  const area = (p) => p.reduce((s, q, i) => { const o = p[(i + 1) % p.length]; return s + q[0] * o[1] - o[0] * q[1]; }, 0);
  const annulus = (outer, inner) => poly(outer) + poly(area(outer) * area(inner) > 0 ? inner.slice().reverse() : inner);

  box(0, 0, 80, 40, 0, 4, 8, 2);
  box(CX - 3, 8, CX + 3, 12, 4, CZ + 3, 1.5, 0.6);     // the far upright of the stand
  // spokes, hub, then the tyre as a ring with the rim showing inside it
  let spokes = "";
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + (i % 2 ? 0.12 : 0); const h = at(3, a + (i % 2 ? 0.6 : -0.6), WY + (i % 2 ? 1.5 : -1.5)), r = at(RI - 1, a, WY); spokes += "M" + h + "L" + r; }
  mk("path", { class: "nf lo", d: spokes }, g);
  mk("path", { d: poly(hull(ring(4, WY - 3, 20).concat(ring(4, WY + 3, 20)))), class: "sil" }, g);
  const tyre = mk("path", { class: "sil", d: annulus(hull(ring(RO, WY - 3).concat(ring(RO, WY + 3))), ring(RI, WY + 3)) }, g);
  mk("path", { class: "nf lo", d: poly(ring(RI + 2.2, WY + 3)) + poly(ring(RO - 1.4, WY + 3)) }, g);
  const tube = mk("path", { class: "sil" }, g);
  const levers = [mk("path", { class: "sil" }, g), mk("path", { class: "sil" }, g)];
  box(CX - 3, 28, CX + 3, 32, 4, CZ + 3, 1.5, 0.6);    // the near upright, over the axle end
  mk("path", { class: "nf", d: poly(hull(ring(2.2, 32, 14).concat(ring(2.2, 27, 14)))) }, g);

  const bul = Array.from({ length: K }, (_, k) => tween(BH * (FALL[cd(k, REST)] || 0)));
  const lev = tween(ang(REST));
  let levT = ang(REST);
  function cd(a, b) { const d = Math.abs(a - b) % K; return Math.min(d, K - d); }
  function bAt(a, vals) {
    const f = ((a / TAU) * K + K) % K, i = Math.floor(f), t = f - i, s = (1 - Math.cos(t * Math.PI)) / 2;
    return vals[i % K] * (1 - s) + vals[(i + 1) % K] * s;
  }

  let last = "";
  function draw(now) {
    const vals = bul.map((t) => tval(t, now)), la = tval(lev, now), key = vals.join() + la;
    if (key === last) return;
    last = key;
    let d = "", run = [];
    const flush = () => { if (run.length > 2) d += poly(run.map((q) => at(q[0] + 1.7, q[1], WY + 3.6)).concat(run.slice().reverse().map((q) => at(q[0] - 1.7, q[1], WY + 3.6)))); run = []; };
    for (let i = 0; i <= 192; i++) { const a = (i / 192) * TAU, b = bAt(a, vals); if (b > 0.4) run.push([RI + 1 + b, a]); else flush(); }
    flush();
    tube.setAttribute("d", d);
    [-0.62, 0.62].forEach((o, j) => {
      const a = la + o, w = 0.035;
      levers[j].setAttribute("d", poly([at(RI - 1, a - w, WY + 4.4), at(RO + 12, a - w * 0.5, WY + 4.4), at(RO + 12, a + w * 0.5, WY + 4.4), at(RI - 1, a + w, WY + 4.4)]));
    });
  }

  const B = register(stage, (_dt, now) => { draw(now); return bul.some((t) => !tdone(t, now)) || !tdone(lev, now); });
  bag.add(B.unregister);

  // the hit: solve the pointer onto the wheel's plane, then take the angle
  const o = P(CX, WY, CZ), ex = P(CX + 1, WY, CZ), ez = P(CX, WY, CZ + 1);
  const ax = [ex[0] - o[0], ex[1] - o[1]], az = [ez[0] - o[0], ez[1] - o[1]], det = ax[0] * az[1] - ax[1] * az[0];
  function hit([sx, sy]) {
    const dx = sx - o[0], dy = sy - o[1], u = (dx * az[1] - dy * az[0]) / det, v = (ax[0] * dy - ax[1] * dx) / det, r = Math.hypot(u, v);
    if (r < 8 || r > RO + BH + 6) return -1;
    return ((Math.round((Math.atan2(v, u) / TAU) * K) % K) + K) % K;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), A = a < 0 ? REST : a;
    act = a;
    bul.forEach((t, k) => tset(t, BH * (FALL[cd(k, A)] || 0), now, cd(k, A) * stag));
    let target = ang(A);
    while (target - levT > Math.PI) target -= TAU;
    while (levT - target > Math.PI) target += TAU;
    levT = target;
    tset(lev, target, now, 0);
    tube.classList.toggle("hi", a >= 0);
    levers.forEach((l) => l.classList.toggle("hi", a < 0));
    read.textContent = a < 0 ? "rest" : "0 psi";
    last = "";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bikepuncture",
  means: "A bike wheel in a repair stand: the inner tube pulls out of the tyre where the pointer is, between two tyre levers.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[147, 131], [195, 96], [242, 178], null],
  mount,
});
