/**
 * Formula maker: a countertop formula dispenser, a drip tray and a back
 * column carrying a deep head with a powder hopper on top and a spout under
 * it, a feeding bottle standing on the tray. The nearer the pointer comes to
 * the bottle, the higher the milk line rises, with a stream from the spout
 * while it fills. At rest the bottle stands a third full, its line bright.
 * The slider is how full the bottle can get.
 *
 * The pattern: one continuous answer (a spring on the level), hit from the
 * rest pose's box and the bottle's rest point, which never move.
 */
const {
  Cam, circ, clamp, fit, hull, lerp, open, poly, proj, rrect, run, facing, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 20, BY = 24, BR = 6.5, Z0 = 4, ZB = 30, REST = 0.2, ML = 260;
const area = (q) => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const at0 = (x, y) => (u, v, w) => [x + u, y + v, w];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[0, 0, 0], [40, 36, 0], [40, 0, 0], [0, 36, 0], [20, 10, 86], [40, 30, 68], [0, 30, 68]], 200, 166);
  const P = proj(C), front = facing(C), SG = Math.sign(area(rrect(0, 0, 9, 9, 2).map((q) => P(q.u, q.v, 0))));
  function slab(s, ring, inner, w0, w1, f) {
    const at = (r, w) => r.map((q) => P(...f(q.u, q.v, w))), B = at(ring, w1), top = area(B) * SG > 0;
    put(s, { sil: poly(hull(at(ring, w0).concat(B))), crease: inner ? poly(at(inner, top ? w1 : w0)) : "" });
  }
  const up = at0(0, 0), g = mk("g", {}, svg);
  slab(solid(g), rrect(0, 0, 40, 36, 8, 6), rrect(1.8, 1.8, 38.2, 34.2, 6.2, 6), 0, Z0, up);
  slab(solid(g), rrect(6, 18, 34, 34, 5), rrect(7.5, 19.5, 32.5, 32.5, 3.5), Z0, Z0 + 0.6, up);
  slab(solid(g), rrect(2, 0, 38, 14, 7, 6), null, Z0, 54, up);
  slab(solid(g), rrect(2, 0, 38, 30, 8, 6), rrect(3.6, 1.6, 36.4, 28.4, 6.4, 6), 54, 68, up);
  slab(solid(g), circ(2.6, 16), circ(1.6, 16), 0, 1.4, (u, v, w) => [31 + v, 30 + w, 61 + u]);
  slab(solid(g), circ(10, 32), circ(8.8, 32), 68, 82, at0(20, 10));
  slab(solid(g), circ(11, 32), circ(9.6, 32), 82, 85, at0(20, 10));
  slab(solid(g), circ(2.4, 16), circ(1.4, 16), 49, 54, at0(BX, BY));
  slab(solid(g), circ(BR, 32), null, Z0 + 0.6, ZB, at0(BX, BY));
  slab(solid(g), circ(4.8, 28), circ(3.4, 28), ZB, ZB + 3.5, at0(BX, BY));
  const line = mk("path", { class: "nf hi" }, g), stream = solid(g);
  const lip = run(circ(BR, 32).map((q) => ({ ...q, u: q.u + BX, v: q.v + BY })), front);

  const sp = spring(0);
  let last = NaN, flow = false, drawnFlow = null;
  function draw(t) {
    const f = lerp(REST, amt, t);
    if (f === last && flow === drawnFlow) return;
    last = f; drawnFlow = flow;
    line.setAttribute("d", open(lip.map((q) => P(q.u, q.v, Z0 + 2 + f * (ZB - Z0 - 5)))));
    if (flow) slab(stream, circ(0.9, 12), null, ZB + 1, 49, at0(BX, BY));
    else put(stream, { sil: "", crease: "" });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 1)); return m; });
  bag.add(B.unregister);
  draw(0);

  const R = [[0, 0, 0], [40, 36, 0], [40, 0, 0], [0, 36, 0], [20, 10, 86], [40, 30, 68], [0, 30, 68]].map((p) => P(...p));
  const xs = R.map((q) => q[0]), ys = R.map((q) => q[1]);
  const bx = [Math.min(...xs) - 10, Math.max(...xs) + 10], by = [Math.min(...ys) - 10, Math.max(...ys) + 10];
  const bp = P(BX, BY + BR, 18), D = by[1] - by[0];
  function move([sx, sy]) {
    const inside = sx > bx[0] && sx < bx[1] && sy > by[0] && sy < by[1];
    sp.t = inside ? clamp(1.25 - (1.5 * Math.hypot(sx - bp[0], sy - bp[1])) / D, 0, 1) : 0;
    flow = inside && sp.t > 0.05;
    read.textContent = inside ? Math.round((lerp(REST, amt, sp.t) * ML) / 10) * 10 + "ml" : "rest";
    B.wake();
  }
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave: () => { sp.t = 0; flow = false; read.textContent = "rest"; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amt = v; last = NaN; draw(clamp(sp.x, 0, 1)); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "formulamaker",
  means: "A formula dispenser with a bottle on its tray: near the bottle, the spout pours and the milk line rises.",
  rules: [1, 3, 5, 6, 8],
  range: [0.6, 0.9, 1],
  tour: [[174, 226], [240, 248], [216, 70], null],
  mount,
});
