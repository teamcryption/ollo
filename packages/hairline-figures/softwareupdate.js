/**
 * Software update: an open laptop whose screen is a pair of sheets on two
 * rails. The new sheet, with its cog, comes down in front while the old one
 * goes up behind. The pointer's height sets how far down the new sheet is;
 * the cog turns with it, and the keys go down column by column as the update
 * runs. At rest the new sheet is part way in, bright. The slider is how far
 * the old sheet is sent up.
 *
 * The pattern: two parts on one spring, counter-moving, and a stagger along
 * the keys; the hit is the pointer's height against the resting screen.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid, tdone, tset, tval, tween,
} = HL;

const HX = 54, ZS = 10, SH = 58, TRAVEL = 42, REST = 0.3, COLS = 8, ROWS = 3, TOP = ZS + SH + 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let away = value;
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[-HX, -18, 0], [HX, 66, 0], [HX, -18, 0], [-HX, 66, 0], [-46, 0, ZS + SH + TRAVEL], [46, 0, ZS + SH + TRAVEL]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const path = (cls, d, par = g) => mk("path", { class: cls, d: d || "" }, par);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 0.9, par = g) => {
    const s = solid(par);
    put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1));
    return s;
  };
  /** A rounded plate w × h × t in any frame M(a, b, c); its face is at c = t. */
  const slab = (M, w, h, t, r = 2, b = 1.2) => ({
    sil: poly(hull([0, t].flatMap((c) => rrect(0, 0, w, h, r, 4).map((q) => M(q.u, q.v, c))))),
    crease: poly(rrect(b, b, w - b, h - b, Math.max(r - b, 0.4), 4).map((q) => M(q.u, q.v, t))),
  });
  /** A round bar of radius r along a line of world points. */
  const K1 = Math.hypot(P(1, -1, 0)[0] - P(0, 0, 0)[0], 0) / Math.SQRT2;
  const tube = (w, r) => {
    const p = w.map((q) => P(...q)), L = [], R = [];
    p.forEach((c, i) => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / n) * r * K1, ny = ((b[0] - a[0]) / n) * r * K1;
      L.push([c[0] + nx, c[1] + ny]);
      R.push([c[0] - nx, c[1] - ny]);
    });
    return poly(L.concat(R.reverse()));
  };
  const face = (x, y, z) => (a, b, c) => P(x + a, y + c, z + b);
  const old = solid(g), oldMarks = path("nf lo");
  for (const x of [-49, 49]) path("", tube([[x, -6, TOP - 4], [x, -6, TOP + 36]], 1.3));
  put(solid(g), slab(face(-HX, -9, 2), HX * 2, TOP - 2, 6, 6, 1.8));
  const pane = (x0, z0, x1, z1) => poly(rrect(x0, z0, x1, z1, 2, 4).map((q) => P(q.u, -3, q.v)));
  path("nf", pane(-46, ZS, 46, ZS + SH));
  // what the screen shows until it is covered: a window and two tiles
  path("nf lo", pane(-38, 18, 8, 58) + seg(P(-38, -3, 50), P(8, -3, 50)) + pane(15, 41, 38, 58) + pane(15, 18, 38, 35));
  box(-HX, -3, HX, 66, 0, 6, 6, 1.8);
  path("nf", poly(rrect(-17, 47, 17, 61, 2, 4).map((q) => P(q.u, q.v, 6))));
  const keys = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const x = -46 + c * 11.6, y = 8 + r * 12;
    keys.push({ c, r, s: solid(g), rg: rings(x, y, x + 10, y + 10, 2, 1.1), z: tween(4), last: NaN });
  }
  const sheet = solid(g), side = path(""), cog = path("sil"), hole = path("nf lo");
  sheet.sil.classList.add("hi");

  // the cog's outline: eight teeth with sloped flanks
  const tooth = [];
  for (let i = 0; i < 8; i++) for (const [d, r] of [[-0.3, 15], [-0.17, 20], [0.17, 20], [0.3, 15]]) tooth.push([((i + d) / 8) * Math.PI * 2, r]);
  const down = spring(REST);
  let last = "";
  function draw(p) {
    const key = p.toFixed(4) + "," + away;
    if (key === last) return;
    last = key;
    const Q = face(-46, 0, ZS + TRAVEL * (1 - p)), O = face(-46, -15, ZS + away * p);
    put(sheet, slab(Q, 92, SH, 3.5, 3, 1.6));
    put(old, slab(O, 92, SH, 3, 3, 1.6));
    oldMarks.setAttribute("d", poly(rrect(8, 8, 54, 48, 2, 4).map((q) => O(q.u, q.v, 3))) + poly(rrect(61, 31, 84, 48, 2, 4).map((q) => O(q.u, q.v, 3))));
    const ring = (c) => tooth.map(([a, r]) => Q(46 + r * Math.cos(a + p * 2.4), SH / 2 + r * Math.sin(a + p * 2.4), c));
    const lo = ring(3.5), hi = ring(8);
    side.setAttribute("d", lo.map((q, i) => { const j = (i + 1) % lo.length; return poly(hull([q, lo[j], hi[i], hi[j]])); }).join(""));
    cog.setAttribute("d", poly(hi));
    hole.setAttribute("d", [10, 6].map((r) => poly(circ(r, 36).map((q) => Q(46 + q.u, SH / 2 + q.v, 8)))).join(""));
  }
  const B = register(stage, (dt, now) => {
    let m = stepS(down, dt);
    draw(down.x);
    for (const k of keys) {
      const z = tval(k.z, now);
      if (z !== k.last) { k.last = z; put(k.s, prism(P, front, k.rg[0], k.rg[1], 6, 6 + z)); }
      if (!tdone(k.z, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function aim(t) {
    const now = performance.now(), p = t ?? REST, at = Math.round(p * COLS);
    over = t;
    down.t = p;
    for (const k of keys) tset(k.z, k.c < at ? 0.8 : 4.5, now, (Math.abs(k.c - at) + k.r * 0.5) * 35);
    read.textContent = t === null ? "rest" : Math.round(p * 100) + "%";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => aim(clamp((p[1] - 60) / 130, 0, 1)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { away = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "softwareupdate",
  means: "A laptop on rails: move down and the new screen lowers in, the old one leaves behind it and the keys go down.",
  rules: [1, 2, 5, 8],
  range: [24, 34, 42],
  tour: [[231, 68], [200, 140], [205, 221], null],
  mount,
});
