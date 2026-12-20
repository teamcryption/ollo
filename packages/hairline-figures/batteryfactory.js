/**
 * Battery factory: a pack line. Four packs ride a conveyor under a gantry;
 * the gantry's head carries six cells, and trays of loose cells wait behind.
 * The pointer picks a pack: the head travels over to it, high while it is
 * far and lower as it arrives, and sets its cells in; the packs before it are
 * full and the ones after it empty, filling out from the pointer. At rest the
 * head hovers low over the third pack, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row, with a spring for the head and a
 * tween per pack; the hit is by screen x along the packs' tops, which never move.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.74, PX = [-51, -17, 17, 51], TOP = 17, CH = 13, BEAM = 60, FAV = 2, CELLS = [];
for (const y of [11, 21]) for (const x of [-8.5, 0, 8.5]) CELLS.push([x, y]);

/** Small builders on one camera: boxes, round posts, round bars, lines and flat outlines. */
function kit(C, P) {
  const front = facing(C);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.6, b = 0.9) => { const s = solid(to); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const cyl = (s, x, y, r, z0, z1, b = 0.9) => { put(s, prism(P, front, at(circ(r, 28), x, y), at(circ(r - b, 28), x, y), z0, z1)); return s; };
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * C.S * Math.cos(i * Math.PI / 8), b + r * C.S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const flat = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: poly(pts.map((q) => P(...q))) }, to);
  return { box, cyl, bar, line, flat };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-82, -44, -4], [82, 44, -4], [82, -44, -4], [-82, 44, -4], [-76, -4, 72]], 200, 168);
  const P = proj(C), { box, cyl, bar, line } = kit(C, P);
  const g = mk("g", {}, svg);
  box(g, -82, -44, 82, 44, -4, 0, 6, 2);
  // loose cells in their trays, behind the line
  for (const x of [-46, 0, 46]) {
    box(g, x - 17, -38, x + 17, -18, 0, 12, 2); box(g, x - 18, -39, x + 18, -17, 12, 16, 2);
    for (const v of [-33, -23]) for (const u of [-12, -4, 4, 12]) cyl(solid(g), x + u, v, 3.1, 16, 24);
  }
  // the gantry's far frame, then the conveyor with its rollers
  const post = (x, y) => box(g, x - 2.5, y - 2.5, x + 2.5, y + 2.5, 0, BEAM, 1);
  const frame = (x) => { post(x, -4); box(g, x - 3, -8, x + 3, 22, BEAM - 5, BEAM, 1.2); };
  frame(-74);
  box(g, -69, 1, 69, 31, 0, 10, 3);
  for (let x = -63; x < 66; x += 9) mk("path", { class: "nf lo", d: poly(circ(2.4, 18).map((q) => P(x + q.u, 31, 5 + q.v))) }, g);

  const packs = PX.map((x, i) => {
    const tray = box(g, x - 14, 4, x + 14, 28, 10, TOP, 2.5, 1.2);
    for (const [u, v] of CELLS) mk("path", { class: "nf lo", d: poly(circ(3.4, 20).map((q) => P(x + u + q.u, v + q.v, TOP))) }, tray.g);
    return { x, i, tray, cells: CELLS.map(() => solid(tray.g)), h: tween(i < FAV ? 1 : 0), last: NaN };
  });
  // the head: six cells under a plate on a column, then the beam it rides, its carriage and the near frame
  const head = mk("g", {}, g), held = CELLS.map(() => solid(head)), plate = solid(head), col = solid(g);
  box(g, -74, 13, 74, 19, BEAM, BEAM + 5, 1.5);
  const cart = solid(g), front = facing(C);
  frame(74);
  const hx = spring(PX[FAV]), low = spring(8);
  let key = "";
  function drawHead() {
    const x = hx.x, z = TOP + low.x + clamp(Math.abs(hx.t - x) * 1.2, 0, 17), k = x.toFixed(2) + z.toFixed(2);
    if (k === key) return;
    key = k;
    CELLS.forEach(([u, v], j) => cyl(held[j], x + u, v, 3.4, z, z + CH));
    put(plate, prism(P, front, ...rings(x - 13, 6, x + 13, 26, 2, 1), z + CH, z + CH + 3.5));
    put(col, prism(P, front, ...rings(x - 3, 13, x + 3, 19, 1, 0.6), z + CH + 3.5, BEAM));
    put(cart, prism(P, front, ...rings(x - 8, 10, x + 8, 22, 2, 1), BEAM - 2, BEAM + 9));
  }
  function drawPack(p, h) {
    if (h === p.last) return;
    p.last = h;
    CELLS.forEach(([u, v], j) => { p.cells[j].g.setAttribute("visibility", h < 0.02 ? "hidden" : "visible"); cyl(p.cells[j], p.x + u, v, 3.4, TOP, TOP + CH * h); });
  }
  const B = register(stage, (dt, now) => {
    let m = stepS(hx, dt);
    m = stepS(low, dt) || m;
    drawHead();
    for (const p of packs) { drawPack(p, tval(p.h, now)); if (!tdone(p.h, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  for (const s of [...held, plate]) s.sil.classList.add("hi");
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now(), k = a < 0 ? FAV : a;
    hx.t = PX[k]; low.t = a < 0 ? 8 : 0;
    packs.forEach((p, i) => tset(p.h, i < k ? 1 : 0, now, Math.abs(i - k) * stag));
    read.textContent = a < 0 ? "rest" : (a + 1) * 6 + " cells";
    B.wake();
  }
  // the row is read along the packs' tops, which never move
  const X = PX.map((x) => P(x, 16, TOP)[0]);
  const hit = ([sx, sy]) => (sx < X[0] - 40 || sx > X[3] + 40 || sy < 30 ? -1 : X.reduce((b, x, i) => (Math.abs(x - sx) < Math.abs(X[b] - sx) ? i : b), 0));
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "batteryfactory",
  means: "A battery pack line: the gantry runs to the pack under the pointer and sets six cells in; the packs before it are already full.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[118, 158], [160, 179], [243, 221], null],
  mount,
});
