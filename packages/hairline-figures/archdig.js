/**
 * Archaeological dig: a block of ground cut open at its near corner, stepped
 * down in two benches to a trench floor strung into squares between pegs. A
 * ridge tent, a sieve on its frame and a planted spade stand on the turf. Five
 * pots lie half buried in the floor, and the ones near the pointer rise out of
 * the soil, the nearest clear of it. At rest the tall jar is bright. The
 * slider is the reach.
 *
 * The pattern: a continuous field over scattered things, hit on the trench
 * floor, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The camera and the few builders everything here is made with. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const boxAt = (s, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => {
    const [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, 0.3 * Math.min(x1 - x0, y1 - y0)));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const box = (p, ...a) => boxAt(solid(p), ...a);
  const cyl = (p, x, y, r, z0, z1, b = 0.8, n = 36) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r, n), disc(x, y, r - b, n), z0, z1)); return s; };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (p, a, b, r, cls = "") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  // flat shapes on the planes y = y and x = x
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const shape = (pts, r = 2) => poly(fillet(pts.map((q) => P(...q)), Array(pts.length).fill(r), 4));
  return { C, P, front, g, line, box, boxAt, cyl, ball, pill, fy, fx, shape };
}

const L = 124, F = 8, M = 19, T = 30, PX = 34, PY = 42, QX = 47, QY = 55;
// each pot: where it lies, its profile of [radius, height] from foot to lip, and how deep it rests
const FINDS = [
  { x: 62, y: 70, p: [[2.4, 0], [5, 3], [7, 9], [7.4, 13], [5, 18], [3, 21], [3, 24], [4.4, 26]], deep: 14 },
  { x: 100, y: 69, p: [[3, 0], [6.4, 2], [9, 6], [9.8, 10]], deep: 6 },
  { x: 80, y: 89, p: [[2, 0], [5, 5], [8.4, 13], [9, 19], [6.4, 25], [3.4, 28], [3.4, 32], [5, 34.5]], deep: 17 },
  { x: 60, y: 108, p: [[4, 0], [7.4, 4], [8.4, 9], [6, 13], [5.4, 15], [6.6, 17]], deep: 9 },
  { x: 106, y: 106, p: [[3, 0], [6, 3], [7.4, 8], [5, 13], [2.6, 16], [2.6, 19], [4, 21]], deep: 12 },
];
const FAV = 2, REST = [0.2, 0.1, 0.45, 0.15, 0.25];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const { C, P, g, line, box, pill, shape } = kit(svg, 1.72, [[0, L, 0], [L, 0, 0], [L, L, 0], [0, 0, T], [62, 20, T + 27], [80, 89, F + 36]]);
  const S = C.S, EZ = P(0, 0, 0)[1] - P(0, 0, 1)[1];

  // the ground: the floor slab, then two L-shaped benches stepping up to the turf
  box(g, 0, 0, L, L, 0, F, 3, 1.4);
  const bench = (x, y, z0, z1) => {
    const foot = [[L, 0], [L, y], [x, y], [x, L], [0, L]].map(([a, b]) => P(a, b, z0));
    line(g, poly(fillet([P(0, 0, z1), P(L, 0, z1), ...foot, P(0, L, z1)], Array(8).fill(2.4), 4)), "sil");
    const i = 1.2, e = [[L - i, i], [L - i, y - i], [x - i, y - i], [x - i, L - i], [i, L - i]];
    line(g, open(fillet(e.map(([a, b]) => P(a, b, z1)), [0, 2, 2, 2, 0], 4).slice(2, -2)) + seg(P(x, y, z1 - 0.6), P(x, y, z0)));
  };
  bench(QX, QY, F, M);
  bench(PX, PY, M, T);
  // the layers of soil where the block is cut
  const wave = (n, at) => open(Array.from({ length: 13 }, (_, i) => at(i / 12, Math.sin(i * 1.3 + n) * 0.8)));
  line(g, wave(0, (t, d) => P(L, t * (PY - 6) + 3, 24.6 + d)) + wave(2, (t, d) => P(L, t * (QY - 6) + 3, 13.4 + d)) + wave(1, (t, d) => P(t * (PX - 6) + 3, L, 24.6 + d)) + wave(3, (t, d) => P(t * (QX - 6) + 3, L, 13.4 + d)) + wave(4, (t, d) => P(L, t * (L - QY - 6) + QY + 3, 4 + d)) + wave(5, (t, d) => P(t * (L - QX - 6) + QX + 3, L, 4 + d)));

  // the strings, square by square, on their pegs
  const xs = [0, 1, 2, 3].map((i) => QX + 5 + i * 23), ys = [0, 1, 2].map((i) => QY + 4 + i * 30);
  line(g, xs.map((x) => seg(P(x, ys[0], F + 2), P(x, ys[2], F + 2))).join("") + ys.map((y) => seg(P(xs[0], y, F + 2), P(xs[3], y, F + 2))).join(""));
  const peg = (x, y) => pill(g, [x, y, F + 0.4], [x, y, F + 4], 0.8);

  // on the turf: the tent, the sieve on its frame, the spade
  const A = 40, E = 84, Y0 = 5, Y1 = 35, YM = 20, TH = T + 27;
  line(g, shape([[A, YM, TH], [E, YM, TH], [E, Y0, T], [E, Y1, T], [A, Y1, T]], 1.6), "sil");
  line(g, open([P(E, YM, TH), P(E, Y1, T)]) + open([P(E, YM, TH - 2), P(E, YM + 5, T + 9), P(E, YM + 8, T)]) + open([P(E, YM, TH - 2), P(E, YM - 4, T + 9), P(E, YM - 7, T)]) + seg(P(A + 15, YM, TH), P(A + 15, Y1, T)) + seg(P(A + 30, YM, TH), P(A + 30, Y1, T)));
  line(g, seg(P(E, YM, TH), P(E + 11, YM, T)), "nf");
  for (const [x, y] of [[6, 66], [26, 66], [6, 100], [26, 100]]) pill(g, [x, y, T + 14], [x, y + (y < 80 ? -2 : 2), T + 0.8], 0.8);
  box(g, 4, 62, 28, 104, T + 13, T + 18, 1.4, 1.6);
  const mesh = [];
  for (let y = 68; y < 102; y += 5) mesh.push(seg(P(6.4, y, T + 18), P(25.6, y, T + 18)));
  for (let x = 10.6; x < 25; x += 5) mesh.push(seg(P(x, 64.4, T + 18), P(x, 101.6, T + 18)));
  line(g, mesh.join(""));
  pill(g, [106, 22, T + 1], [106, 22, T + 22], 0.8); pill(g, [103, 25, T + 22], [109, 19, T + 22], 0.9);
  line(g, shape([[102.4, 25.6, T + 8], [109.6, 18.4, T + 8], [109.4, 18.6, T + 1], [102.6, 25.4, T + 1]], 1.6), "");

  for (const y of ys.slice(0, 2)) for (const x of xs) peg(x, y);
  const items = FINDS.map((f, i) => {
    const grp = mk("g", {}, g), r0 = -f.deep + REST[i] * f.deep;
    return { ...f, i, grp, soil: line(grp, "", ""), sil: line(grp, "", "sil"), marks: line(grp, ""), rest: r0, sp: spring(r0, { eps: 0.02 }), last: NaN };
  });
  for (const it of [...items].sort((a, b) => a.x + a.y - b.x - b.y)) g.append(it.grp);
  const near = mk("g", {}, g);
  for (const x of xs) near.append(peg(x, ys[2]));

  // a pot turned on a wheel: only what stands over the soil is drawn
  const at = (p, z) => { const k = p.findIndex((v) => v[1] >= z); if (k < 1) return p[0][0]; return lerp(p[k - 1][0], p[k][0], (z - p[k - 1][1]) / (p[k][1] - p[k - 1][1])); };
  function draw(it) {
    const d = clamp(it.sp.x, -it.deep, 1);
    if (d === it.last) return;
    it.last = d;
    const o = P(it.x, it.y, F), q = (r, z) => [o[0] + r * S, o[1] - (z + d) * EZ], bottom = Math.max(-d, 0);
    const raw = [[at(it.p, bottom), bottom], ...it.p.filter((v) => v[1] > bottom + 0.4)], prof = [];
    // smooth the profile through its points
    for (let i = 0; i < raw.length - 1; i++) for (let s = 0; s < 5; s++) {
      const t = s / 5, a = raw[Math.max(i - 1, 0)], b = raw[i], c = raw[i + 1], e = raw[Math.min(i + 2, raw.length - 1)];
      prof.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - e[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + e[n]) * t ** 3)));
    }
    const lip = raw[raw.length - 1];
    prof.push(lip);
    const oval = (r, z, a0, a1) => Array.from({ length: 19 }, (_, i) => { const a = rad(a0 + (a1 - a0) * i / 18), c = q(0, z); return [c[0] + r * S * Math.cos(a), c[1] + r * S * 0.5 * Math.sin(a)]; });
    it.sil.setAttribute("d", poly([...oval(raw[0][0], bottom, 180, 0), ...prof.map(([r, z]) => q(r, z)), ...oval(lip[0], lip[1], 0, -180), ...prof.map(([r, z]) => q(-r, z)).reverse()]));
    const mid = it.p[it.p.length - 1][1] * 0.45, band = (z) => (z > bottom + 1.5 ? open(oval(at(it.p, z), z, 172, 8)) : "");
    it.marks.setAttribute("d", open(oval(lip[0], lip[1], 180, 0)) + band(mid) + band(mid + 2.4));
    const w = 2.4 + Math.max(...it.p.map((v) => v[0]));
    it.soil.setAttribute("d", poly(Array.from({ length: 40 }, (_, i) => { const a = rad(i * 9), r = w * (1 + 0.08 * Math.sin(i * 0.9 + it.i)); return P(it.x + r * Math.cos(a), it.y + r * Math.sin(a), F); })));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const it of items) { if (stepS(it.sp, dt)) m = true; draw(it); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    const dist = items.map((it) => (over ? Math.hypot(over[0] - it.x, over[1] - it.y) : 0));
    const hit = over ? items[dist.indexOf(Math.min(...dist))] : null;
    for (const it of items) {
      it.sp.t = !over ? it.rest : -it.deep + (it === hit ? 1 : clamp(1 - dist[it.i] / reach, 0, 0.6)) * (it.deep + 1);
      it.sil.classList.toggle("hi", hit ? it === hit : it.i === FAV);
    }
    read.textContent = hit ? Math.round((hit.sp.t + hit.deep) * 2) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], F); over = q[0] > 30 && q[0] < L + 16 && q[1] > 34 && q[1] < L + 16 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "archdig",
  means: "An archaeological dig: the pots near the pointer rise out of the strung trench floor, the nearest one clear of the soil.",
  rules: [1, 3, 5, 6],
  range: [40, 75, 110],
  tour: [[142, 203], [189, 204], [200, 230], null],
  mount,
});
