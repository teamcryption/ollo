/**
 * Recycling plant: an inclined conveyor carries scrap up into a sawtooth
 * hall, full bins and finished bales wait in the yard, and a baler stands at
 * the front. The pointer's height is the press: pull it down and the ram comes
 * down on the loose stock while the belt feeds the hall. At rest the ram, bright,
 * is part way. The slider is how hard the baler can press.
 *
 * The pattern: one number driven by the pointer's height, shared by ram and belt.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run,
  seg, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's kit: rounded, opaque solids and panels, projected by one camera. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.5) => { const m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, Math.min(r, m / 2), Math.min(1, m * 0.3)); return prism(P, front, a, b, z0, z1); };
  const box = (to, ...v) => { const s = solid(to); put(s, boxD(...v)); return s; };
  const taper = (to, foot, top, inner, z0, z1) => { const s = solid(to); put(s, { sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(inner, front), z1)) }); return s; };
  const cone = (to, x, y, R0, R1, z0, z1) => taper(to, at(circ(R0, 48), x, y), at(circ(R1, 48), x, y), at(circ(Math.max(R1 - 1.2, R1 * 0.6), 48), x, y), z0, z1);
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 8), b + r * S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  return { P, boxD, box, taper, cone, onX, onY, line, bar };
}

const S = 1.7, BX = [24, 56], BY = [14, 44], Z0 = 8, ZT = 52, REST = 38;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let low = ZT - value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-80, 52, -5], [80, -50, -5], [80, 52, -5], [-80, -50, -5], [-50, -46, 58]], 200, 164);
  const { P, boxD, box, taper, cone, onX, onY, line, bar } = kit(C, S);
  const g = mk("g", {}, svg), soft = (pts, r) => poly(fillet(pts, pts.map(() => r)));
  box(g, -80, -50, 80, 52, -5, 0, 5);
  // the hall: three sawtooth bays, each with its glazed side to the right
  const bays = [-76, -54, -32], X1 = -10, Y0 = -46, Y1 = -4, EAVE = 42, PEAK = 56;
  for (const x of bays) mk("path", { class: "sil", d: soft(hull([Y0, Y1].flatMap((y) => [[x, 0], [x + 22, 0], [x + 22, PEAK], [x, EAVE]].map(([u, z]) => P(u, y, z)))), 2) }, g);
  for (const x of bays) onX(g, x + 22, Y0 + 4, EAVE + 2.5, Y1 - 4, PEAK - 2.5, 0.8, "nf lo");
  mk("path", { d: soft([[-76, 0], [X1, 0], [X1, PEAK], [-32, EAVE], [-32, PEAK], [-54, EAVE], [-54, PEAK], [-76, EAVE]].map(([u, z]) => P(u, Y1, z)), 2) }, g);
  for (const x of bays) onY(g, Y1, x + 4, 22, x + 18, 34, 1, "nf lo");
  onX(g, X1, -37, 22, -9, 40, 1.5);
  // the inclined conveyor on its trestles, and the feed hopper at its foot
  const bz = (x) => lerp(29, 8, (x + 12) / 82), V0 = -33, V1 = -14;
  for (const x of [14, 40]) { line(g, [[x, V0, 0], [x, V0, bz(x) - 4]], "nf"); mk("path", { class: "sil", d: bar([[x, V1 - 2, 1], [x, V1 - 2, bz(x) - 5]], 1.5) }, g); }
  mk("path", { class: "sil", d: soft(hull([V0, V1].flatMap((y) => [[-10, 0], [70, 0], [-10, -6], [70, -6]].map(([x, d]) => P(x, y, bz(x) + d)))), 3) }, g);
  line(g, [[-10, V1 - 2, bz(-10)], [70, V1 - 2, bz(70)]]);
  for (let x = -4; x < 70; x += 9) line(g, [[x, V1, bz(x) - 1.6], [x, V1, bz(x) - 4.4]]);
  const belt = mk("g", {}, g), kinds = [[4.5, 8], [3.5, 6], [5, 5], [4, 9], [3.5, 5], [5, 7], [4, 6], [4.5, 9], [3.5, 7]];
  const lumps = kinds.map(([r, h]) => ({ r, h, s: solid(belt) }));
  taper(g, rrect(64, -33, 76, -14, 3, 6), rrect(62, -38, 78, -9, 3, 6), rrect(63.2, -36.8, 76.8, -10.2, 2, 6), 0, 17);
  // bins of sorted stock: bottles, cans, card
  [-74, -50, -26].forEach((x, k) => {
    taper(g, rrect(x + 2, 10, x + 18, 24, 2, 6), rrect(x, 8, x + 20, 26, 2, 6), rrect(x + 1.4, 9.4, x + 18.6, 24.6, 1.4, 6), 0, 16);
    if (k === 0) for (const [u, v] of [[6, 13], [14, 14], [6, 20], [14, 21]]) mk("path", { d: bar([[x + u, v, 17], [x + u, v, 20]], 3) }, g);
    if (k === 1) for (const [u, v] of [[7, 14], [14, 14], [10, 20]]) cone(g, x + u, v, 3, 3, 15, 23);
    if (k === 2) { box(g, x + 3, 11, x + 12, 22, 15, 21, 0.8); box(g, x + 10, 13, x + 18, 24, 15, 24, 0.8); }
  });
  // finished bales, strapped
  const bale = (x, y, z) => { box(g, x, y, x + 19, y + 14, z, z + 12, 1.5); for (const u of [5, 14]) line(g, [[x + u, y, z + 12], [x + u, y + 14, z + 12], [x + u, y + 14, z]]); };
  bale(-44, 34, 0); bale(-23, 34, 0); bale(-34, 34, 12); bale(-2, 34, 0);
  // the baler: bed, three posts (the front stays open to load), loose stock, ram and head
  const [x0, x1] = BX, [y0, y1] = BY, post = (x, y) => box(g, x - 2.5, y - 2.5, x + 2.5, y + 2.5, Z0, ZT, 1);
  box(g, x0 - 4, y0 - 4, x1 + 4, y1 + 4, 0, Z0, 2.5);
  post(x0, y0); post(x1, y0); post(x0, y1);
  const stock = solid(g), straps = mk("path", { class: "nf lo" }, g), ram = solid(g), rods = [solid(g), solid(g)];
  box(g, x0 - 4, y0 - 4, x1 + 4, y1 + 4, ZT, ZT + 9, 2.5);
  cone(g, 34, 29, 5, 5, ZT + 9, ZT + 14); cone(g, 46, 29, 5, 5, ZT + 9, ZT + 14);
  ram.sil.classList.add("hi");

  const sp = spring(REST);
  let last = NaN;
  function draw(z) {
    if (z === last) return;
    last = z;
    const b = (REST - z) * 0.12;
    put(stock, boxD(x0 + 5 - b, y0 + 4 - b, x1 - 5 + b, y1 - 4 + b, Z0, z, 2));
    straps.setAttribute("d", [0.3, 0.7].map((k) => { const x = lerp(x0 + 5, x1 - 5, k); return seg(P(x, y1 - 4 + b, Z0 + 1), P(x, y1 - 4 + b, z - 1)); }).join("") + [0.33, 0.66].map((k) => seg(P(x1 - 5 + b, y0 + 6, lerp(Z0, z, k)), P(x1 - 5 + b, y1 - 6, lerp(Z0, z, k)))).join(""));
    put(ram, boxD(x0 + 3, y0 + 3, x1 - 3, y1 - 3, z, z + 5, 2));
    rods.forEach((r, i) => put(r, boxD(i ? 43.5 : 31.5, 26.5, i ? 48.5 : 36.5, 31.5, z + 5, ZT + 1, 2.5)));
    // the belt feeds the hall by the same stroke
    lumps.forEach((l, i) => {
      const x = -14 + i * 12 - (REST - z) * 1.2, k = clamp(Math.min((x + 8) / 5, (64 - x) / 5), 0, 1);
      put(l.s, k < 0.15 ? { sil: "", crease: "" } : boxD(x - l.r, -23.5 - l.r * 1.1, x + l.r, -23.5 + l.r * 1.1, bz(x), bz(x) + l.h * k, 1.4));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  // the height is read against the press's own standing axis
  const foot = P(40, 29, 0)[1], up = foot - P(40, 29, 1)[1];
  function move([, py]) {
    const z = clamp((foot - py) / up - 4, Math.max(low, 12), ZT - 6);
    sp.t = z;
    read.textContent = Math.round((ZT - 6 - z) * 1.2) + " t";
    B.wake();
  }
  draw(REST); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { low = ZT - v; }, destroy: bag.dispose };
}

hairline({
  name: "recyclingplant",
  means: "A recycling plant: the baler's ram follows the pointer down onto the stock while the inclined belt feeds the sorting hall.",
  rules: [3, 5, 6, 8],
  range: [24, 38, 40],
  tour: [[250, 150], [250, 240], [150, 200], null],
  mount,
});
