/**
 * Coupon deal: a big coupon slab, a round badge and offer bars on its main
 * part, a punched stub beyond a cut line, and a pair of scissors lying open on
 * the line. The pointer drags the scissors along the cut: they open and close
 * as they travel, the line behind them is cut and the stub swings away from
 * the coupon as the cut grows. At rest the cut is a third of the way, the
 * scissors bright. The slider is how far the stub may swing, in degrees.
 *
 * The pattern: a continuous position along one line; the hit is the fixed
 * plane of the coupon's top.
 */
const {
  Cam, circ, clamp, lerp, facing, fit, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 72, CX = 97, T = 4, X1 = 132, REST = 0.35;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let swing = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[0, 0, 0], [X1 + 6, L, 0], [X1, 0, 0], [0, L, 0], [CX, L + 26, 9], [CX - 14, L + 24, 9]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the main part: slab, a round badge, offer bars and the perforation guide
  const [mo, mi] = rings(0, 0, CX - 1, L, 7, 1.6);
  const main = solid(g);
  put(main, prism(P, front, mo, mi, 0, T));
  const badge = (R) => poly(circ(R, 32).map((q) => P(30 + q.u, 30 + q.v, T)));
  mk("path", { class: "nf lo", d: badge(17) + badge(12) + seg(P(58, 18, T), P(86, 18, T)) + seg(P(58, 26, T), P(80, 26, T)) + seg(P(14, 58, T), P(84, 58, T)) }, main.g);
  const perf = mk("path", { class: "nf lo" }, main.g);
  let border = "";
  const dash = (x0, y0, x1, y1) => { const n = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 4); for (let k = 0; k < n; k++) border += seg(P(lerp(x0, x1, k / n), lerp(y0, y1, k / n), T), P(lerp(x0, x1, (k + 0.5) / n), lerp(y0, y1, (k + 0.5) / n), T)); };
  dash(6, 5, CX - 8, 5); dash(CX - 8, 5, CX - 8, L - 5); dash(CX - 8, L - 5, 6, L - 5); dash(5, L - 6, 5, 6);
  mk("path", { class: "nf lo", d: border }, main.g);

  // the stub: swings about its far corner as the cut grows
  const stub = solid(g), stubMarks = mk("path", { class: "nf lo" }, stub.g);
  const rot = (a, cx, cy) => { const c = Math.cos(a), s = Math.sin(a); return (q) => ({ u: cx + (q.u - cx) * c - (q.v - cy) * s, v: cy + (q.u - cx) * s + (q.v - cy) * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }); };

  // the scissors: two rigid halves crossing at a screw
  const halves = [0, 1].map(() => { const hg = mk("g", {}, g); return { blade: mk("path", { class: "sil" }, hg), loop: mk("path", { class: "sil" }, hg), hole: mk("path", { class: "lo" }, hg) }; });

  const sp = spring(REST, { eps: 0.002 });
  let last = NaN;
  function draw(p) {
    if (Math.abs(p - last) < 0.0005) return;
    last = p;
    const py = L - p * (L - 6), ang = -Math.PI / 180 * swing * p, R = rot(ang, CX, 0);
    const so = rrect(CX + 1, 0, X1, L, 7, 6).map(R), si = rrect(CX + 2.6, 1.6, X1 - 1.6, L - 1.6, 5.4, 6).map(R);
    put(stub, prism(P, front, so, si, 0, T));
    const hole = circ(3.2, 20).map((q) => R({ u: 116 + q.u, v: 12 + q.v, nu: 0, nv: 0 }));
    const bars = [24, 30, 36, 42, 48].map((y, k) => [R({ u: 106, v: y, nu: 0, nv: 0 }), R({ u: 106 + (k % 2 ? 14 : 20), v: y, nu: 0, nv: 0 })]);
    stubMarks.setAttribute("d", poly(hole.map((q) => P(q.u, q.v, T))) + bars.map(([a, b]) => seg(P(a.u, a.v, T), P(b.u, b.v, T))).join(""));
    let d = "";
    for (let y = 2; y < py - 2; y += 4) d += seg(P(CX, y, T), P(CX, Math.min(y + 2, py - 2), T));
    perf.setAttribute("d", d);
    const a = 0.12 + 0.16 * Math.abs(Math.sin(p * Math.PI * 5));
    halves.forEach((h, k) => {
      const al = k ? -a : a, z = T + 1.2 + k * 1.4, dx = Math.sin(al), dy = -Math.cos(al), nx = Math.cos(al), ny = Math.sin(al);
      const W = (t, s) => P(CX + 1.45 * (t * dx + s * nx), py + 1.45 * (t * dy + s * ny), z);
      h.blade.setAttribute("d", poly([W(0, -2.2), W(7, -2.6), W(26, -0.3), W(26, 0.4), W(7, 1.6), W(-6, 1.8), W(-6, -1.8)]));
      const ring = (rx, ry) => poly(circ(1, 24).map((q) => W(-14 + q.u * rx, (k ? 2.5 : -2.5) + q.v * ry)));
      h.loop.setAttribute("d", ring(6.5, 4.6));
      h.hole.setAttribute("d", ring(4.2, 2.6));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0.08, 1)); return m; });
  bag.add(B.unregister);

  let over = false;
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, T);
    over = x > -4 && x < X1 + 4 && y > -4 && y < L + 8;
    sp.t = over ? clamp((L - y) / (L - 6), 0.08, 1) : REST;
    read.textContent = over ? Math.round(sp.t * 100) + "%" : "rest";
    B.wake();
  }
  halves.forEach((h) => { h.blade.classList.add("hi"); h.loop.classList.add("hi"); });
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave: () => { over = false; sp.t = REST; read.textContent = "rest"; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  return { set: (v) => { swing = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "coupondeal",
  means: "A discount coupon with scissors on its cut line: they travel with the pointer and the stub swings away as the cut grows.",
  rules: [1, 3, 5, 8],
  range: [3, 7, 12],
  tour: [[232, 205], [260, 176], [282, 150], null],
  mount,
});
