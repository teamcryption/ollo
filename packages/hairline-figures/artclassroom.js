/**
 * Art classroom: six easels in a ring round a still life, a stepped round
 * plinth with a jug of flowers and fruit. The pointer is what the class
 * turns to: every easel swings on its own spring to face it, so canvases
 * that showed their backs show their pictures, and the nearest easel is
 * bright. At rest they face the plinth, each a little askew. The slider is
 * how quickly they follow.
 *
 * The pattern: a continuous aim, an angle per easel; the hit is on the
 * floor's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rad, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, RC = 49, RF = 70, CW = 12.5, Z0 = 15, CH = 30, FAV = 4;
const SKEW = [10, -8, 6, -12, 14, -6];
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.02), ext = [];
  for (let k = 0; k < 12; k++) { const c = Math.cos(rad(k * 30)), s = Math.sin(rad(k * 30)); ext.push([RF * c, RF * s, -4], [(RC + 6) * c, (RC + 6) * s, 52]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const disc = (x, y, r, n = 56) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (p, x, y, r, z0, z1, b = 1.2) => put(solid(p), prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));
  drum(g, 0, 0, RF, -4, 0, 2);
  ln(g, poly(ringAt(P, disc(0, 0, 27), 0)));

  const easels = [];
  for (let k = 0; k < N; k++) {
    const a = rad(15 + k * 60), rest = a + Math.PI + rad(SKEW[k]);
    easels.push({ k, cx: RC * Math.cos(a), cy: RC * Math.sin(a), rest, sp: spring(rest, { k: 100 * value, c: 18 * Math.sqrt(value) }), drawn: NaN });
  }
  const still = { cx: 0, cy: 0 };
  for (const it of [...easels, still].sort((p, q) => p.cx + p.cy - q.cx - q.cy)) {
    if (it === still) { life(); continue; }
    const grp = mk("g", {}, g);
    it.legs = ln(grp, "", ""); it.canvas = ln(grp, "", "sil"); it.art = ln(grp, ""); it.near = ln(grp, "", "");
  }

  // the still life: plinth, jug with three flowers, two pieces of fruit
  function life() {
    drum(g, 0, 0, 19, 0, 5, 1.4);
    drum(g, 0, 0, 14.5, 5, 19, 1.4);
    const S = C.S, o = P(-3.5, -3.5, 19), q = (x, z) => [o[0] + x * S, o[1] - z * S];
    for (const [x, z, bx] of [[-9, 27, -2], [1, 32, 0], [10, 26, 2]]) {
      ln(g, open([q(bx, 12), q(bx + (x - bx) * 0.35, 12 + (z - 12) * 0.6), q(x, z)]), "nf");
      const m = q(x, z), pts = Array.from({ length: 60 }, (_, k) => { const r = S * 4.6 * (0.62 + 0.38 * Math.abs(Math.sin(rad(k * 15)))); return [m[0] + r * Math.cos(rad(k * 6)), m[1] + r * Math.sin(rad(k * 6))]; });
      ln(g, poly(pts), "");
      ln(g, poly(circ(1.4 * S, 16).map((c) => [m[0] + c.u, m[1] + c.v])), "nf");
    }
    const prof = [[4, 0], [6, 3], [6.2, 6], [4.6, 10], [3.2, 13], [4.2, 16]], rim = (a0, a1) => Array.from({ length: 11 }, (_, k) => { const a = rad(a0 + (a1 - a0) * k / 10); return q(4.2 * Math.cos(a), 16 + 1.9 * Math.sin(a)); });
    ln(g, poly([...Array.from({ length: 9 }, (_, k) => q(-4 * Math.cos(rad(k * 22.5)), -1.8 * Math.sin(rad(k * 22.5)))), ...prof.slice(1, 5).map(([r, z]) => q(r, z)), ...rim(0, 180), ...prof.slice(1, 5).reverse().map(([r, z]) => q(-r, z))]), "sil");
    ln(g, open(rim(180, 360)));
    for (const [x, y, r] of [[9, -3, 3.4], [6, 7, 3.8]]) {
      const m = P(x, y, 19 + r * 0.8);
      ln(g, poly(circ(r * S, 28).map((c) => [m[0] + c.u, m[1] + c.v * 0.94])), "");
      ln(g, open([[m[0] - 2, m[1] - r * S * 0.62], [m[0], m[1] - r * S * 0.5], [m[0] + 2, m[1] - r * S * 0.62]]) + seg([m[0], m[1] - r * S * 0.5], [m[0] + 1.4, m[1] - r * S * 1.3]));
    }
  }

  const plate = rrect(-CW, 0, CW, CH, 1.2, 3), inner = rrect(-CW + 2, 2, CW - 2, CH - 2, 0.8, 3);
  function draw(e) {
    const a = e.sp.x;
    if (Math.abs(a - e.drawn) < 1e-4) return;
    e.drawn = a;
    const c = Math.cos(a), s = Math.sin(a);
    const at = (f, u, z) => P(e.cx + f * c - u * s, e.cy + f * s + u * c, z);
    const on = (u, v, d) => at(5 - v * 0.22 + d, u, Z0 + v);
    const bar = (p, q, w = 0.8) => { const n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = -(q[1] - p[1]) / n * w * C.S, y = (q[0] - p[0]) / n * w * C.S; return poly([[p[0] + x, p[1] + y], [q[0] + x, q[1] + y], [q[0] - x, q[1] - y], [p[0] - x, p[1] - y]]); };
    const face = c + s > -0.22;
    const back = bar(at(-6.5, 0, 48), at(-17, 0, 0)), legs = bar(at(8.5, -10, 0), at(-5.5, -2, 49)) + bar(at(8.5, 10, 0), at(-5.5, 2, 49));
    const ledge = poly(hull([[4.2, 0], [8.4, 0], [4.2, -1.8], [8.4, -1.8]].flatMap(([f, z]) => [at(f, -CW - 2, Z0 + z), at(f, CW + 2, Z0 + z)])));
    e.legs.setAttribute("d", face ? back + legs : ledge);
    e.canvas.setAttribute("d", poly(hull([...plate.map((q) => on(q.u, q.v, 0)), ...plate.map((q) => on(q.u, q.v, 1.6))])));
    e.near.setAttribute("d", face ? ledge : legs + back);
    let d;
    if (face) {
      // the picture: the jug, its flowers and the table line
      const p = (u, v) => on(u, v, 1.6), ring = (u, v, r) => poly(circ(r, 18).map((q) => p(u + q.u, v + q.v)));
      d = poly(inner.map((q) => p(q.u, q.v))) + poly([[-2.4, 5], [-3.8, 8.5], [-2, 12.5], [-2.6, 14.5], [2.6, 14.5], [2, 12.5], [3.8, 8.5], [2.4, 5]].map(([u, v]) => p(u, v)));
      d += seg(p(-0.8, 14.5), p(-4.4, 19.5)) + seg(p(0, 14.5), p(0.4, 21)) + seg(p(0.8, 14.5), p(5.2, 18)) + ring(-5, 21.4, 2.2) + ring(0.6, 23.4, 2.2) + ring(6.4, 19.6, 2.2) + seg(p(-10.5, 6.5), p(-3.4, 6.5)) + seg(p(3.4, 6.5), p(10.5, 6.5));
    } else {
      const p = (u, v) => on(u, v, 0);
      d = poly(inner.map((q) => p(q.u, q.v))) + seg(p(-CW + 2, 14.2), p(CW - 2, 14.2)) + seg(p(-CW + 2, 15.8), p(CW - 2, 15.8));
    }
    e.art.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { let m = false; for (const e of easels) { if (stepS(e.sp, dt)) m = true; draw(e); } return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = null, bd = Infinity;
    for (const e of easels) {
      let aim = e.rest;
      if (over) {
        const d = Math.hypot(over[0] - e.cx, over[1] - e.cy);
        if (d < bd) { bd = d; near = e; }
        aim = d < 5 ? e.sp.t : Math.atan2(over[1] - e.cy, over[0] - e.cx);
      }
      e.sp.t += wrap(aim - e.sp.t);
    }
    for (const e of easels) e.canvas.classList.toggle("hi", over ? e === near : e.k === FAV);
    read.textContent = near ? Math.round(Math.abs(wrap(near.sp.t - near.rest)) * 180 / Math.PI) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = Math.hypot(x, y) > RF + 45 ? null : [x, y]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { for (const e of easels) { e.sp.k = 100 * v; e.sp.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "artclassroom",
  means: "An art class round a still life: every easel swings to face the pointer, showing its picture or its back, and the nearest is bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 265], [114, 158], [103, 249], null],
  mount,
});
