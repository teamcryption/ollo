/**
 * Cardiology: a hospital bed with head and foot boards, mattress, pillow and
 * a folded blanket, and an ECG monitor on a pole behind its head. The trace
 * on the monitor is the bright mark. The pointer's place along the bed sets
 * the heart rate, from slow at the head to fast at the foot, and the beats on
 * the trace crowd together or spread apart. At rest it shows a calm 72. The
 * slider is the fastest rate.
 */
const { Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj, disposer, flatDot, mk, place, pointer, put, register, solid } = HL;

const S = 2.2, SX = -50, Y0 = -31, Y1 = 3, ZB = 63, REST = 72;
const BEAT = [[-3, 0], [-2.2, 1.2], [-1.4, 0], [-0.7, 0], [-0.4, -1.6], [0, 12], [0.45, -4], [0.9, 0], [2, 1.8], [3, 0]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-58, -32, 0], [44, 12, 0], [-58, 12, 0], [44, -32, 0], [-52, -34, 82], [-52, 7, 82]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ring = (r, cx, cy, z, n = 24) => circ(r, n).map((q) => P(cx + q.u, cy + q.v, z));
  const cyl = (cx, cy, r0, z0, r1, z1) => { const s = solid(g); s.sil.setAttribute("d", poly(hull(ring(r0, cx, cy, z0).concat(ring(r1, cx, cy, z1))))); return s; };

  // the monitor: a wheeled stand, a pole and the screen facing the bed
  box(-60, -22, -46, -6, 0, 2.5, 4, 1.2);
  cyl(-53, -14, 1.6, 2, 1.6, 52);
  const mon = box(-55, -34, -50, 7, 50, 82, 3, 1);
  mk("path", { class: "nf lo", d: poly(fillet([P(SX, Y0 - 1, 53), P(SX, Y1 + 1, 53), P(SX, Y1 + 1, 79), P(SX, Y0 - 1, 79)], [2, 2, 2, 2], 3)) + seg(P(SX, Y0, 76), P(SX, Y0 + 6, 76)) }, mon.g);
  const trace = mk("path", { class: "nf hi" }, mon.g);
  // the bed: headboard, undercarriage on casters, frame, mattress, pillow, blanket, footboard
  box(-44, -17, -40, 11, 10, 40, 2, 0.7);
  for (const [x, y] of [[-30, -12], [30, -12], [-30, 7], [30, 7]]) place(flatDot(g, C, 1.6, "dot off"), P(x, y, 0));
  box(-30, -12, 30, 7, 2, 10, 2.5, 1);
  box(-40, -17, 40, 11, 10, 15, 2.5, 1);
  const mat = box(-39, -16, 39, 10, 15, 21, 4, 1.4);
  mk("path", { class: "nf lo", d: open([P(4, -16, 21), P(4, 10, 21), P(4, 10, 15)]) + open([P(8, -16, 21.6), P(8, 10, 21.6), P(8, 10, 15)]) }, mat.g);
  box(-37, -12, -25, 6, 21, 25.5, 3.5, 1.2);
  box(40, -17, 44, 11, 10, 31, 2, 0.7);

  const bpm = spring(REST);
  let last = NaN;
  function draw() {
    if (Math.abs(bpm.x - last) < 0.2) return;
    last = bpm.x;
    const n = bpm.x / 22, sp = (Y1 - Y0) / n, pts = [[Y0, 0]];
    for (let k = 0; k < n + 1; k++) {
      const c = Y0 + 2 + (k + 0.5) * sp;
      for (const [u, h] of BEAT) { const y = c + u * Math.min(1, sp / 7); if (y > Y0 && y < Y1 && y > pts[pts.length - 1][0]) pts.push([y, h]); }
    }
    pts.push([Y1, 0]);
    trace.setAttribute("d", open(pts.map(([y, h]) => P(SX, y, ZB + h))));
  }
  const B = register(stage, (dt) => { const m = stepS(bpm, dt); draw(); return m; });
  bag.add(B.unregister);

  let cur = -1;
  function set(t) {
    bpm.t = t < 0 ? REST : 48 + t * (max - 48);
    read.textContent = t < 0 ? "rest" : Math.round(bpm.t) + " bpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 15);
      cur = x < -46 || x > 48 || y < -24 || y > 18 ? -1 : clamp((x + 40) / 80, 0, 1);
      set(cur);
    },
    leave: () => set((cur = -1)),
  }));
  bag.add(() => svg.replaceChildren());
  set(-1);
  return { set: (v) => { max = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "cardiology",
  means: "A hospital bed with an ECG monitor: the pointer's place along the bed sets the heart rate, and the beats on the trace crowd or spread.",
  rules: [1, 3, 5, 8],
  range: [110, 150, 190],
  tour: [[150, 215], [242, 251], [270, 245], null],
  mount,
});
