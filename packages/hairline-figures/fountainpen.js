/**
 * Fountain pen: a piston filler lying on its side, a turning knob at the
 * back, a barrel with an ink window, a tapered grip and nib, and a clipped
 * cap over the front. The nearer the pointer comes to the piston knob, the
 * further the cap slides off the nib and then the knob draws back, pulling
 * the ink up the window. At rest the cap sits loose, bright; answering, the
 * bright goes to the ink's edge. The slider is how much ink the piston draws.
 *
 * The pattern: one continuous answer, staged (a spring), hit from the rest
 * pose's box and the knob's rest point, which never move.
 */
const {
  Cam, circ, clamp, fit, hull, lerp, open, poly, proj, rad, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 6, RB = 5, RC = 5.7, CAP0 = 3, CAPN = 34, INK0 = 0.25;
const area = (q) => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const ax = (x0) => (u, v, w) => [x0 + w, u, ZC + v];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-7, -7, 0], [-7, 7, 0], [-7, 0, 13], [93 + CAPN, 7, 0], [93 + CAPN, -7, 0], [93 + CAPN, 0, 15]], 200, 166);
  const P = proj(C), SG = Math.sign(area(rrect(0, 0, 9, 9, 2).map((q) => P(q.u, q.v, 0))));
  function slab(s, ring, inner, w0, w1, f) {
    const at = (r, w) => r.map((q) => P(...f(q.u, q.v, w))), B = at(ring, w1), top = area(B) * SG > 0;
    put(s, { sil: poly(hull(at(ring, w0).concat(B))), crease: inner ? poly(at(inner, top ? w1 : w0)) : "" });
  }
  const g = mk("g", {}, svg);
  const stem = solid(g), knob = solid(g);
  slab(solid(g), circ(RB, 32), circ(RB - 1, 32), 0, 49, ax(9));
  const surf = (x, s, r = RB + 0.05) => { const a = rad(39) + s / r; return P(x, r * Math.cos(a), ZC + r * Math.sin(a)); };
  mk("path", { class: "nf lo", d: poly(rrect(36, -3.4, 54, 3.4, 3).map((q) => surf(q.u, q.v))) }, g);
  const ink = mk("path", { class: "nf" }, g);
  const ring = (x, r, sq = 1, dz = 0) => circ(r, 28).map((q) => P(x, q.u, ZC + dz + q.v * sq));
  put(solid(g), { sil: poly(hull(ring(58, 4.4).concat(ring(70, 3.4)))), crease: "" });
  const nibPts = ring(68, 3, 0.45, 1).concat([P(76, -3.3, ZC + 1.6), P(76, 3.3, ZC + 1.6), P(86, 0, ZC + 0.6)]);
  put(solid(g), { sil: poly(hull(nibPts)), crease: seg(P(77, 0, ZC + 2.3), P(84.5, 0, ZC + 1.1)) });
  const cap = solid(g), clip = solid(cap.g), fin = solid(cap.g);

  const sp = spring(0);
  let last = NaN;
  function draw(t) {
    const c = clamp(t * 1.7, 0, 1), k = clamp((t - 0.35) / 0.65, 0, 1), f = lerp(INK0, amt, k);
    const key = c + "|" + f;
    if (key === last) return;
    last = key;
    const off = lerp(CAP0, CAPN, c), back = 6 * k;
    slab(knob, circ(4.3, 28), circ(3.3, 28), -back - 1, 9 - back * 0.2, ax(0));
    slab(stem, circ(2.4, 20), circ(1.4, 20), -back - 3, -back - 1, ax(0));
    slab(cap, circ(RC, 32), circ(RC - 1, 32), 0, 34, ax(56 + off));
    slab(fin, circ(3.6, 24), circ(2.6, 24), 34, 36, ax(56 + off));
    slab(clip, rrect(6, -1.1, 28, 1.1, 1), null, RC - 0.4, RC + 1.4, (u, v, w) => [56 + off + u, v, ZC + w]);
    const xl = lerp(37.5, 52.5, f);
    ink.setAttribute("d", open([-3, -1.5, 0, 1.5, 3].map((s) => surf(xl, s))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 1)); return m; });
  bag.add(B.unregister);
  draw(0);

  const R = [[-3, -6, 0], [-3, 6, 12], [95, -6, 0], [95, 6, 12], [-3, 0, 13], [95, 0, 14]].map((p) => P(...p));
  const xs = R.map((q) => q[0]), ys = R.map((q) => q[1]);
  const bx = [Math.min(...xs) - 12, Math.max(...xs) + 12], by = [Math.min(...ys) - 24, Math.max(...ys) + 24];
  const kp = P(3, 0, ZC + 4), D = bx[1] - bx[0];
  let on = null;
  function setOn(o) {
    if (o === on) return;
    on = o;
    cap.sil.classList.toggle("hi", !o);
    ink.classList.toggle("hi", o);
  }
  function move([sx, sy]) {
    const inside = sx > bx[0] && sx < bx[1] && sy > by[0] && sy < by[1];
    sp.t = inside ? clamp(1.25 - (1.5 * Math.hypot(sx - kp[0], sy - kp[1])) / D, 0, 1) : 0;
    setOn(inside);
    const k = clamp((sp.t - 0.35) / 0.65, 0, 1);
    read.textContent = inside ? (lerp(INK0, amt, k) * 1.4).toFixed(1) + "ml" : "rest";
    B.wake();
  }
  setOn(false);
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave: () => { sp.t = 0; setOn(false); read.textContent = "rest"; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amt = v; last = NaN; draw(clamp(sp.x, 0, 1)); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "fountainpen",
  means: "A piston fountain pen: near the knob, the cap slides off the nib and the piston draws ink up the barrel's window.",
  rules: [1, 3, 4, 5, 6, 8],
  range: [0.6, 0.85, 1],
  tour: [[75, 90], [167, 133], [235, 168], null],
  mount,
});
