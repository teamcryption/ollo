/**
 * Baitcasting reel: two round side plates on a foot, the spool between them
 * showing over the frame, a level-wind bar across the front, and on the near
 * plate a star drag under a double crank with a knob at each end. The
 * pointer is where the hand is: the crank turns on a spring to point at it,
 * the spool winds with it, and the read-out gives the spool's speed. At rest
 * the crank leans up and back and the level-wind bar is the bright mark.
 * The slider is the spring's stiffness.
 *
 * The pattern: a continuous aim round one fixed hub (spotlights' spring, on
 * an angle); the hit is a fixed disc round the hub's rest position.
 */
const {
  Cam, clamp, fit, facing, fillet, hull, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HX = 4, HY = 22, HZ = 14, ARM = 12, SX = 2, SZ = 14, SR = 10, REST = 2.2, RATIO = 6.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 4.1);
  fit(C, [[-16, -20, -6], [18, 20, -6], [-16, -20, 26], [18, 20, 26], [HX, HY + 8, HZ + ARM + 4], [HX, HY + 8, HZ - ARM - 4], [HX - ARM - 4, HY + 8, HZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const xz = (cx, y, cz, R, n = 28) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return P(cx + R * Math.cos(a), y, cz + R * Math.sin(a));
  });
  const plateRing = rrect(-16, 0, 18, 26, 12, 6);
  const plate = (y0, y1) => {
    const s = solid(g);
    s.sil.setAttribute("d", poly(hull(plateRing.map((q) => P(q.u, y0, q.v)).concat(plateRing.map((q) => P(q.u, y1, q.v))))));
    s.cr.setAttribute("d", poly(rrect(-14.5, 1.5, 16.5, 24.5, 10.5, 6).map((q) => P(q.u, y1, q.v))));
    return s;
  };

  // back to front: foot, far plate, spool, level-wind, near plate, star drag, crank
  put(solid(g), prism(P, front, ...rings(-14, -3, 14, 3, 1.5, 0.6), -6, -3));
  put(solid(g), prism(P, front, ...rings(-4, -3, 4, 3, 1.5, 0.6), -3, 1));
  plate(-20, -16);
  mk("path", { class: "sil", d: poly(hull(xz(SX, -16, SZ, SR).concat(xz(SX, 16, SZ, SR)))) }, g);
  const marks = mk("path", { class: "nf lo" }, g);
  const lw = solid(g);
  put(lw, prism(P, front, ...rings(15, -16, 21, 16, 2, 0.6), 3, 8));
  plate(16, 20);
  const star = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 4 : 7; return [HX + r * Math.cos(a), HZ + r * Math.sin(a)]; });
  mk("path", { d: poly(fillet(star, star.map((_, i) => (i % 2 ? 0.8 : 1.4)), 3).map(([x, z]) => P(x, 21, z))) }, g);
  const arm = mk("path", { class: "sil" }, g);
  const knobs = [0, 1].map(() => mk("path", { class: "sil" }, g));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false, peak = 0;
  function draw(a) {
    if (a === last) return;
    last = a;
    const ends = [1, -1].map((s) => [HX + s * ARM * Math.cos(a), HZ + s * ARM * Math.sin(a)]);
    const R = 1.8 * C.S, pts = [];
    for (const [x, z] of ends) { const q = P(x, 23, z); for (let i = 0; i < 12; i++) pts.push([q[0] + R * Math.cos(i * 0.5236), q[1] + R * Math.sin(i * 0.5236)]); }
    arm.setAttribute("d", poly(hull(pts)));
    ends.forEach(([x, z], i) => knobs[i].setAttribute("d", poly(hull(xz(x, 23, z, 3.4, 16).concat(xz(x, 30, z, 3.4, 16))))));
    const d0 = ends[0][0] * 0.61 + ends[0][1] * 0.5, d1 = ends[1][0] * 0.61 + ends[1][1] * 0.5;
    if (d0 > d1) knobs[1].after(knobs[0]); else knobs[0].after(knobs[1]);
    let m = "";
    for (let k = 0; k < 3; k++) {
      const f = a * 2 + (k * 2 * Math.PI) / 3, c = Math.cos(f), s = Math.sin(f);
      if (0.61 * c + 0.5 * s > 0.15) m += seg(P(SX + SR * c, -15, SZ + SR * s), P(SX + SR * c, 15, SZ + SR * s));
    }
    marks.setAttribute("d", m);
  }
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    draw(sp.x);
    peak = Math.max(peak, Math.abs(sp.v));
    if (over) read.textContent = Math.round((peak * 60 * RATIO) / (2 * Math.PI)) + " rpm";
    return m;
  });
  bag.add(B.unregister);

  // the hit: a fixed disc round the hub; the angle is read in the crank's own plane
  const o = P(HX, 23, HZ), ex = P(HX + 1, 23, HZ), ez = P(HX, 23, HZ + 1);
  const a1 = ex[0] - o[0], b1 = ez[0] - o[0], a2 = ex[1] - o[1], b2 = ez[1] - o[1], det = a1 * b2 - b1 * a2;
  function hit([sx, sy]) {
    const dx = sx - o[0], dy = sy - o[1];
    if (Math.hypot(dx, dy) > 130 || Math.hypot(dx, dy) < 4) return null;
    return Math.atan2((a1 * dy - a2 * dx) / det, (b2 * dx - b1 * dy) / det);
  }
  function set(a) {
    over = a !== null;
    const tgt = over ? a : REST;
    if (over) peak = 0;
    sp.t = sp.t + Math.atan2(Math.sin(tgt - sp.t), Math.cos(tgt - sp.t));
    lw.sil.classList.toggle("hi", !over);
    knobs[0].classList.toggle("hi", over);
    if (!over) read.textContent = "rest";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "baitcaster",
  means: "A baitcasting reel: the crank turns to point at the pointer, the spool winds with it, and the read-out gives its speed.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[226, 211], [180, 143], [150, 200], null],
  mount,
});
