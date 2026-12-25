/**
 * Sculptor's studio: a rough block on a turntable with a half-carved figure
 * standing out of it, a scaffold tower and ladder behind, chisels and a
 * mallet on the wall and a trolley of tools in front. The pointer's height
 * says how much is carved: the figure rises from the stone, waist, then
 * drapery, then feet, and the scaffold's deck goes up with it. At rest it is
 * a bust on the stone, bright. The slider is how far it may rise.
 *
 * The pattern: one continuous part; a spring follows the pointer's height on
 * the screen, read over the block, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 100, D = 100, H = 62, T = 4, BX = 60, BY = 56, ZB = 27, TALL = 74, REST = 28;
// the figure, as it faces us: [across, height], from the neck down, right side then left
const RIGHT = [[2.6, 61], [3, 57.5], [10.5, 55.5], [13, 51], [13.4, 43], [11.6, 40], [9.6, 41.5], [9.2, 46], [7.6, 40], [7.4, 36], [10, 29], [11, 24], [9.6, 12], [10.6, 0]];
const LEFT = [[-2.6, 61], [-3, 57.5], [-10, 56.5], [-13, 53], [-14, 46], [-12.4, 43.5], [-10, 45], [-8.8, 47], [-7.4, 41], [-8.2, 36], [-11.4, 29], [-11.6, 23], [-10.4, 12], [-11.4, 0]];
const FOLDS = [[[-11, 30], [-4, 26], [4, 27], [10, 31]], [[-9, 27], [-3, 20], [1, 10], [1, 0]], [[-4, 25], [2, 17], [5, 8], [5.5, 0]], [[-10, 20], [-6, 10], [-5, 0]], [[6, 26], [8, 16], [8, 0]],
  [[-6.6, 48], [-4, 45.5], [-1, 47.5]], [[1, 47.5], [4, 45.5], [6.6, 48]], [[0, 43], [0, 36]]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-T - 2, D + 2, 0], [W + 2, -T - 2, 0], [W + 2, D + 2, -4], [-T, -T, H], [BX, BY, ZB + TALL]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  // a rounded box, a line, the hull of a warped box, and shapes on the two kinds of upright face
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const slab = (f, u0, u1, v0, v1, d0, d1) => poly(hull([u0, u1].flatMap((u) => [v0, v1].flatMap((v) => [d0, d1].map((d) => f(u, v, d))))));
  const bar = (p, a, b, w = 1) => ln(p, poly(hull([a, b].flatMap(([x, y, z]) => [[-w, -w, -w], [w, -w, -w], [w, w, -w], [-w, w, -w], [-w, -w, w], [w, -w, w], [w, w, w], [-w, w, w]].map(([i, j, k]) => P(x + i, y + j, z + k))))), "sil");
  const onY = (x0, z0, x1, z1, y, r = 1) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const onX = (y0, z0, y1, z1, x, r = 1) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  // a turned thing: its outline from a profile of [radius, height], foot to top
  const turned = (p, x, y, prof) => {
    const arc = ([r, z], a0, a1) => Array.from({ length: 19 }, (_, k) => { const a = rad(a0 + (a1 - a0) * k / 18), q = P(x, y, z); return [q[0] + r * C.S * Math.cos(a), q[1] + r * C.S * C.k * Math.sin(a)]; });
    const e = prof[prof.length - 1], mid = prof.slice(1, -1), side = (s) => ([r, z]) => { const q = P(x, y, z); return [q[0] + s * r * C.S, q[1]]; };
    const s = solid(p); put(s, { sil: poly([...arc(prof[0], 180, 0), ...mid.map(side(1)), ...arc(e, 0, -180), ...mid.slice().reverse().map(side(-1))]), crease: open(arc(e, 0, 180)) }); return s;
  };
  // the studio: a slab, two walls, a tall arched window, a board of chisels and mallets
  box(g, -T - 2, -T - 2, W + 2, D + 2, -4, 0, 3, 1.4);
  ln(g, poly(fillet([P(-T, D, 0), P(-T, D, H), P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0)], [1, 2, 2, 2, 1, 1, 1, 1], 4)), "sil");
  ln(g, open([P(0, D, 0), P(0, D, H), P(0, 0, H), P(W, 0, H), P(W, 0, 0)]) + seg(P(0, 0, 0), P(0, 0, H)));
  const arch = (y0, y1, z0, zs) => { const r = (y1 - y0) / 2, m = (y0 + y1) / 2; return poly([P(0, y0, z0), ...Array.from({ length: 17 }, (_, k) => { const a = Math.PI * (1 - k / 16); return P(0, m + r * Math.cos(a), zs + r * Math.sin(a)); }), P(0, y1, z0)]); };
  ln(g, arch(58, 90, 14, 38), "sil");
  ln(g, arch(60.5, 87.5, 16.5, 38) + seg(P(0, 74, 16.5), P(0, 74, 51.5)) + seg(P(0, 60.5, 38), P(0, 87.5, 38)) + seg(P(0, 60.5, 27), P(0, 87.5, 27)));
  ln(g, onY(56, 26, 94, 54, 0, 2), "sil");
  for (const [x, l] of [[62, 17], [68, 14], [74, 18]]) ln(g, onY(x - 1.3, 50 - l * 0.45, x + 1.3, 50, 0, 1) + open([P(x - 0.9, 0, 50 - l * 0.45), P(x - 1.2, 0, 51 - l), P(x + 1.2, 0, 51 - l), P(x + 0.9, 0, 50 - l * 0.45)]));
  ln(g, onY(80, 42, 91, 50, 0, 2) + onY(84.4, 29, 86.6, 42, 0, 0.6));

  // the scaffold: a tower with two decks and a brace, and a ladder up its near end
  const SX = [10, 30], SY = [14, 54];
  for (const x of SX) for (const y of SY) box(g, x - 2.4, y - 2.4, x + 2.4, y + 2.4, 0, 1.4, 0.8, 0.5);
  bar(g, [10, 14, 1.4], [10, 14, 74], 0.9); bar(g, [10, 54, 1.4], [10, 54, 74], 0.9); bar(g, [10, 14, 72], [10, 54, 72], 0.8);
  bar(g, [10, 14, 4], [10, 54, 36], 0.6);
  const lift = mk("g", {}, g);
  box(lift, 7, 11, 33, 57, 38, 41, 1, 0.8);
  ln(lift, seg(P(16, 11.5, 41), P(16, 56.5, 41)) + seg(P(24.5, 11.5, 41), P(24.5, 56.5, 41)));
  turned(lift, 18, 30, [[4, 41], [4.6, 48]]);
  bar(g, [30, 14, 1.4], [30, 14, 74], 0.9); bar(g, [30, 54, 1.4], [30, 54, 74], 0.9);
  const rail = mk("g", {}, g);
  bar(rail, [30, 14, 54], [30, 54, 54], 0.7);
  bar(g, [14, 72, 0], [14, 58, 48], 0.8);
  for (let k = 1; k < 8; k++) { const t = k / 8; bar(g, [14, 72 - 14 * t, 48 * t], [26, 72 - 14 * t, 48 * t], 0.5); }
  bar(g, [26, 72, 0], [26, 58, 48], 0.8);

  // the turntable and the rough block, its top broken round the hole the figure stands in
  turned(g, BX, BY, [[30, 0], [30, 4]]);
  const foot = [[-20, -18], [17, -20], [20, 16], [15, 20], [-18, 20]], top = [[-18, -17], [-2, -19], [16, -17], [19, 2], [17, 15], [12, 19], [-4, 17], [-17, 18], [-19, 3]];
  const at = (l, z) => l.map(([x, y], k) => P(BX + x, BY + y, z + (z > 5 ? [0, 1.5, -1, 0.8, -1.5, 0, 1.2, -0.6, 1][k] : 0)));
  ln(g, poly(fillet(hull(at(foot, 4).concat(at(top, ZB))), Array(20).fill(1.6), 3)), "sil");
  ln(g, open(fillet(at(top.map(([x, y]) => [x * 0.95, y * 0.95]), ZB).slice(2, 8), Array(6).fill(2), 3)));
  // chisel marks on the two faces towards us
  ln(g, [[-12, 20, 22, 4], [-6, 12, 20, 5], [2, 22, 16, 5], [8, 13, 15, 4], [-12, 12, 13, 3], [-3, 9, 9, 3]].map(([x, z, , l]) => seg(P(BX + x, BY + 19.4, z), P(BX + x + 1.6, BY + 19.4, z - l))).join("")
    + [[-12, 21], [-4, 14], [4, 20], [10, 12], [-10, 11], [1, 9]].map(([y, z]) => seg(P(BX + 19.4, BY + y, z), P(BX + 19.4, BY + y - 1.6, z - 4))).join(""));

  const c0 = P(BX, BY, ZB), q = ([u, z]) => [c0[0] + u * C.S, P(BX, BY, ZB + z)[1]];
  const collar = ln(g, "", ""), bodyEl = ln(g, "", "sil"), folds = ln(g, ""), head = ln(g, "", "sil"), hair = ln(g, "");
  const oval = (u, z, a, b, t0 = 0, t1 = 360) => Array.from({ length: 25 }, (_, k) => { const t = rad(t0 + (t1 - t0) * k / 24); return q([u + a * Math.cos(t), z + b * Math.sin(t)]); });
  const sp = spring(REST);
  let last = NaN;
  function draw(show) {
    if (show === last) return;
    last = show;
    const dz = show - TALL, up = `translate(0 ${(P(0, 0, (show - REST) * 0.4 - 8)[1] - P(0, 0, 0)[1]).toFixed(2)})`;
    lift.setAttribute("transform", up); rail.setAttribute("transform", up);
    // a side of the outline, cut where it meets the stone
    const cut = (l) => {
      const out = [];
      for (let k = 0; k < l.length; k++) {
        const z = l[k][1] + dz;
        if (z > 0) { out.push([l[k][0], z]); continue; }
        if (k) { const a = l[k - 1], t = (a[1] + dz) / (a[1] - l[k][1]); out.push([lerp(a[0], l[k][0], clamp(t, 0, 1)), 0]); }
        break;
      }
      return out;
    };
    const r = cut(RIGHT), l = cut(LEFT), e1 = r[r.length - 1], e0 = l[l.length - 1], m = (e1[0] + e0[0]) / 2, w = (e1[0] - e0[0]) / 2, zf = e1[1], pf = q([m, zf]);
    const ring = (k, a0, a1) => Array.from({ length: 13 }, (_, i) => { const a = rad(a0 + (a1 - a0) * i / 12); return [pf[0] + k * C.S * Math.cos(a), pf[1] + k * C.S * 0.42 * Math.sin(a)]; });
    const smooth = (s) => fillet(s.map(q), s.map((_, i) => i && i < s.length - 1 ? 5 : 0), 4);
    bodyEl.setAttribute("d", poly([...smooth(r), ...ring(w, 0, 180), ...smooth(l).reverse()]));
    collar.setAttribute("d", poly(Array.from({ length: 18 }, (_, i) => { const a = i * Math.PI / 9, k = w + 2.4 + (i % 2) * 1.6; return [c0[0] + m * C.S + k * C.S * Math.cos(a), c0[1] + k * C.S * 0.46 * Math.sin(a)]; })));
    folds.setAttribute("d", FOLDS.map((f) => f.map(([u, z]) => [u, z + dz]).filter(([, z]) => z > 0)).filter((f) => f.length > 1).map((f) => open(fillet(f.map(q), f.map((_, i) => i && i < f.length - 1 ? 8 : 0), 4))).join("") || "M0 0");
    head.setAttribute("d", poly(oval(0, 66 + dz, 5.4, 7.6)));
    hair.setAttribute("d", open(oval(0, 67 + dz, 5.2, 3.2, 180, 0)) + seg(q([0, 67.5 + dz]), q([0.9, 64 + dz])) + seg(q([0.9, 64 + dz]), q([-0.3, 64 + dz])) + seg(q([-1.6, 61.4 + dz]), q([1.4, 61.4 + dz])));
  }

  // the tool trolley in front: a low bench with a mallet, a chisel and a chip or two
  for (const [x, y] of [[78, 86], [96, 86], [78, 97], [96, 97]]) bar(g, [x, y, 1], [x, y, 14], 1);
  box(g, 74, 82, 99, 99, 13, 16, 1.5, 0.8);
  turned(g, 81, 92, [[4.4, 16], [5, 18], [5, 24]]);
  bar(g, [81, 92, 24.4], [81, 92, 33], 0.9);
  bar(g, [88, 90, 17], [96, 94, 17], 0.8);
  for (const [x, y, r] of [[34, 88, 3.4], [43, 92, 2.4], [52, 94, 3]]) ln(g, poly(fillet(hull([P(x - r, y, 0), P(x + r * 0.4, y + r, 0), P(x + r, y - r * 0.6, 0), P(x - r * 0.4, y, r * 1.3), P(x + r * 0.5, y, r)]), Array(8).fill(0.8), 3)), "sil");

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  for (const e of [bodyEl, head]) e.classList.add("hi");

  let on = null;
  function go(p) {
    on = p;
    sp.t = p === null ? REST : lerp(22, most, p);
    read.textContent = p === null ? "rest" : Math.round(sp.t * 3) + " cm";
    B.wake();
  }
  const zLow = P(BX, BY, ZB)[1], zHigh = P(BX, BY, ZB + 58)[1];
  const over = ([sx, sy]) => Math.abs(sx - c0[0]) > 110 ? null : clamp((zLow - sy) / (zLow - zHigh), 0, 1);
  go(null);
  bag.add(pointer(stage, { move: (p) => go(over(p)), leave: () => go(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; go(on); }, destroy: bag.dispose };
}

hairline({
  name: "sculptorstudio",
  means: "A sculptor's studio: the higher the pointer, the more of the carved figure rises free from its block.",
  rules: [1, 3, 5, 8],
  range: [52, 72, 74],
  tour: [[206, 150], [206, 80], [206, 190], null],
  mount,
});
