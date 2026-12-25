/**
 * Cement plant: a preheater tower hung with cyclones, a long rotary kiln
 * sloping down from it on three piers, and two silos behind. The pointer
 * rolls the kiln: where it stands along the shell sets how far round the
 * plates, the manholes and the riding rings have turned, the ring nearest it
 * is bright, and the tanker on the road in front keeps pace with it. At rest the middle ring is. The slider is the turn from end
 * to end.
 *
 * The pattern: one continuous value on a spring; the hit is the screen x of
 * the resting kiln, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const KY = 74, KR = 17, A = [41, 50], Z = [166, 30], TY = [0.16, 0.5, 0.84], TW = 0.028, REST = 0.5;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let span = value, over = null;
  const C = Cam(45, 0.5, 1.36);
  fit(C, [[-6, 0, -5], [186, 0, -5], [186, 128, -5], [-6, 128, -5], [12, 60, 112], [8, 14, 120]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const stack = (x, y, rs) => line(g, poly(hull(rs.flatMap(([r, z]) => ringAt(P, disc(x, y, r), z)))), "sil");
  const arc = (x, y, r, z) => open(ringAt(P, run(disc(x, y, r), front), z));

  box(g, -6, 0, 186, 128, -5, 0, 4, 1.6);
  line(g, seg(P(-5, 99, 0), P(185, 99, 0)));
  // the chimney behind the tower
  stack(12, 14, [[7, 0], [4.4, 116]]);
  line(g, arc(12, 14, 4.8, 108) + arc(12, 14, 5, 101) + poly(ringAt(P, disc(12, 14, 3), 116)));
  // two silos with cone roofs and a catwalk between
  for (const x of [88, 136]) {
    stack(x, 26, [[21, 0], [21, 62], [6, 72]]);
    line(g, arc(x, 26, 21, 62) + arc(x, 26, 21, 42) + arc(x, 26, 21, 22));
    stack(x, 26, [[5, 70], [5, 77]]);
  }
  box(g, 80, 23, 144, 29, 77, 80, 1.4, 0.8);
  // the preheater tower: open floors on posts, a pair of cyclones hung on each
  const F = [0, 34, 64, 94];
  for (let k = 0; k < 3; k++) {
    const z0 = F[k] + (k ? 3.4 : 0), z1 = F[k + 1], post = (x, y) => box(g, x - 1.6, y - 1.6, x + 1.6, y + 1.6, z0, z1, 0.8, 0.5);
    post(4, 46); post(36, 46); post(4, 83);
    if (k) for (const [x, y] of [[12, 56], [27, 70]]) {
      stack(x, y, [[2, z0], [8, z0 + 12], [8, z0 + 23]]);
      line(g, arc(x, y, 8, z0 + 12) + poly(ringAt(P, disc(x, y, 8), z0 + 23)));
    } else box(g, 8, 52, 32, 78, 0, 30, 2, 1.2);
    post(36, 83);
    box(g, 1, 43, 40, 87, z1, z1 + 3.4, 1.6, 1);
  }
  stack(20, 64, [[11, 97.4], [11, 107], [4, 113]]);
  line(g, arc(20, 64, 11, 107));

  // the kiln: along a sloping axis from A to Z, measured by t from 0 to 1
  const L = Math.hypot(Z[0] - A[0], Z[1] - A[1]), d = [(Z[0] - A[0]) / L, (Z[1] - A[1]) / L];
  const at = (t, r, a) => { const c = r * Math.cos(a), s = r * Math.sin(a); return P(A[0] + d[0] * L * t - d[1] * s, KY + c, A[1] + d[1] * L * t + d[0] * s); };
  const ring = (t, r, n = 44) => Array.from({ length: n }, (_, i) => at(t, r, (i / n) * 2 * Math.PI));
  const tube = (a, b, r) => poly(hull([...ring(a, r), ...ring(b, r)]));
  for (const t of TY) { const x = A[0] + d[0] * L * t, z = A[1] + d[1] * L * t; box(g, x - 7, KY - 15, x + 7, KY + 15, 0, z - KR + 2, 2, 1.1); }
  line(g, tube(0, 1, KR), "sil");
  const plates = line(g, "", "nf"), holes = line(g, "", "nf");
  const tyres = TY.map((t) => ({ t, body: line(g, tube(t - TW, t + TW, KR + 3), "sil"), rim: line(g, poly(ring(t + TW, KR + 3)), "nf"), mark: line(g, "", "nf") }));
  // the shell comes out again in front of each ring, so its plates go over it
  const cover = tyres.map((q, k) => { const c = line(g, tube(q.t + TW, TY[k + 1] ? TY[k + 1] - TW : 1, KR), "sil"); q.mark.after(c); return c; });
  const over2 = cover.map((c) => { const s = mk("path", { class: "nf" }, g), h = mk("path", { class: "nf" }, g); c.after(s, h); return [s, h]; });
  // the burner hood at the low end
  box(g, 163, 55, 181, 93, 0, 52, 3, 1.4);
  line(g, poly(circ(5, 24).map((q) => P(172 + q.u, 93, 26 + q.v))), "nf");
  box(g, 167, 64, 177, 78, 52, 60, 1.6, 0.8);

  // the tanker on the road: wheels, chassis, a barrel on its back and the cab, drawn at x = 0 and moved
  const cab = mk("g", {}, g), O = P(0, 0, 0), barrel = (y) => circ(9, 32).map((q) => [y + q.u, 17 + q.v]);
  const wheel = (x) => { line(cab, poly(hull([...circ(4.4, 24).flatMap((q) => [P(x + q.u, 119, 4.4 + q.v), P(x + q.u, 122, 4.4 + q.v)])])), "sil"); line(cab, poly(circ(2, 16).map((q) => P(x + q.u, 122, 4.4 + q.v)))); };
  box(cab, -26, 106, 28, 119, 4, 8, 1.2, 0.7);
  line(cab, poly(hull(barrel(112).flatMap(([y, z]) => [P(-26, y, z), P(11, y, z)]))), "sil");
  line(cab, poly(barrel(112).map(([y, z]) => P(11, y, z))) + [-14, -1].map((x) => open(barrel(112).filter(([y, z]) => y - 112 + 1.2 * (z - 17) > -2).sort((a, b) => Math.atan2(a[1] - 17, a[0] - 112) - Math.atan2(b[1] - 17, b[0] - 112)).map(([y, z]) => P(x, y, z)))).join(""));
  box(cab, 14, 104, 28, 121, 5, 25, 3, 1.4);
  line(cab, poly(fillet([P(28, 106.5, 15), P(28, 118.5, 15), P(28, 118.5, 22), P(28, 106.5, 22)], [1.5, 1.5, 1.5, 1.5], 3)) + poly(fillet([P(17, 121, 15), P(25, 121, 15), P(25, 121, 22), P(17, 121, 22)], [1.5, 1.5, 1.5, 1.5], 3)), "nf");
  for (const x of [-20, -9, 21]) wheel(x);

  const CUT = [[0, 0.065, 0.13], [0.19, 0.28, 0.375, 0.47], [0.53, 0.63, 0.72, 0.81], [0.87, 0.97]];
  const see = (a) => Math.cos(a) * 0.63 + Math.sin(a) * 0.78;
  const ph = spring(REST, { eps: 0.0005 });
  let drawn = "";
  function draw() {
    const key = ph.x.toFixed(4) + "," + span;
    if (key === drawn) return;
    drawn = key;
    const q0 = P(26 + clamp(ph.x, 0, 1) * 130, 0, 0);
    cab.setAttribute("transform", `translate(${(q0[0] - O[0]).toFixed(2)} ${(q0[1] - O[1]).toFixed(2)})`);
    const turn = rad(-ph.x * span);
    CUT.forEach((cuts, n) => {
      let s = "", h = "";
      for (let i = 0; i < cuts.length - 1; i++) {
        for (let j = 0; j < 6; j++) { const a = turn + ((j + (i % 2) / 2) * Math.PI) / 3; if (see(a) > 0) s += seg(at(cuts[i], KR, a), at(cuts[i + 1], KR, a)); }
        if (i) s += open(Array.from({ length: 23 }, (_, j) => at(cuts[i], KR, -0.67 + j * 0.142)));
        if (n === 1 || n === 2) for (const o of [0.5, 2.6, 4.7]) { const a = turn + o + i * 0.9, t = (cuts[i] + cuts[i + 1]) / 2; if (see(a) > 0.3) h += poly(Array.from({ length: 18 }, (_, q) => { const b = (q / 18) * 2 * Math.PI; return at(t + 0.026 * Math.cos(b), KR, a + 0.28 * Math.sin(b)); })); }
      }
      const [sp, hp] = n ? over2[n - 1] : [plates, holes];
      sp.setAttribute("d", s); hp.setAttribute("d", h);
    });
    for (const q of tyres) q.mark.setAttribute("d", Array.from({ length: 12 }, (_, j) => turn + (j * Math.PI) / 6).filter((a) => see(a) > 0).map((a) => seg(at(q.t - TW, KR + 3, a), at(q.t + TW, KR + 3, a))).join(""));
  }
  const B = register(stage, (dt) => { const q = stepS(ph, dt); draw(); return q; });
  bag.add(B.unregister);
  const sa = at(0, 0, 0)[0], sz = at(1, 0, 0)[0];
  function aim() {
    const v = over ?? REST, near = v < 0.33 ? 0 : v < 0.67 ? 1 : 2;
    ph.t = v;
    tyres.forEach((q, k) => { q.body.classList.toggle("hi", k === near); q.rim.classList.toggle("hi", k === near); });
    read.textContent = over === null ? "rest" : Math.round(v * span) + "°";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, { move: (p) => { over = clamp((p[0] - sa) / (sz - sa), 0, 1); aim(); }, leave: () => { over = null; aim(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { span = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "cementplant",
  means: "A cement plant: the long sloping kiln between tower and silos rolls round under the pointer, and a tanker keeps pace.",
  rules: [1, 3, 5, 8],
  range: [180, 360, 540],
  tour: [[140, 180], [200, 205], [265, 240], null],
  mount,
});
