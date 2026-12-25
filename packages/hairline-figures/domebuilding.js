/**
 * Dome hall: a round hall on three steps, a ring of columns under a flat
 * cornice, and a ribbed dome on a drum of arched windows. The dome lifts off
 * the hall as the pointer comes near, and turns with it from side to side, so
 * the gallery inside shows. At rest it sits closed, its lantern bright. The
 * slider is how high the dome may lift.
 *
 * The pattern: two springs where the pointer is, a lift with a falloff and a
 * turn; the hit is measured from the closed dome's place, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 54, STEPS = 3, SH = 2.6, Z0 = STEPS * SH, COL = 24, Z1 = Z0 + COL, Z2 = Z1 + 5, N = 16, RC = 41, CELL = 31;
const RD = 29, BAND = 12, DH = 29, LR = 5, LH = 8, TOP = Z2 + 3, V = Math.PI / 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value, at = null;
  const C = Cam(45, 0.5, 1.92);
  const ext = [];
  for (let i = 0; i < 24; i++) ext.push([R * Math.cos(i * Math.PI / 12), R * Math.sin(i * Math.PI / 12), 0]);
  fit(C, [...ext, [0, 0, TOP + BAND + DH + LH + 7 + 24]], 200, 160);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const disc = (r, x = 0, y = 0, n = 56) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (p, r, z0, z1, x = 0, y = 0, b = 1.4, n = 56) => put(solid(p), prism(P, front, disc(r, x, y, n), disc(r - b, x, y, n), z0, z1));
  const on = (r, a, z) => P(r * Math.cos(a), r * Math.sin(a), z);
  // an arched opening on a drum, centred on the angle a
  const arch = (r, a, w, z0, z1) => {
    const pts = [on(r, a - w, z0)];
    for (let i = 0; i <= 10; i++) { const t = Math.PI * (1 - i / 10); pts.push(on(r, a + w * Math.cos(t), z1 + w * r * Math.sin(t))); }
    return open(pts.concat([on(r, a + w, z0)]));
  };

  // the steps, the columns behind, the round wall with its door, the columns in front
  for (let i = 0; i < STEPS; i++) drum(g, R - i * 3.4, i * SH, (i + 1) * SH);
  const cols = Array.from({ length: N }, (_, i) => (i + 0.5) * Math.PI * 2 / N).map((a) => [RC * Math.cos(a), RC * Math.sin(a)]);
  cols.sort((p, q) => p[0] + p[1] - q[0] - q[1]);
  const column = ([x, y]) => {
    drum(g, 3.4, Z0, Z0 + 1.6, x, y, 0.8, 20);
    drum(g, 2.2, Z0 + 1.6, Z1 - 1.6, x, y, 0.6, 20);
    drum(g, 3.4, Z1 - 1.6, Z1, x, y, 0.8, 20);
  };
  cols.filter(([x, y]) => x + y <= 0).forEach(column);
  drum(g, CELL, Z0, Z1);
  mk("path", { class: "nf", d: arch(CELL, V, 0.15, Z0, Z0 + 13) + seg(on(CELL, V, Z0), on(CELL, V, Z0 + 17.5)) }, g);
  mk("path", { class: "nf lo", d: [-0.78, 0.78].map((d) => arch(CELL, V + d, 0.11, Z0 + 6, Z0 + 13) + seg(on(CELL, V + d - 0.11, Z0 + 6), on(CELL, V + d + 0.11, Z0 + 6))).join("") }, g);
  cols.filter(([x, y]) => x + y > 0).forEach(column);
  drum(g, 46, Z1, Z2, 0, 0, 2);
  drum(g, RD + 1.5, Z2, TOP, 0, 0, 1.2);
  // the open well under the dome: the gallery rail and niches on its far wall
  const RI = RD - 2.5, c = P(0, 0, TOP), ex = P(RI * Math.SQRT1_2, -RI * Math.SQRT1_2, TOP)[0] - c[0];
  const inside = ([x, y]) => ((x - c[0]) / ex) ** 2 + ((y - c[1]) / (ex / 2)) ** 2 < 1;
  const arc = (z) => open(Array.from({ length: 81 }, (_, i) => on(RI, V + Math.PI / 2 + (i / 80) * Math.PI, z)).filter(inside));
  mk("path", { class: "nf", d: poly(ringAt(P, disc(RI), TOP)) }, g);
  const niches = [-0.9, -0.54, -0.18, 0.18, 0.54, 0.9].map((d) => seg(on(RI, V + Math.PI + d, TOP), on(RI, V + Math.PI + d, TOP - 6)));
  mk("path", { class: "nf lo", d: arc(TOP - 6) + arc(TOP - 8.5) + arc(TOP - 17) + niches.join("") }, g);

  // the dome: drum, shell and lantern, one part
  const dome = mk("g", {}, g), body = mk("path", { class: "sil" }, dome), rim = mk("path", { class: "nf" }, dome);
  const marks = mk("path", { class: "nf lo" }, dome), lamp = mk("path", { class: "sil" }, dome), cap = mk("path", { class: "nf lo" }, dome);
  const lift = spring(0), turn = spring(0);
  const prof = (t) => [RD * Math.cos(t), DH * Math.sin(t)];
  let last = "";
  function draw() {
    const key = lift.x.toFixed(3) + "," + turn.x.toFixed(4);
    if (key === last) return;
    last = key;
    const z = TOP + lift.x, zb = z + BAND, zl = zb + DH - 0.6, a0 = turn.x * Math.PI / 180;
    const pts = [...ringAt(P, disc(RD), z)];
    for (let i = 0; i <= 12; i++) { const [r, h] = prof(i / 12 * Math.PI / 2); pts.push(...ringAt(P, disc(Math.max(r, 0.1)), zb + h)); }
    pts.push(...ringAt(P, disc(RD + 0.5), zb - 1), ...ringAt(P, disc(RD + 0.5), zb + 0.6));
    body.setAttribute("d", poly(hull(pts)));
    const half = (r, h) => open(Array.from({ length: 41 }, (_, i) => on(r, V - Math.PI / 2 + i / 40 * Math.PI, h)));
    rim.setAttribute("d", half(RD + 0.5, zb - 1));
    let d = half(RD, zb + 1.4);
    for (let i = 0; i < 12; i++) {
      const a = a0 + i * Math.PI / 6, f = Math.cos(a - V);
      if (f > 0.25) d += arch(RD, a, 0.1, z + 2.6, z + 6.6) + seg(on(RD, a - 0.1, z + 2.6), on(RD, a + 0.1, z + 2.6));
      // a rib shows where the shell's normal turns to the camera
      const rib = [], b = a + Math.PI / 12, fb = Math.cos(b - V);
      for (let k = 0; k <= 16; k++) { const t = k / 16 * 1.4; if (Math.cos(t) * fb * 0.866 + Math.sin(t) * 0.5 > 0.02) { const [r, h] = prof(t); rib.push(on(r, b, zb + h + (k ? 0 : 1.4))); } }
      if (rib.length > 1) d += open(rib);
    }
    marks.setAttribute("d", d);
    const lp = [...ringAt(P, disc(LR, 0, 0, 28), zl)];
    for (let i = 0; i <= 5; i++) { const t = i / 5 * Math.PI / 2; lp.push(...ringAt(P, disc(LR * Math.cos(t) + 0.1, 0, 0, 28), zl + LH + 6 * Math.sin(t))); }
    lamp.setAttribute("d", poly(hull(lp)));
    let e = open(Array.from({ length: 21 }, (_, i) => on(LR, V - Math.PI / 2 + i / 20 * Math.PI, zl + LH)));
    for (let i = 0; i < 8; i++) { const a = a0 + i * Math.PI / 4; if (Math.cos(a - V) > 0.2) e += seg(on(LR, a, zl + 1.5), on(LR, a, zl + LH - 1)); }
    cap.setAttribute("d", e);
  }

  const B = register(stage, (dt) => { const m = stepS(lift, dt), n = stepS(turn, dt); draw(); return m || n; });
  bag.add(B.unregister);
  const mid = P(0, 0, TOP);
  function move(p) {
    const dd = p ? Math.hypot((p[0] - mid[0]) / 1.2, p[1] - mid[1]) : 999;
    at = dd < 135 ? p : null;
    lift.t = at ? max * clamp(1.25 - dd / 135, 0.31, 1) : 0;
    turn.t = at ? clamp((at[0] - mid[0]) / 90, -1, 1) * 90 : 0;
    body.classList.toggle("hi", !!at);
    lamp.classList.toggle("hi", true);
    read.textContent = at ? Math.round(turn.t) + "°" : "rest";
    B.wake();
  }
  move(null);
  bag.add(pointer(stage, { move, leave: () => move(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; move(at); }, destroy: bag.dispose };
}

hairline({
  name: "domebuilding",
  means: "A round hall ringed with columns: its ribbed dome lifts as the pointer comes near and turns with it from side to side.",
  rules: [1, 3, 5, 8],
  range: [14, 20, 24],
  tour: [[160, 140], [238, 134], [200, 117], null],
  mount,
});
