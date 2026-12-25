/**
 * Microfinance: a small market stall, a counter with a crate of produce and a
 * coin stack, four posts, and a striped awning that unrolls from a roller
 * along the back. The pointer picks a stripe by where it is along the stall:
 * every stripe up to it unrolls fully, the ones past it stay rolled shorter
 * and shorter, staggered from it, and the coin stack grows with the share.
 * At rest the awning is half out, its leading stripe bright. The slider is
 * the stagger.
 *
 * The pattern: one of many in a single row; the pick is the stripe whose
 * resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, facing, fillet, fit, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, X0 = 2, X1 = 70, SW = (X1 - X0) / N, YB = 4, YF = 48, ZT = 62, ZF = 47, CZ = 26, FAV = 1;
const len = (k, a) => (k <= a ? 1 : Math.max(0.1, 1 - 0.45 * (k - a)));
const disc = (cx, cy, r, n = 6) => rrect(cx - r, cy - r, cx + r, cy + r, r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[0, 2, 0], [72, 50, 0], [72, 2, 0], [0, 50, 0], [0, 0, ZT + 4], [72, 0, ZT + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.7) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const post = (x, y, z1) => put(solid(g), prism(P, front, disc(x, y, 1.6), disc(x, y, 1.1), 0, z1));
  const at = (x, s) => P(x, lerp(YB, YF, s), lerp(ZT, ZF, s));

  // back posts, the counter with its panel lines, the crate and the coins, front posts
  post(X0, YB, ZT); post(X1, YB, ZT);
  const counter = box(g, 0, 22, 72, 42, 0, CZ, 2.5, 1.2);
  let lines = "";
  for (let x = 12; x < 72; x += 12) lines += open([P(x, 42, 3), P(x, 42, CZ - 4)]);
  mk("path", { class: "nf lo", d: lines + open([P(2, 42, CZ - 4), P(70, 42, CZ - 4)]) }, counter.g);
  const crate = box(g, 8, 26, 26, 38, CZ, CZ + 7, 1.4, 0.7);
  for (let i = 0; i < 3; i++) { const fr = solid(crate.g); put(fr, prism(P, front, disc(12 + i * 5, 32, 2.4), disc(12 + i * 5, 32, 1.8), CZ + 7, CZ + 10)); }
  const coins = solid(g), coinLines = mk("path", { class: "nf lo" }, coins.g);
  post(X0, 40, lerp(ZT, ZF, (40 - YB) / (YF - YB)) - 1); post(X1, 40, lerp(ZT, ZF, (40 - YB) / (YF - YB)) - 1);

  // the awning stripes, then the roller over their heads
  const stripes = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    stripes.push({ k, x0: X0 + k * SW + 0.5, x1: X0 + (k + 1) * SW - 0.5, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), s: tween(len(k, FAV)), last: NaN });
  }
  const roll = mk("g", {}, g);
  { const pts = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, y = YB + 2.6 * Math.cos(a), z = ZT + 1 + 2.6 * Math.sin(a); pts.push(P(X0 - 2, y, z), P(X1 + 2, y, z)); }
    mk("path", { class: "sil", d: poly(HL.hull(pts)) }, roll); }

  function drawStripe(s, L) {
    if (L === s.last) return;
    s.last = L;
    const m = (s.x0 + s.x1) / 2, w = s.x1 - s.x0, ss = L * 0.92;
    const pts = [[s.x0, 0], [s.x1, 0], [s.x1, ss], [m, ss + 0.08 * L], [s.x0, ss]];
    s.sil.setAttribute("d", poly(fillet(pts, [0.3, 0.3, 2, 3, 2], 4).map(([x, t]) => at(x, t))));
    s.cr.setAttribute("d", s.k % 2 ? open([at(m - w / 4, 0.02), at(m - w / 4, ss)]) + open([at(m + w / 4, 0.02), at(m + w / 4, ss)]) : open([at(s.x0 + 1, ss - 0.03), at(s.x1 - 1, ss - 0.03)]));
  }
  let cLast = NaN;
  const cz = tween(4 + 2 * (FAV + 1));
  function drawCoins(h) {
    if (h === cLast) return;
    cLast = h;
    put(coins, prism(P, front, disc(56, 32, 4), disc(56, 32, 3.3), CZ, CZ + h));
    let d = "";
    for (let z = CZ + 2; z < CZ + h - 0.5; z += 2) d += open(ringAt(P, run(disc(56, 32, 4), front), z));
    coinLines.setAttribute("d", d);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    stripes.forEach((s) => { drawStripe(s, tval(s.s, now)); if (!tdone(s.s, now)) moving = true; });
    drawCoins(tval(cz, now));
    return moving || !tdone(cz, now);
  });
  bag.add(B.unregister);

  // the hit: the stripe whose resting middle is nearest the pointer's x
  const mids = stripes.map((s) => at((s.x0 + s.x1) / 2, 0.5));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 20 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, pick = a < 0 ? FAV : a;
    act = a;
    stripes.forEach((s, k) => {
      tset(s.s, len(k, pick), now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.sil.classList.toggle("hi", k === pick);
    });
    tset(cz, 4 + 2 * (pick + 1), now, 0);
    read.textContent = a < 0 ? "rest" : Math.round(((a + 1) / N) * 100) + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "microfinance",
  means: "A market stall on a small loan: the awning unrolls up to the stripe under the pointer and the coin stack grows with it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[141, 85], [209, 120], [255, 142], null],
  mount,
});
