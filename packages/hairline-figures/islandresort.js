/**
 * Island resort: a sandy island with three palms at the back of a slab of
 * sea, and a jetty walking out from its beach between four thatched huts on
 * stilts. The pointer picks a hut: its thatch lifts to show the bed inside,
 * and the huts beside it lift a little, staggered from it. At rest one roof
 * stands raised, bright. The slider is the stagger.
 *
 * The pattern: one of many (cloches); the hit is the nearest hut at its
 * resting middle, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 172, D = 120, JY = 60, HS = 11, FZ = 9, WZ = 21, LIFT = 24, FAV = 1;
const HUTS = [[92, 25], [136, 25], [84, 98], [127, 98]];
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[0, 0, -7], [W, D, -7], [W, 0, -7], [0, D, -7], [28, 34, 62]], 200, 172);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9, par = g) => { const e = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(e, prism(P, front, o, i, z0, z1)); return e; };
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);

  // the sea, its ripples, and the island in two steps of sand
  put(solid(g), prism(P, front, rrect(0, 0, W, D, 22, 12), rrect(1.8, 1.8, W - 1.8, D - 1.8, 20, 12), -7, 0));
  const isle = (cx, cy, rx, ry, w) => Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * Math.PI * 2, k = 1 + w * Math.cos(3 * a + 0.6); return { u: cx + Math.cos(a) * rx * k, v: cy + Math.sin(a) * ry * k, nu: Math.cos(a), nv: Math.sin(a) }; });
  path(poly(ringAt(P, isle(40, 58, 37, 49, 0.05), 0)), "nf lo");
  put(solid(g), prism(P, front, isle(40, 58, 32, 43, 0.05), isle(40, 58, 30, 41, 0.05), 0, 3.5));
  put(solid(g), prism(P, front, isle(34, 52, 20, 28, 0.04), isle(34, 52, 18, 26, 0.04), 3.5, 9));
  for (const [x, y] of [[114, 10], [110, 78], [104, 112], [54, 112], [154, 96], [64, 10], [114, 46], [158, 36]]) {
    const [a, b] = P(x, y, 0);
    path(`M${a - 9} ${b}q4.5 -4 9 0t9 0`, "nf lo");
  }

  // a palm: a leaning trunk, then its fronds, the back ones first
  function palm(x, y, z, h, lean, r) {
    const [bx, by] = P(x, y, z), tx = bx + lean, ty = by - h, mx = bx + lean * 0.15, my = by - h * 0.55;
    path(`M${bx - 2.6} ${by}Q${mx - 2} ${my} ${tx - 1.4} ${ty}L${tx + 1.4} ${ty}Q${mx + 2.4} ${my} ${bx + 2.6} ${by}Z`, "");
    for (const a of [-95, -50, -140, -12, -168, 22, 158]) {
      const t = (a * Math.PI) / 180, ex = tx + Math.cos(t) * r, ey = ty + Math.sin(t) * r * 0.62 + r * 0.3, ux = tx + Math.cos(t) * r * 0.55, uy = ty + Math.sin(t) * r * 0.75 - r * 0.22;
      path(`M${tx} ${ty}Q${ux} ${uy - 3} ${ex} ${ey}Q${ux} ${uy + r * 0.36} ${tx} ${ty}Z`, "sil");
      path(`M${tx} ${ty}Q${ux} ${uy + r * 0.12} ${ex} ${ey}`, "nf lo");
    }
  }
  palm(26, 34, 9, 50, -9, 27);
  palm(44, 46, 9, 36, 13, 23);
  palm(28, 72, 9, 42, -10, 25);

  const huts = [];
  function hut(i) {
    const [x, y] = HUTS[i], grp = mk("g", {}, g), q = (s, z) => ringAt(P, rrect(x - s, y - s, x + s, y + s, 1.4, 3), z);
    let d = "";
    for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [0, 1], [1, 0]]) d += seg(P(x + a * (HS - 0.5), y + b * (HS - 0.5), 0), P(x + a * (HS - 0.5), y + b * (HS - 0.5), FZ - 2));
    path(d, "nf", grp);
    block(x - HS - 2, y - HS - 2, x + HS + 2, y + HS + 2, FZ - 2.4, FZ, 2, 1, grp);
    const s = HS - 2;
    path(poly(hull(q(s, FZ).concat(q(s, WZ)))), "sil", grp);
    path(poly(q(s - 1.4, WZ)), "", grp);
    // the bed, seen in the open top
    const bd = (u0, v0, u1, v1) => poly([P(x + u0, y + v0, WZ - 1), P(x + u1, y + v0, WZ - 1), P(x + u1, y + v1, WZ - 1), P(x + u0, y + v1, WZ - 1)]);
    path(bd(-6, -4.5, 6, 4.5), "", grp);
    path(bd(-5, -3.6, -2.2, 3.6) + seg(P(x + 0.5, y - 4.5, WZ - 1), P(x + 0.5, y + 4.5, WZ - 1)), "nf lo", grp);
    const fy = (pts) => pts.map(([u, z]) => P(x + u, y + s, z)), fx = (pts) => pts.map(([v, z]) => P(x + s, y + v, z));
    path(poly(fy([[-3, FZ], [-3, FZ + 8.6], [3, FZ + 8.6], [3, FZ]])), "nf", grp);
    path(poly(fx([[-4, FZ + 3.4], [4, FZ + 3.4], [4, FZ + 8.6], [-4, FZ + 8.6]])) + seg(...fx([[0, FZ + 3.4], [0, FZ + 8.6]])), "nf lo", grp);
    // the thatch: a soft pyramid with two courses and a tied tip
    const roof = mk("g", {}, grp), e = HS + 3, R = (k, z) => ringAt(P, rrect(x - k, y - k, x + k, y + k, Math.min(5, k * 0.6), 5), z), rz = WZ - 3.5;
    const sil = path(poly(hull(R(e, rz).concat(R(e, rz + 2), R(2, rz + 21)))), "sil", roof);
    const course = (k, z) => open(ringAt(P, run(rrect(x - k, y - k, x + k, y + k, Math.min(5, k * 0.6), 5), front), z));
    let th = course(e - 0.8, rz + 2.4) + course(e * 0.7, rz + 8.6) + course(e * 0.42, rz + 14.2);
    for (const a of [-0.7, -0.25, 0.25, 0.7]) th += seg(P(x + a * e * 0.95, y + e * 0.95, rz + 3), P(x + a * e * 0.72, y + e * 0.72, rz + 7.6)) + seg(P(x + e * 0.95, y + a * e * 0.95, rz + 3), P(x + e * 0.72, y + a * e * 0.72, rz + 7.6));
    path(th, "nf lo", roof);
    put(solid(roof), prism(P, front, disc(x, y, 2.6, 16), disc(x, y, 1.7, 16), rz + 19.5, rz + 23));
    huts[i] = { x, y, roof, sil, z: tween(i === FAV ? LIFT * 0.7 : 0), last: NaN, mid: P(x, y, 18) };
  }
  hut(0);
  hut(1);
  // the jetty with its planks and the two side walks
  const walk = (x0, y0, x1, y1) => {
    const n = Math.round(Math.max(x1 - x0, y1 - y0) / 5), along = x1 - x0 > y1 - y0;
    let p = "", d = "";
    for (let i = 0; i <= n; i += 3) { const t = i / n; p += along ? seg(P(x0 + (x1 - x0) * t, y1, 0), P(x0 + (x1 - x0) * t, y1, FZ - 3)) : seg(P(x1, y0 + (y1 - y0) * t, 0), P(x1, y0 + (y1 - y0) * t, FZ - 3)); }
    path(p, "nf");
    block(x0, y0, x1, y1, FZ - 3, FZ - 0.6, 1, 0.7);
    for (let i = 1; i < n; i++) { const t = i / n; d += along ? seg(P(x0 + (x1 - x0) * t, y0 + 1, FZ - 0.6), P(x0 + (x1 - x0) * t, y1 - 1, FZ - 0.6)) : seg(P(x0 + 1, y0 + (y1 - y0) * t, FZ - 0.6), P(x1 - 1, y0 + (y1 - y0) * t, FZ - 0.6)); }
    path(d, "nf lo");
  };
  for (const x of [92, 136]) walk(x - 3, 38, x + 3, JY - 4);
  walk(62, JY - 4, 150, JY + 4);
  walk(148, JY - 12, 165, JY + 12);
  for (const x of [84, 127]) walk(x - 3, JY + 4, x + 3, 85);
  hut(2);
  hut(3);

  const up = P(0, 0, 1)[1] - P(0, 0, 0)[1];
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const h of huts) {
      const v = tval(h.z, now);
      if (v !== h.last) { h.last = v; h.roof.setAttribute("transform", `translate(0 ${up * v})`); }
      if (!tdone(h.z, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = 52;
    huts.forEach((h, i) => { const d = Math.hypot(h.mid[0] - sx, h.mid[1] - sy); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = huts[a >= 0 ? a : act];
    act = a;
    huts.forEach((h, i) => {
      const gap = (o) => Math.hypot(h.x - o.x, h.y - o.y) / 40, d = a < 0 ? 0 : gap(huts[a]);
      tset(h.z, a < 0 ? (i === FAV ? LIFT * 0.7 : 0) : i === a ? LIFT : d < 1.1 ? 9 : 4, now, from ? gap(from) * stag : 0);
      h.sil.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "hut " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "islandresort",
  means: "A palm island with thatched huts on stilts along a jetty: the hut under the pointer lifts its roof, the others a little.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[180, 195], [245, 125], [235, 220], null],
  mount,
});
