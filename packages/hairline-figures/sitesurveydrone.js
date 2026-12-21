/**
 * Site survey: a plot of stepped contour terraces with two summits, a corner
 * stake with a flag at each corner and a survey grid ruled on the plot, and a
 * quadcopter hovering high above, sighting three stakes along dashed lines.
 * The pointer picks a contour: every layer above it lifts, the gaps closing
 * with distance, and the drone climbs with the stack. At rest the hill is
 * closed and one contour is bright. The slider is how far the layers part.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 128, M = S / 2, TH = 7, FAV = 2, DZ = 30;
// contour blobs: level, centre, radius, shape harmonics
const BLOBS = [
  { lv: 0, x: M, y: M, r: 56, a: 0.08, p: 0.4 },
  { lv: 1, x: M - 3, y: M - 2, r: 45, a: 0.1, p: 1.3 },
  { lv: 2, x: M - 4, y: M - 4, r: 34, a: 0.14, p: 0.2 },
  { lv: 3, x: M - 14, y: M - 12, r: 18, a: 0.1, p: 0.9 },
  { lv: 3, x: M + 12, y: M + 6, r: 15, a: 0.1, p: 2 },
  { lv: 4, x: M - 15, y: M - 13, r: 10, a: 0.06, p: 1.4 },
];
const NL = 5;

function blobRing(b, inset = 0, n = 56) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, rr = b.r * (1 + b.a * Math.cos(2 * t + b.p) + 0.04 * Math.cos(3 * t + b.p * 2)) - inset;
    pts.push({ u: b.x + rr * Math.cos(t), v: b.y + rr * Math.sin(t), t });
  }
  pts.forEach((q, i) => { const a = pts[(i + n - 1) % n], c = pts[(i + 1) % n], du = c.u - a.u, dv = c.v - a.v, l = Math.hypot(du, dv); q.nu = dv / l; q.nv = -du / l; });
  return pts;
}
const inBlob = (b, x, y) => { const t = Math.atan2(y - b.y, x - b.x); return Math.hypot(x - b.x, y - b.y) < b.r * (1 + b.a * Math.cos(2 * t + b.p) + 0.04 * Math.cos(3 * t + b.p * 2)); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;
  const C = Cam(45, 0.5, 1.4);
  const top = NL * TH + 46 + DZ + 6;
  fit(C, [[0, 0, -5], [S, S, -5], [S, 0, -5], [0, S, -5], [M - 16, M - 16, top + 8], [M + 16, M - 16, top]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);

  { const [o, i] = rings(0, 0, S, S, 4, 1.4); put(solid(g), prism(P, front, o, i, -5, 0)); }
  let grid = ""; for (let k = 16; k < S; k += 16) { grid += seg(P(k, 3, 0), P(k, S - 3, 0)) + seg(P(3, k, 0), P(S - 3, k, 0)); }
  mk("path", { d: grid, class: "nf lo" }, g);
  const STK = [[8, 8], [S - 8, 8], [8, S - 8], [S - 8, S - 8]];
  const sight = mk("path", { class: "nf dash" }, g);
  const stake = ([x, y]) => {
    put(solid(g), prism(P, front, circ(1.3, 10).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), circ(0.8, 10).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), 0, 22));
    mk("path", { d: poly([P(x, y, 22), P(x + 6, y - 6, 19.5), P(x, y, 17)]), class: "nf" }, g);
  };
  stake(STK[0]); stake(STK[1]); stake(STK[2]);

  const layers = BLOBS.map((b, k) => {
    const ring = blobRing(b), inner = blobRing(b, 1.6), s = solid(g);
    return { k, b, ring, inner, s, last: NaN };
  });
  for (let lv = 0; lv < NL; lv++) for (const L of layers) if (L.b.lv === lv) g.appendChild(L.s.g);
  stake(STK[3]);
  const lift = Array.from({ length: NL }, () => tween(0));

  // the drone: body, four arms, rotor rings, a camera pod under it
  const dg = mk("g", {}, svg);
  { const at = (x, y, z) => P(M - 14 + x, M - 14 + y, z), Z = 0;
    for (const [ax, ay] of [[-1, -1], [1, -1]]) { mk("path", { d: seg(at(0, 0, Z + 2), at(ax * 12, ay * 12, Z + 3)), class: "nf" }, dg); mk("path", { d: poly(circ(8, 28).map((q) => at(ax * 12 + q.u, ay * 12 + q.v, Z + 4))), class: "nf" }, dg); }
    mk("path", { d: poly(hull(circ(3, 12).map((q) => at(q.u, q.v, Z - 4)).concat(circ(3, 12).map((q) => at(q.u, q.v, Z - 1))))), class: "nf" }, dg);
    const [o, i] = rings(M - 20, M - 20, M - 8, M - 8, 3, 1.2); const bs = solid(dg); put(bs, prism(P, front, o, i, Z, Z + 4)); dg.body = bs;
    for (const [ax, ay] of [[-1, 1], [1, 1]]) { mk("path", { d: seg(at(0, 0, Z + 2), at(ax * 12, ay * 12, Z + 3)), class: "nf" }, dg); mk("path", { d: poly(circ(8, 28).map((q) => at(ax * 12 + q.u, ay * 12 + q.v, Z + 4))), class: "nf" }, dg); }
  }
  const o0 = P(0, 0, 0);

  function zOf(lv, now) { let z = 0; for (let j = 1; j <= lv; j++) z += tval(lift[j], now); return lv * TH + z; }
  let lastD = NaN;
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of lift) if (!tdone(t, now)) moving = true;
    for (const L of layers) {
      const z0 = zOf(L.b.lv, now);
      if (z0 === L.last) continue;
      L.last = z0;
      put(L.s, { sil: poly(hull(ringAt(P, L.ring, z0).concat(ringAt(P, L.ring, z0 + TH)))), crease: open(ringAt(P, run(L.inner, front), z0 + TH)) });
    }
    const dz = zOf(NL - 1, now) + TH + DZ;
    if (dz !== lastD) {
      lastD = dz;
      const p = P(0, 0, dz);
      dg.setAttribute("transform", `translate(0 ${(p[1] - o0[1]).toFixed(2)})`);
      const d = P(M - 14, M - 14, dz - 4);
      sight.setAttribute("d", [STK[0], STK[1], STK[2]].map(([x, y]) => seg(d, P(x, y, 22))).join(""));
    }
    return moving;
  });
  bag.add(B.unregister);

  /** The highest contour whose resting top holds the pointer; the plot itself is contour 1. */
  function hit([sx, sy]) {
    for (let lv = NL - 1; lv >= 0; lv--) {
      const [x, y] = unproj(C, sx, sy, (lv + 1) * TH);
      if (layers.some((L) => L.b.lv === lv && inBlob(L.b, x, y))) return lv;
    }
    const [x, y] = unproj(C, sx, sy, 0);
    return x > -4 && y > -4 && x < S + 4 && y < S + 4 ? 0 : -1;
  }

  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act >= 0 ? act : FAV;
    act = a;
    for (let j = 1; j < NL; j++) {
      const d = j - (a < 0 ? FAV : a) - 1, z = a < 0 ? 0 : d < 0 ? 0 : clamp(gap * Math.pow(0.55, d), 0, gap);
      tset(lift[j], z, now, Math.abs(j - from) * 45);
    }
    for (const L of layers) L.s.sil.classList.toggle("hi", L.b.lv === (a < 0 ? FAV : a));
    read.textContent = a < 0 ? "rest" : (a + 1) * 5 + " m";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gap = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "sitesurveydrone",
  means: "A staked contour site under a survey drone: the layers above the one under the pointer lift, and the drone climbs with them.",
  rules: [1, 2, 3, 5],
  range: [6, 14, 22],
  tour: [[200, 150], [164, 216], [120, 230], null],
  mount,
});
