/**
 * Wallpapering: a wall on a floor with drops of patterned paper hung from
 * the ceiling line, and in front of it a trestle paste table with a roll of
 * paper lying on it and a pasted length laid out flat. The pointer across
 * the wall sets how many drops are hung: each new drop unrolls down from
 * the top, staggered out from the one under the pointer, and drops past it
 * roll back up. At rest three of six drops are hung, the last one bright.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is read on the
 * wall's face plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 116, D = 6, H = 74, M = 7, N = 6, DW = 17, TOP = H - 3, FD = 50, REST = 3, TY = D + 26, TZ = 28;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-8, -8, -4], [W + 8, D + FD, -4], [W + 8, -8, -4], [-8, D + FD, -4], [0, 0, H], [W, 0, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [fr, fi] = rings(-8, -8, W + 8, D + FD, 4, 1.6);
  put(solid(g), prism(P, front, fr, fi, -4, 0));
  const [wr, wi] = rings(0, 0, W, D, 2, 1);
  put(solid(g), prism(P, front, wr, wi, 0, H));
  mk("path", { class: "nf lo", d: seg(P(1, D, 4), P(W - 1, D, 4)) }, g);

  const drops = [];
  for (let i = 0; i < N; i++) {
    const el = mk("path", { class: "sil" }, g), pat = mk("path", { class: "nf lo" }, g);
    drops.push({ i, x0: M + i * DW + 0.4, x1: M + (i + 1) * DW - 0.4, el, pat, t: tween(i < REST ? 1 : 0), last: NaN });
  }

  // the paste table: two board legs, a top, a pasted length and a roll of paper
  for (const lx of [26, 90]) { const [r, n] = rings(lx - 1, TY - 5, lx + 1, TY + 5, 0.8, 0.4); put(solid(g), prism(P, front, r, n, 0, TZ)); }
  const [tr, ti] = rings(18, TY - 7, 98, TY + 7, 1.6, 0.8);
  put(solid(g), prism(P, front, tr, ti, TZ, TZ + 2));
  mk("path", { class: "nf lo", d: poly(rrect(56, TY - 5, 94, TY + 5, 0.6, 2).map((q) => P(q.u, q.v, TZ + 2.1))) }, g);
  const R = 3.6, zc = TZ + 2 + R, ring = (x) => Array.from({ length: 20 }, (_, k) => { const a = (k / 20) * Math.PI * 2; return P(x, TY + R * Math.cos(a), zc + R * Math.sin(a)); });
  mk("path", { class: "sil", d: poly(hull(ring(30).concat(ring(60)))) }, g);
  mk("path", { class: "nf lo", d: poly(ring(59.4)) + open([P(60, TY, zc + R), P(64, TY, TZ + 2.2)]) }, g);

  function draw(b, t) {
    if (t < 0.02) { b.el.setAttribute("d", ""); b.pat.setAttribute("d", ""); return; }
    const zb = TOP - t * (TOP - 5), yc = D + 0.5, F = (u, v) => P(u, yc, v);
    b.el.setAttribute("d", poly(rrect(b.x0, zb, b.x1, TOP, 0.6, 2).map((q) => F(q.u, q.v))));
    let p = "";
    for (let k = 0, v = TOP - 7; v > zb + 3; v -= 6, k++) {
      const u = (b.x0 + b.x1) / 2 + (k % 2 ? 3.5 : -3.5);
      p += seg(F(u - 2, v), F(u, v + 2)) + seg(F(u, v + 2), F(u + 2, v));
    }
    b.pat.setAttribute("d", p);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of drops) {
      const t = tval(b.t, now);
      if (t !== b.last) { draw(b, t); b.last = t; }
      if (!tdone(b.t, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  /** The drop under the point, read on the wall's face plane (y = D); -1 off the wall. */
  function hit([sx, sy]) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const x = ((sx - C.ox) / C.S + D * s) / c, Y = x * s + D * c, z = (Y * C.k - (sy - C.oy) / C.S) / zf;
    if (x < M || x > M + N * DW || z < 0 || z > H) return -1;
    return clamp(Math.floor((x - M) / DW), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now(), k = a < 0 ? REST : a + 1;
    drops.forEach((b) => {
      tset(b.t, b.i < k ? 1 : 0, now, Math.abs(b.i - (k - 1)) * stag);
      b.el.classList.toggle("hi", b.i === k - 1);
    });
    read.textContent = a < 0 ? "rest" : "drops " + k;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "wallpapering",
  means: "Drops of paper hung on a wall above a paste table: the pointer sets how many are hung, each new drop unrolling down from the top.",
  rules: [1, 2, 5, 8],
  range: [0, 60, 120],
  tour: [[170, 90], [276, 161], [300, 150], null],
  mount,
});
