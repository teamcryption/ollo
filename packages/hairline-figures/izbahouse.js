/**
 * Timber izba: a small log house with crossed corners, a steep roof under a
 * thick cap of snow, a toothed bargeboard on its gable and carved frames
 * round its windows. The pointer picks a window: its pair of shutters swings
 * open, the pairs beside it opening less and later. At rest they stand
 * unevenly ajar, one pair bright. The slider is how far they swing.
 *
 * The pattern: one of many along two faces; the hit takes the window whose
 * resting middle is nearest the pointer.
 */
const {
  Cam, facing, fillet, fit, hull, lerp, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 62, Y = 56, Z0 = 3, N = 7, K = 6, ZT = Z0 + N * K, ZR = 88, M = Y / 2, SW = 8.4, ZA = 11, ZB = 32;
const FAV = 2, REST = [6, 14, 32, 5], FALL = [1, 0.8, 0.62, 0.45], STEP = 60;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let swing = value;
  const C = Cam(45, 0.5, 2.06);
  fit(C, [[-12, -12, 0], [80, -12, 0], [80, 76, -4], [-12, 76, -4], [-6, M, ZR + 7]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => {
    const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const face = (pts, cls = "sil", r = 0.8) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r))) }, g);
  const lines = (list, cls = "nf lo") => mk("path", { class: cls, d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, g);

  // the snow the house stands in, banked along its walls
  box(-12, -12, 80, 76, -4, 0, 16, 2.2);
  box(-4, -4, X + 4, Y + 4, 0, Z0, 4, 1.6);
  face([[0, Y, Z0], [X, Y, Z0], [X, Y, ZT], [0, Y, ZT]]);
  face([[X, 0, Z0], [X, Y, Z0], [X, Y, ZT], [X, M, ZR - 4], [X, 0, ZT]]);
  // the courses of logs on the two near walls, and up into the gable
  const logs = [];
  for (let k = 1; k <= N; k++) logs.push([[0.5, Y, Z0 + k * K], [X, Y, Z0 + k * K]], [[X, Y, Z0 + k * K - 3], [X, 0.5, Z0 + k * K - 3]]);
  for (let z = ZT + 3; z < ZR - 8; z += K) { const h = M * (ZR - 4 - z) / (ZR - 4 - ZT); logs.push([[X, M - h, z], [X, M + h, z]]); }
  lines(logs);
  // the crossed ends at the three corners in sight
  const round = (at, r) => Array.from({ length: 20 }, (_, i) => at(r * Math.cos(i * Math.PI / 10), r * Math.sin(i * Math.PI / 10)));
  const end = (a, b) => {
    mk("path", { class: "sil", d: poly(hull([...round(a, 2.9), ...round(b, 2.9)])) }, g);
    mk("path", { class: "nf lo", d: poly(round(b, 1.7)) }, g);
  };
  for (let k = 0; k < N; k++) {
    const z = Z0 + k * K + 3, zy = z - 3 + (k ? 0 : 1);
    end((c, s) => P(2 + c, Y - 1, zy + s), (c, s) => P(2 + c, Y + 5, zy + s));
    end((c, s) => P(X - 1, 2 + c, z + s), (c, s) => P(X + 5, 2 + c, z + s));
    end((c, s) => P(X - 2 + c, Y - 1, zy + s), (c, s) => P(X - 2 + c, Y + 5, zy + s));
    end((c, s) => P(X - 1, Y - 2 + c, z + s), (c, s) => P(X + 5, Y - 2 + c, z + s));
  }

  // the windows: panes, a carved crown and an apron, then the shutters on their hinges
  const wins = [[0, 17], [0, 43], [1, 41], [1, 15]].map(([s, m], k) => ({ k, m, at: s ? (u, o, z) => P(X + o, u, z) : (u, o, z) => P(u, Y + o, z), t: tween(REST[k]), last: NaN }));
  for (const w of wins) {
    const { at, m } = w, q = (u, z, o = 0.8) => at(m + u, o, z), W = SW + 1.4;
    const f = (pts, cls, r = 0.6) => mk("path", { class: cls, d: poly(fillet(pts, pts.map(() => r))) }, g);
    f([q(-W - 1, ZA - 3), q(-W + 2, ZA - 6), q(-2, ZA - 4.4), q(0, ZA - 6.6), q(2, ZA - 4.4), q(W - 2, ZA - 6), q(W + 1, ZA - 3), q(W + 1, ZA - 1), q(-W - 1, ZA - 1)], "sil");
    f([q(-W - 1.4, ZB + 1), q(W + 1.4, ZB + 1), q(W + 1.4, ZB + 3.4), q(5, ZB + 5), q(0, ZB + 10), q(-5, ZB + 5), q(-W - 1.4, ZB + 3.4)], "sil", 1);
    f([q(-1.6, ZB + 5), q(0, ZB + 3.4), q(1.6, ZB + 5), q(0, ZB + 6.8)], "nf lo", 0.4);
    f([q(-W, ZA - 1), q(W, ZA - 1), q(W, ZB + 1), q(-W, ZB + 1)], "sil");
    f([q(-SW, ZA), q(SW, ZA), q(SW, ZB), q(-SW, ZB)], "nf");
    mk("path", { class: "nf", d: seg(q(0, ZA), q(0, ZB)) + seg(q(-SW, ZB - 7), q(SW, ZB - 7)) }, g);
    w.mid = at(m, 1, (ZA + ZB) / 2);
    // the farther leaf first, so the nearer one covers it
    w.leaf = [-1, 1].map((side) => ({ side, sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) }));
  }
  function draw(w, deg) {
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
    for (const l of w.leaf) {
      const q = (d, z) => w.at(w.m + l.side * (SW - d * c), 1.2 + d * s, z), e = SW - 0.2;
      l.sil.setAttribute("d", poly([q(0, ZA), q(e, ZA), q(e, ZB), q(0, ZB)]));
      const pane = (a, b) => poly([q(1.6, a), q(e - 1.6, a), q(e - 1.6, b), q(1.6, b)]);
      l.cr.setAttribute("d", pane(ZA + 2, ZA + 9) + poly([q(e / 2, ZA + 11), q(e - 1.4, ZA + 15), q(e / 2, ZA + 19), q(1.4, ZA + 15)]));
    }
  }

  // the attic's small window
  face([[X + 0.8, M - 4, 54], [X + 0.8, M + 4, 54], [X + 0.8, M + 4, 62], [X + 0.8, M, 66], [X + 0.8, M - 4, 62]]);
  lines([[[X + 0.8, M, 54], [X + 0.8, M, 66]], [[X + 0.8, M - 4, 60], [X + 0.8, M + 4, 60]]]);

  // the roof: the slope toward the viewer, its toothed bargeboard and the snow lying thick on it
  const e = -5, f = X + 8, g0 = (ZR - ZT) / M, rz = (y) => ZR - Math.abs(y - M) * g0, yo = Y + 5, zo = rz(yo);
  face([[f, M, ZR - 6], [f, -5, zo - 5], [f, -5, zo + 1], [f, M, ZR + 1], [f, yo, zo + 1], [f, yo, zo - 5]]);
  const teeth = [];
  for (let i = 0; i <= 11; i++) for (const s of [-1, 1]) { const y = M + s * (2 + i * 2.6); teeth.push([[f, y, rz(y) - 5.4], [f, y, rz(y) - 2.4]]); }
  lines(teeth);
  face([[e, M, ZR], [e, yo, zo], [f, yo, zo], [f, M, ZR]]);
  face([[e, yo, zo], [f, yo, zo], [f, yo, zo - 3], [e, yo, zo - 3]]);
  const edge = [], under = [], n = 24;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = lerp(e, f + 1, t), dip = 1.6 * Math.sin(t * 15 + 0.5) + 1.1 * Math.sin(t * 8.5);
    const y = yo - 4 + dip * 0.6;
    edge.push(P(x, y, rz(y) + 5)); under.push(P(x, y + 1, rz(y + 1) + 0.6));
  }
  const top = [P(f + 1, M + 1.5, ZR + 5.4), P(f + 1, M - 1.5, ZR + 5.4), P(f + 1, 1, rz(1) + 4), P(f + 1, -1, rz(-1) + 1)];
  mk("path", { class: "sil", d: poly([P(e, M, ZR + 6), ...under, P(f + 1, M, ZR + 0.6), ...top.reverse().slice(0, 3), P(f + 1, M, ZR + 6)]) }, g);
  mk("path", { class: "nf lo", d: edge.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join("") + `L${P(f + 1, M, ZR + 6).map((v) => v.toFixed(2)).join(" ")}` }, g);
  // the chimney, through the snow, with snow on its own cap
  const cy = M + 8;
  box(12, cy - 5, 22, cy + 5, rz(cy + 5) + 5, ZR + 9, 0.8, 0.8);
  box(10.8, cy - 6.2, 23.2, cy + 6.2, ZR + 9, ZR + 11, 0.8, 0.7);
  box(11.6, cy - 5.4, 22.4, cy + 5.4, ZR + 11, ZR + 14.4, 4, 2);

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const w of wins) {
      const v = tval(w.t, now);
      if (v !== w.last) { w.last = v; draw(w, v); }
      if (!tdone(w.t, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);
  function hit([x, y]) {
    let best = -1, dist = 120;
    for (const w of wins) { const d = Math.hypot(x - w.mid[0], (y - w.mid[1]) * 0.6); if (d < dist) { dist = d; best = w.k; } }
    return best;
  }
  let act = -2;
  function set(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const w of wins) {
      tset(w.t, a < 0 ? REST[w.k] : swing * FALL[Math.abs(w.k - a)], now, from < 0 ? 0 : Math.abs(w.k - from) * STEP);
      for (const l of w.leaf) l.sil.classList.toggle("hi", w.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : Math.round(swing) + "°";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { swing = v; set(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "izbahouse",
  means: "A log izba under deep snow: the carved shutters of the window under the pointer swing open, the pairs beside it opening less.",
  rules: [1, 2, 3, 5],
  range: [80, 158, 168],
  tour: [[140, 198], [228, 220], [264, 202], null],
  mount,
});
