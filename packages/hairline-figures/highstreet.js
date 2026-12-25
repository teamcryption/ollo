/**
 * High street: four shops in a row on a pavement, each with its own top, a
 * flat parapet with its cornice, a gable, a round pediment and a stepped
 * parapet, two windows above, a wide shop window with its door below, and a
 * striped awning with a scalloped valance on its roller. A lamp post stands
 * at one end of the pavement and a tree in its pit at the other. The pointer
 * picks a shop: its awning rolls right out over the pavement, its cheeks open,
 * and the others roll out less, staggered from it. At rest one awning is half out, bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is the shop whose resting
 * middle is nearest the pointer's screen x, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, W = 30, X0 = 18, L = X0 * 2 + N * W, Y0 = 6, D = 34, DY = 66, PZ = 4, ZA = PZ + 20, OUT = [22, 27, 20, 25];
const HT = [40, 46, 38, 44], REST = [0, 12, 0, 3], FAV = 1, FALL = [1, 0.6, 0.32, 0.16];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[0, 0, 0], [L, 0, 0], [0, DY, 0], [L, DY, 0], [X0 + W * 1.5, D, PZ + 46 + 13], [L - 8, DY - 12, 46], [X0 + 2 * W, D + 30, PZ]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  { const [r, i] = rings(0, 0, L, DY, 6, 1.6); put(solid(g), prism(P, front, r, i, 0, PZ)); }
  mk("path", { class: "nf lo", d: seg(P(2, DY - 8, PZ), P(L - 2, DY - 8, PZ)) + [1, 2, 3, 4, 5, 6, 7].map((k) => seg(P(k * L / 8, D + 2, PZ), P(k * L / 8, DY - 8, PZ))).join("") }, g);

  // the lamp post, at the far end of the pavement
  const ring = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  put(solid(g), prism(P, front, ring(8, DY - 14, 2.6), null, PZ, PZ + 2));
  put(solid(g), prism(P, front, ring(8, DY - 14, 0.9), null, PZ + 2, PZ + 50));
  put(solid(g), prism(P, front, ring(8, DY - 14, 3.2), ring(8, DY - 14, 2.4), PZ + 46, PZ + 50));

  // a top for each shop, as a profile in its front face: [u, height over the eave]
  const TOPS = [
    [[0, 0], [0, 3], [-1, 3], [-1, 5], [W + 1, 5], [W + 1, 3], [W, 3], [W, 0]],
    [[0, 0], [W / 2, 13], [W, 0]],
    [[0, 0], [0, 4], ...Array.from({ length: 9 }, (_, i) => [W / 2 - 10 * Math.cos((i / 8) * Math.PI), 4 + 8 * Math.sin((i / 8) * Math.PI)]), [W, 4], [W, 0]],
    [[0, 0], [0, 4], [6, 4], [6, 8], [12, 8], [12, 11], [18, 11], [18, 8], [24, 8], [24, 4], [W, 4], [W, 0]],
  ];
  const shops = [];
  for (let k = 0; k < N; k++) {
    const x0 = X0 + k * W, ze = PZ + HT[k], grp = mk("g", {}, g);
    const prof = [[0, PZ], ...TOPS[k].map(([u, z]) => [u, ze + z]), [W, PZ]], at = (y) => prof.map(([u, z]) => P(x0 + u, y, z));
    mk("path", { class: "sil", d: poly(hull(at(Y0).concat(at(D)))) }, grp);
    const f = (a, za, b, zb) => poly([P(x0 + a, D, za), P(x0 + b, D, za), P(x0 + b, D, zb), P(x0 + a, D, zb)]);
    const dl = k % 2 ? W - 9 : 2.5, wl = k % 2 ? 2.5 : 10.5;
    let m = poly(at(D).slice(1, -1).map((p) => p)).replace(/Z$/, "") + seg(P(x0, D, ze), P(x0 + W, D, ze));
    m += f(dl, PZ, dl + 6.5, PZ + 15) + f(wl, PZ + 2.5, wl + 17, PZ + 15) + seg(P(x0 + wl + 8.5, D, PZ + 2.5), P(x0 + wl + 8.5, D, PZ + 15));
    m += f(5, PZ + 24, 12, PZ + 33) + f(18, PZ + 24, 25, PZ + 33) + seg(P(x0 + 1, D, PZ + 21), P(x0 + W - 1, D, PZ + 21));
    if (k === 1) m += poly(Array.from({ length: 16 }, (_, i) => P(x0 + W / 2 + 2.2 * Math.cos(i * 0.39), D, ze + 5 + 2.2 * Math.sin(i * 0.39))));
    mk("path", { class: "nf lo", d: open(at(D).slice(1, -1)) + m.replace(/^M[^M]*/, "") }, grp);
    const roll = solid(grp), aw = mk("path", { class: "sil" }, grp), st = mk("path", { class: "nf lo" }, grp);
    { const [r, i] = rings(x0 + 1.5, D, x0 + W - 1.5, D + 2.4, 1.2, 0.5); put(roll, prism(P, front, r, i, ZA - 1.2, ZA + 1.2)); }
    shops.push({ k, x0, aw, st, e: tween(REST[k]), last: NaN });
  }
  function draw(s, e) {
    if (Math.abs(e - s.last) < 0.01) return;
    s.last = e;
    const a = s.x0 + 2, b = s.x0 + W - 2, y = D + 1.2 + e, z = ZA - e * 0.5, v = 3.2;
    const val = []; for (let i = 0; i <= 10; i++) { const x = b - ((b - a) * i) / 10; val.push(P(x, y, z - v + (i % 2 ? 0 : 1.2))); }
    s.aw.setAttribute("d", e < 0.6 ? "" : poly([P(a, D + 1.2, ZA), P(b, D + 1.2, ZA), P(b, y, z), P(b, y, z - v), ...val.slice(1, -1), P(a, y, z - v), P(a, y, z)]) + poly([P(b, D + 1.2, ZA), P(b, y, z), P(b, y, z - v), P(b, D + 1.2, ZA - 2 - e * 0.35)]));
    let d = seg(P(a, y, z), P(b, y, z));
    for (let i = 1; i < 6; i++) { const x = a + ((b - a) * i) / 6; d += seg(P(x, D + 1.2, ZA), P(x, y, z)); }
    s.st.setAttribute("d", e < 0.6 ? "" : d);
  }

  // the tree in its pit, at the near end
  const tx = L - 9, ty = DY - 14;
  put(solid(g), prism(P, front, rings(tx - 4, ty - 4, tx + 4, ty + 4, 1, 0.6)[0], rings(tx - 4, ty - 4, tx + 4, ty + 4, 1, 0.6)[1], PZ, PZ + 1));
  put(solid(g), prism(P, front, ring(tx, ty, 0.9), null, PZ + 1, PZ + 22));
  { const at = (r, z) => circ(r, 20).map((q) => P(tx + q.u, ty + q.v, z)); mk("path", { class: "sil", d: poly(hull([...at(4, PZ + 20), ...at(8, PZ + 28), ...at(7, PZ + 36), ...at(2, PZ + 42)])) }, g); }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of shops) { draw(s, tval(s.e, now)); if (!tdone(s.e, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = shops.map((s) => P(s.x0 + W / 2, D, PZ + 20));
  function hit([sx, sy]) {
    const d = mids.map((m) => Math.abs(sx - m[0])), i = d.indexOf(Math.min(...d));
    return d[i] < 40 && Math.abs(sy - mids[i][1]) < 85 ? i : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    shops.forEach((s, k) => {
      tset(s.e, a < 0 ? REST[k] : FALL[Math.abs(k - a)] * OUT[k], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      s.aw.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : OUT[a] * 10 + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "highstreet",
  means: "Four shop fronts on a high street: the striped awning under the pointer rolls right out over the pavement, the others less.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[130, 127], [170, 147], [251, 187], null],
  mount,
});
