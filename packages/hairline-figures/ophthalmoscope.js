/**
 * Ophthalmoscope: a knurled handle with a collar, a flat head with a sight
 * hole and a light window, and the toothed lens wheel standing out of the
 * head's side, its ring of lenses on show. The wheel turns so its marked lens
 * points toward the pointer, on a spring, and is bright while it answers;
 * the read-out is the lens power. At rest the sight hole is bright. The
 * slider is how stiffly the wheel follows.
 *
 * The pattern: a continuous aim on a spring (spotlights); the hit measures
 * from the wheel's fixed centre, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, rad, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const WX = 21, WZ = 74, WR = 13, REST = 35;
const at = (P, y, t, r) => P(WX + r * Math.cos(t), y, WZ + r * Math.sin(t));
const slab = (P, u0, v0, u1, v1, r, y) => rrect(u0, v0, u1, v1, r, 4).map((q) => P(q.u, y, q.v));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-8, -8, 0], [8, 8, 0], [-14, 0, 100], [WX + WR + 2, 0, WZ], [WX, 0, WZ - WR - 2], [0, 6, 100]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(7, 32), circ(5.8, 32), 0, 52));
  for (let k = 0; k < 6; k++) mk("path", { d: open(circ(7, 32).filter(front).map((q) => P(q.u, q.v, 14 + k * 5))), class: "nf lo" }, g);
  put(solid(g), prism(P, front, circ(8.5, 32), circ(7.3, 32), 52, 58));
  put(solid(g), prism(P, front, circ(5, 24), circ(4, 24), 58, 62));
  // the lens wheel, behind the head so the head hides its inner half
  const wheel = mk("path", { class: "sil" }, g), teeth = mk("path", { class: "lo" }, g);
  const holes = Array.from({ length: 8 }, (_, k) => mk("path", { class: k ? "nf lo" : "nf" }, g));
  // the head: a rounded slab facing down-left, with its sight hole and light window
  mk("path", { d: poly(hull(slab(P, -14, 60, 14, 100, 8, -5).concat(slab(P, -14, 60, 14, 100, 8, 5)))), class: "sil" }, g);
  mk("path", { d: poly(slab(P, -12.5, 61.5, 12.5, 98.5, 6.5, 5)), class: "nf lo" }, g);
  const sight = mk("path", { d: poly(circ(3, 20).map((q) => P(q.u - 3, 5, 90 + q.v))), class: "nf hi" }, g);
  mk("path", { d: poly(slab(P, -7, 66, 1, 72, 2, 5)), class: "nf lo" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  function draw() {
    const a = Math.round(sp.x * 10) / 10;
    if (a === last) return;
    last = a;
    const t0 = rad(a), body = [], tt = [];
    for (let i = 0; i < 48; i++) { const t = (i / 48) * Math.PI * 2; body.push(at(P, -3, t, WR), at(P, 3, t, WR)); }
    for (let i = 0; i < 64; i++) tt.push(at(P, 3, t0 + (i / 64) * Math.PI * 2, i % 2 ? WR : WR + 1.2));
    wheel.setAttribute("d", poly(hull(body)));
    teeth.setAttribute("d", poly(tt));
    holes.forEach((h, k) => {
      const t = t0 + (k / 8) * Math.PI * 2, cx = WX + 8 * Math.cos(t), cz = WZ + 8 * Math.sin(t);
      h.setAttribute("d", poly(circ(1.9, 14).map((q) => P(cx + q.u, 3, cz + q.v))));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const c0 = P(WX, 0, WZ), dx = P(WX + 1, 0, WZ), dz = P(WX, 0, WZ + 1);
  function retarget(target) {
    sp.t = target;
    over = target !== REST;
    wheel.classList.toggle("hi", over);
    sight.classList.toggle("hi", !over);
    const d = Math.round(((((sp.t % 360) + 540) % 360) - 180) / 15);
    read.textContent = over ? (d > 0 ? "+" : "") + d + "D" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const vx = p[0] - c0[0], vy = p[1] - c0[1];
      if (Math.hypot(vx, vy) > 150) return retarget(REST);
      // the pointer's direction, read in the wheel's own plane
      const ex = [dx[0] - c0[0], dx[1] - c0[1]], ez = [dz[0] - c0[0], dz[1] - c0[1]];
      const det = ex[0] * ez[1] - ex[1] * ez[0], u = (vx * ez[1] - vy * ez[0]) / det, w = (ex[0] * vy - ex[1] * vx) / det;
      let t = (Math.atan2(w, u) * 180) / Math.PI;
      t = sp.t + ((((t - sp.t) % 360) + 540) % 360) - 180;
      retarget(Math.abs(t - REST) < 0.5 ? REST + 0.6 : t);
    },
    leave: () => retarget(REST),
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget(REST);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "ophthalmoscope",
  means: "An ophthalmoscope: its toothed lens wheel turns its marked lens toward the pointer, and the read-out gives the power.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 120], [300, 230], [150, 240], null],
  mount,
});
