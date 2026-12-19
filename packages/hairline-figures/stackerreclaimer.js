/**
 * Stacker reclaimer: a bulk-yard machine on a rail track, a portal carriage
 * with a slewing turntable, a long boom with a counterweight behind and a
 * bucket wheel at its tip. The boom slews on a spring toward the pointer and
 * the bucket wheel turns as it goes. At rest the boom reaches out to the
 * left. The slider is how quickly the boom follows.
 *
 * The pattern: a continuous aim on one angle; the hit is on the ground plane,
 * and the boom, counterweight and wheel are re-ordered by depth.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.612, 0.612, 0.5], ZB = 38, L = 64, WR = 13, REST = 2.3, LIM = 2.4;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** A rounded box: centre c, axes E (three unit vectors), half sizes hs, corner r, crease inset b. */
function obox(P, s, c, E, hs, r, b) {
  const pt = (u, v, w) => P(...[0, 1, 2].map((j) => c[j] + E[0][j] * u + E[1][j] * v + E[2][j] * w));
  const ring = rrect(-hs[0], -hs[1], hs[0], hs[1], r, 4);
  s.sil.setAttribute("d", poly(hull(ring.map((q) => pt(q.u, q.v, hs[2])).concat(ring.map((q) => pt(q.u, q.v, -hs[2]))))));
  const w = E[2][0] * V[0] + E[2][1] * V[1] + E[2][2] * V[2] >= 0 ? hs[2] : -hs[2];
  const inner = rrect(-hs[0] + b, -hs[1] + b, hs[0] - b, hs[1] - b, Math.max(r - b, 0.5), 4);
  const faces = (q) => [0, 1, 2].reduce((a, j) => a + (E[0][j] * q.nu + E[1][j] * q.nv) * V[j], 0) > 0;
  s.cr.setAttribute("d", open(run(inner, faces).map((q) => pt(q.u, q.v, w))));
}
const dot3 = (a) => a[0] * V[0] + a[1] * V[1] + a[2] * V[2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  const box = [[-78, -18, 0], [78, 18, 0], [78, -18, 0], [-78, 18, 0]];
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; for (const z of [ZB - WR - 2, ZB + WR + 2]) box.push([(L + 6) * Math.cos(a), (L + 6) * Math.sin(a), z]); }
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  block(-78, -18, 78, 18, 5, 2, 0, 3);
  block(-78, -12, 78, -9, 1, 0.6, 3, 5);
  block(-78, 9, 78, 12, 1, 0.6, 3, 5);
  block(-22, -16, 22, 16, 5, 2, 5, 16);
  put(solid(g), prism(P, front, disc(0, 0, 15), disc(0, 0, 13), 16, 21));
  block(-6, -6, 6, 6, 3, 1.2, 21, ZB - 3);
  const top = mk("g", {}, g);
  const parts = ["boom", "cw", "wheel"].map((n) => ({ n, grp: mk("g", {}, top) }));
  const boom = solid(parts[0].grp), cw = solid(parts[1].grp);
  const wheel = { sil: mk("path", { class: "sil hi" }, parts[2].grp), cr: mk("path", { class: "nf lo" }, parts[2].grp), sp: mk("path", { class: "nf lo" }, parts[2].grp) };

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const c = Math.cos(sp.x), s = Math.sin(sp.x), d = [c, s, 0], u = [-s, c, 0], E = [d, u, [0, 0, 1]];
    const at = (k, side = 0, z = ZB) => [d[0] * k + u[0] * side, d[1] * k + u[1] * side, z];
    obox(P, boom, at(L / 2 - 14), E, [L / 2 + 10, 3.6, 2.6], 2.4, 1);
    const cc = at(-22, 0, ZB + 1);
    obox(P, cw, cc, E, [7, 8, 6], 3, 1.4);
    const wc = at(L - 2, 7.5), ring = (off, r, n = 32) => Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2;
      return P(wc[0] + d[0] * r * Math.cos(t) + u[0] * off, wc[1] + d[1] * r * Math.cos(t) + u[1] * off, wc[2] + r * Math.sin(t));
    });
    const face = dot3(u) >= 0 ? 2.5 : -2.5;
    wheel.sil.setAttribute("d", poly(hull(ring(-2.5, WR).concat(ring(2.5, WR)))));
    wheel.cr.setAttribute("d", poly(ring(face, WR - 2.2)));
    const ph = sp.x * 4, spokes = [];
    for (let k = 0; k < 8; k++) {
      const t = ph + (k / 8) * Math.PI * 2, r0 = WR - 2.2, r1 = WR + 1.6;
      const p = (r) => P(wc[0] + d[0] * r * Math.cos(t) + u[0] * face, wc[1] + d[1] * r * Math.cos(t) + u[1] * face, wc[2] + r * Math.sin(t));
      spokes.push(seg(p(2.5), p(r0 - 0.6)), seg(p(r0), p(r1)));
    }
    wheel.sp.setAttribute("d", spokes.join(""));
    const depth = [dot3(at(L / 2 - 14)), dot3(cc), dot3(wc)];
    parts.map((p, k) => [p, depth[k]]).sort((a, b) => a[1] - b[1]).forEach(([p]) => top.append(p.grp));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(a, txt) {
    sp.t = clamp(a, -LIM, LIM);
    read.textContent = txt ?? Math.round((sp.t * 180) / Math.PI) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r > L + 40 || r < 6) return aim(REST, "rest");
      aim(Math.atan2(y, x));
    },
    leave: () => aim(REST, "rest"),
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "stackerreclaimer",
  means: "A stacker reclaimer on its rails: the boom slews toward the pointer and the bucket wheel at its tip turns as it goes.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[287, 226], [90, 200], [250, 120], null],
  mount,
});
