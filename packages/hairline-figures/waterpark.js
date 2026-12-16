/**
 * Water park: a roofed tower with two open flumes winding down from its deck,
 * one sweeping out in long bends, one coiling round a mast, both into the pool
 * at the front. Rubber rings ride each, a second following the first. The
 * pointer is how far down they have come, and the leader on the flume nearest the pointer is the bright
 * one. At rest one is part way down the long flume, bright. The slider is how
 * far down the rings may ride.
 *
 * The pattern: a continuous position along a path; the hit is on the flumes'
 * own fixed lines.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.38, TOP = 74, LOW = 7, HW = 8, WALL = 6, N = 96, REST = [0.4, 0.62];

/** An even walk of N + 1 stations along a smooth line through the plan points, falling all the way. */
function flume(pts) {
  const at = (i) => pts[clamp(i, 0, pts.length - 1)], fine = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 24; k++) {
    const t = k / 24, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    fine.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  fine.push(at(pts.length - 1));
  const len = [0];
  for (let i = 1; i < fine.length; i++) len.push(len[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const full = len[len.length - 1], out = [];
  for (let n = 0, i = 0; n <= N; n++) {
    const L = full * n / N;
    while (i < len.length - 2 && len[i + 1] < L) i++;
    const t = (L - len[i]) / (len[i + 1] - len[i] || 1), a = fine[i], b = fine[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    out.push({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: TOP + (LOW - TOP) * n / N, nx: -(b[1] - a[1]) / d, ny: (b[0] - a[0]) / d });
  }
  return out;
}
const coil = Array.from({ length: 11 }, (_, i) => { const a = Math.PI - i * Math.PI / 4; return [32 + 21 * Math.cos(a), 90 + 21 * Math.sin(a)]; });
const LINES = [
  flume([[34, 22], [60, 19], [96, 18], [124, 24], [132, 42], [118, 56], [94, 59], [82, 70], [86, 88], [92, 104]]),
  flume([[18, 34], [13, 60], ...coil, [58, 112], [76, 116]]),
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 150, -5], [150, 0, -5], [150, 150, -5], [22, 22, 124]], 200, 163);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1.2, Math.min(x1 - x0, y1 - y0) * 0.3)), s = solid(to);
    put(s, prism(P, front, a, b, z0, z1));
  };
  box(g, 0, 0, 150, 150, -5, 0, 5);
  // the pool: a raised rim, the water a step below it
  put(solid(g), prism(P, front, rrect(58, 78, 146, 146, 20, 12), null, 0, 5));
  const lip = rrect(63, 83, 141, 141, 15, 12);
  mk("path", { d: poly(ringAt(P, lip, 5)) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(lip, (q) => q.nu + q.nv < -0.5), 1.5)) }, g);
  const wave = (x, y, n) => open(Array.from({ length: n * 6 + 1 }, (_, i) => P(x + i * 1.6, y - i * 1.6 + 1.5 * Math.sin(i * Math.PI / 3), 2)));
  mk("path", { class: "nf lo", d: wave(98, 134, 2) + wave(116, 130, 2) + wave(112, 104, 2) + wave(122, 112, 1) }, g);

  // the tower: braced legs, deck, posts, pyramid roof
  for (const [x, y] of [[8, 8], [36, 8], [8, 36], [36, 36]]) {
    if (x === 36 && y === 36) mk("path", { class: "nf lo", d: [[4, 36], [36, 68]].map(([a, b]) => seg(P(8, 36, a), P(36, 36, b)) + seg(P(36, 36, a), P(8, 36, b)) + seg(P(36, 8, a), P(36, 36, b)) + seg(P(36, 36, a), P(36, 8, b))).join("") }, g);
    box(g, x - 2, y - 2, x + 2, y + 2, 0, 69, 0.8);
  }
  box(g, 4, 4, 40, 40, 69, TOP, 1.5);
  for (const [x, y] of [[8, 8], [36, 8], [8, 36], [36, 36]]) box(g, x - 1.3, y - 1.3, x + 1.3, y + 1.3, TOP, 98, 0.6);
  const eave = rrect(1, 1, 43, 43, 2), tip = rrect(21, 21, 23, 23, 1);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, eave, 97).concat(ringAt(P, eave, 100), ringAt(P, tip, 122)))) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(eave, front), 100)) + seg(P(22, 22, 122), P(42.4, 42.4, 100)) }, g);

  // flumes and their posts, far to near
  const parts = [], rise = (q, k, h) => P(q.x + q.nx * HW * k, q.y + q.ny * HW * k, q.z + h);
  LINES.forEach((L, f) => {
    for (let i = 0; i < N; i++) {
      const a = L[i], b = L[Math.min(N, i + 1)], a0 = L[Math.max(0, i - 1)];
      parts.push({ key: (a.x + a.y + b.x + b.y) / 2, draw: (to) => {
        mk("path", { class: "fo", d: poly(hull([a0, a, b].flatMap((q) => [rise(q, 1, 0), rise(q, -1, 0), rise(q, 1, WALL), rise(q, -1, WALL)]))) }, to);
        const edge = (k, h) => open([a0, a, b].map((q) => rise(q, k, h)));
        let d = edge(1, WALL) + edge(-1, WALL);
        const side = a.nx + a.ny > 0 ? 1 : -1;
        if (Math.abs(a.nx + a.ny) > 0.25) d += edge(side, 0);
        if (i === N - 1) d += open([rise(b, 1, WALL), rise(b, 1, 0), rise(b, -1, 0), rise(b, -1, WALL)]);
        mk("path", { class: "nf sil", d }, to);
        mk("path", { class: "nf lo", d: edge(-side * 0.62, 2) }, to);
        if (i % 12 === 6) mk("path", { class: "nf lo", d: open([rise(a, 1, WALL), rise(a, 0.7, 2), rise(a, -0.7, 2), rise(a, -1, WALL)]) }, to);
      } });
    }
    for (const i of f ? [] : [20, 38, 58]) { const q = L[i]; parts.push({ key: q.x + q.y - 9, draw: (to) => box(to, q.x - 2, q.y - 2, q.x + 2, q.y + 2, 0, q.z, 1) }); }
  });
  parts.push({ key: 122, draw: (to) => box(to, 29.5, 87.5, 34.5, 92.5, 0, 70, 2.4) });
  parts.sort((a, b) => a.key - b.key).forEach((p) => { p.g = mk("g", {}, g); p.draw(p.g); });

  // the rubber rings, drawn at the origin and carried
  const O = P(0, 0, 0), tubes = [0, 1, 0, 1].map((f) => {
    const t = mk("g", {}, g), el = mk("path", { class: "sil" }, t), r1 = circ(10.4, 40), r0 = circ(4.4, 30);
    el.setAttribute("d", poly(hull(ringAt(P, circ(9.4, 40), 2).concat(ringAt(P, r1, 4), ringAt(P, r1, 6), ringAt(P, circ(9.4, 40), 9)))));
    mk("path", { class: "nf", d: poly(ringAt(P, r0, 9)) }, t);
    mk("path", { class: "nf lo", d: [0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2 + 0.4, c = Math.cos(a), s = Math.sin(a); return seg(P(5.4 * c, 5.4 * s, 9), P(9 * c, 9 * s, 9)); }).join("") }, t);
    return { f, t, el, last: NaN };
  });
  const pos = REST.map((v) => spring(v));
  function draw() {
    tubes.forEach((o, n) => {
      const L = LINES[o.f], v = clamp(pos[o.f].x, 0, 1) * (n > 1 ? 0.42 : 1);
      if (Math.abs(v - o.last) < 0.0005) return;
      o.last = v;
      const i = Math.min(N - 1, Math.floor(v * N)), t = v * N - i, a = L[i], b = L[i + 1], x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, p = P(x, y, a.z + (b.z - a.z) * t);
      o.t.setAttribute("transform", `translate(${(p[0] - O[0]).toFixed(2)} ${(p[1] - O[1]).toFixed(2)})`);
      const next = parts.find((q) => q.key > x + y + 18);
      if (next) next.g.before(o.t); else g.append(o.t);
    });
  }
  const B = register(stage, (dt) => { const m = pos.map((s) => stepS(s, dt)); draw(); return m[0] || m[1]; });
  bag.add(B.unregister);
  function retarget() {
    const f = over ? over[0] : 0;
    pos.forEach((s, i) => { s.t = over ? clamp(i === f ? over[1] : 0.12 + over[1] * 0.8, 0.14, reach) : REST[i]; });
    tubes.forEach((o, i) => o.el.classList.toggle("hi", i === f));
    read.textContent = over ? ((TOP - (TOP - LOW) * pos[f].t) / 5).toFixed(0) + " m" : "rest";
    B.wake();
  }
  const flat = LINES.map((L) => L.map((q) => P(q.x, q.y, q.z + 4)));
  bag.add(pointer(stage, {
    move: (p) => {
      let best = Infinity;
      flat.forEach((L, f) => L.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < best) { best = d; over = [f, i / N]; } }));
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "waterpark",
  means: "A water park: rubber rings ride two winding flumes from the tower down to the pool, as far as the pointer asks.",
  rules: [1, 3, 6, 8],
  range: [0.6, 0.97, 1],
  tour: [[270, 130], [130, 170], [215, 220], null],
  mount,
});
