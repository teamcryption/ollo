/**
 * Chip fab: a cleanroom bay. Four process tools stand along the back wall,
 * each with a screen and a load port; wafer pods hang from a ceiling track
 * above the ports, and a patterned wafer lies on an inspection stage in
 * front. The pointer picks a tool: its pod runs along the track and comes
 * down on its hoist to the port, and its neighbours come down a little after
 * it. At rest the pods hang at uneven heights, one lower, bright. The slider
 * is the stagger.
 *
 * The pattern: one of many in a single row; the hit is by screen x along the
 * load ports, which never move.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.78, TX = [-46, -14, 18, 50], PORT = 15, HI = 47, RAIL = 66, WALL = 76, FAV = 1;
const REST = [[-8, HI], [2, 30], [9, HI], [5, HI - 5]];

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
  fit(C, [[-74, -50, -4], [72, 50, -4], [72, -50, -4], [-74, 50, -4], [-74, -50, WALL], [72, -50, WALL]], 200, 166);
  const P = proj(C), front = facing(C), { box, cyl, bar, line, flat } = kit(C, P);
  const g = mk("g", {}, svg);
  box(g, -74, -50, 72, 50, -4, 0, 4, 2);
  // raised-floor tiles
  for (const x of [-34, 2, 38]) line(g, [[x, 0, 0], [x, 48, 0]]);
  for (const y of [8, 29]) line(g, [[-68, y, 0], [70, y, 0]]);
  box(g, -74, -50, 72, -46, 0, WALL, 1.5);
  box(g, -74, -50, -70, 50, 0, WALL, 1.5);
  // the side wall: a long window onto the next bay, and its air return
  const pane = (y0, y1, z0, z1) => flat(g, rrect(y0, z0, y1, z1, 2, 3).map((q) => [-70, q.u, q.v]));
  pane(-2, 20, 28, 56); pane(23, 45, 28, 56);
  for (const z of [6, 9, 12]) line(g, [[-70, 2, z], [-70, 41, z]]);
  // the tools: a body, a taller back half, a screen, a door line and a load port
  for (const x of TX) {
    box(g, x - 14, -46, x + 14, -30, 0, 48, 2);
    box(g, x - 14, -30, x + 14, -14, 0, 38, 2);
    flat(g, rrect(x - 10, 23, x + 3, 33, 1.2, 3).map((q) => [q.u, -14, q.v]));
    mk("path", { class: "nf lo", d: poly(circ(1.5, 14).map((q) => P(x + 8.5 + q.u, -14, 30 + q.v))) }, g);
    box(g, x - 9, -14, x + 9, 2, 0, PORT, 1.5);
    line(g, [[x, 2, 2], [x, 2, PORT - 3]]);
  }
  // the pods on their hoists, then the track that covers the carriages' tops
  const pods = TX.map((x, i) => {
    const grp = mk("g", {}, g), cable = mk("path", { class: "nf" }, grp), body = solid(grp), slots = mk("path", { class: "nf lo" }, body.g), lid = solid(grp), cart = solid(grp);
    return { x, cable, body, slots, lid, cart, dx: tween(REST[i][0]), z: tween(REST[i][1]), last: "" };
  });
  for (const x of [-60, 2, 64]) mk("path", { d: bar([[x, -46, RAIL + 5], [x, -6, RAIL + 5]], 1) }, g);
  box(g, -70, -9, 72, -3, RAIL, RAIL + 4, 1);
  // the inspection stage with its patterned wafer
  box(g, -14, 18, 30, 46, 0, 13, 3, 1.4);
  cyl(solid(g), 8, 32, 12.5, 13, 15.5, 1.1);
  for (const d of [-6, 0, 6]) { const w = Math.sqrt(121 - d * d) - 0.6; line(g, [[8 + d, 32 - w, 15.5], [8 + d, 32 + w, 15.5]]); line(g, [[8 - w, 32 + d, 15.5], [8 + w, 32 + d, 15.5]]); }
  cyl(solid(g), 25, 23, 2, 13, 33); box(g, 8, 20.5, 27, 25.5, 33, 37, 1.5); cyl(solid(g), 11, 23, 2.4, 27, 33);

  function draw(p, dx, z) {
    const k = dx.toFixed(2) + z.toFixed(2);
    if (k === p.last) return;
    p.last = k;
    const x = p.x + dx, b = [x - 8, -13.5, x + 8, 1.5];
    put(p.body, prism(P, front, ...rings(...b, 3, 1), z, z + 12));
    p.slots.setAttribute("d", [3, 5.5, 8].map((h) => open([P(x - 4.5, 1.5, z + h), P(x + 4.5, 1.5, z + h)])).join(""));
    put(p.lid, prism(P, front, ...rings(x - 4, -9.5, x + 4, -2.5, 1.5, 0.7), z + 12, z + 14.5));
    p.cable.setAttribute("d", open([P(x - 3, -6, z + 12), P(x - 3, -6, RAIL)]) + open([P(x + 3, -6, z + 12), P(x + 3, -6, RAIL)]));
    put(p.cart, prism(P, front, ...rings(x - 6, -10.5, x + 6, -1.5, 1.5, 0.8), RAIL - 4, RAIL));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const p of pods) { draw(p, tval(p.dx, now), tval(p.z, now)); if (!tdone(p.dx, now) || !tdone(p.z, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a < 0 ? act : a;
    act = a;
    pods.forEach((p, i) => {
      const n = Math.abs(i - a), wait = from < 0 ? 0 : Math.abs(i - from) * stag;
      tset(p.dx, a < 0 ? REST[i][0] : 0, now, wait);
      tset(p.z, a < 0 ? REST[i][1] : n === 0 ? PORT : n === 1 ? 28 : n === 2 ? 39 : HI, now, wait);
      for (const s of [p.body, p.lid]) s.sil.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : (a + 1) * 25 + " wafers";
    B.wake();
  }
  const X = TX.map((x) => P(x, -6, PORT)[0]);
  const hit = ([sx, sy]) => (sx < X[0] - 34 || sx > X[3] + 40 || sy < 12 || sy > 300 ? -1 : X.reduce((b, x, i) => (Math.abs(x - sx) < Math.abs(X[b] - sx) ? i : b), 0));
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "chipfab",
  means: "A chip fab cleanroom: the wafer pod over the tool under the pointer runs along the ceiling track and comes down to its load port.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[151, 166], [231, 207], [272, 227], null],
  mount,
});
