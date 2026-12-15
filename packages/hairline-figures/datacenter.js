/**
 * Server room: seven racks round the corner of a raised, tiled floor, a cooling
 * unit with its round fan grille in the corner between the two rows. The
 * pointer picks a rack: its mesh door swings open on the servers inside, and
 * the doors beside it swing less, staggered along the rows. At rest one door
 * stands ajar, bright. The slider is the stagger.
 *
 * The pattern: one of many along a bent row (lockers), on tweens. The hit is
 * the rack whose resting front is nearest the pointer; the racks never move.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const RW = 21, D = 20, RH = 50, FZ = 9, GAP = 1, FX = 110, FY = 92, FAV = 5;
const OPEN = [88, 26, 14, 5, 0, 0], DW = RW - 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[0, 0, 0], [FX, 0, 0], [0, FY, 0], [FX, FY, 0], [0, 0, FZ + RH], [FX, 0, FZ + RH], [0, FY, FZ + RH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // a rack's front, either way round: u along it, o out of it
  const at = (r) => (u, o, z) => (r.side ? P(D + o, r.s + u, z) : P(r.s + u, D + o, z));

  // the raised floor: a deck on a recessed plinth, its tiles
  const [pr] = rings(5, 5, FX - 5, FY - 5, 3, 1);
  put(solid(g), prism(P, front, pr, null, 0, 5));
  const [fr, fi] = rings(0, 0, FX, FY, 3, 1.4);
  put(solid(g), prism(P, front, fr, fi, 5, FZ));
  let tiles = "";
  for (let x = D + 18; x < FX; x += 18) tiles += seg(P(x, D, FZ), P(x, FY - 2, FZ));
  for (let y = D + 18; y < FY; y += 18) tiles += seg(P(D, y, FZ), P(FX - 2, y, FZ));
  mk("path", { d: tiles, class: "nf lo" }, g);

  // the cooling unit in the corner
  const [cr, ci] = rings(1, 1, D + 1, D + 1, 2, 1.2);
  put(solid(g), prism(P, front, cr, ci, FZ, FZ + RH + 5));
  mk("path", { d: [7, 4].map((r) => poly(circ(r, 32).map((q) => P(11 + q.u, 11 + q.v, FZ + RH + 5)))).join(""), class: "nf lo" }, g);

  // three racks down the left wall from its near end, then three along the back
  const racks = [];
  for (let k = 0; k < 3; k++) racks.push({ side: 1, s: D + 3 + (2 - k) * (RW + GAP) });
  for (let k = 0; k < 4; k++) racks.push({ side: 0, s: D + 3 + k * (RW + GAP) });
  racks.forEach((r, k) => { r.k = k; r.rest = [0, 18, 0, 8, 12, 78, 22][k]; });

  const body = (r) => {
    const [a, b] = r.side ? rings(1, r.s, D, r.s + RW, 1.6, 1.1) : rings(r.s, 1, r.s + RW, D, 1.6, 1.1), Q = at(r);
    put(solid(g), prism(P, front, a, b, FZ, FZ + RH));
    // the bay and the servers in it
    mk("path", { d: poly(rrect(2, FZ + 3, RW - 2, FZ + RH - 3, 1, 3).map((q) => Q(q.u, 0, q.v))), class: "nf lo" }, g);
    let d = "";
    for (let z = FZ + 10; z < FZ + RH - 5; z += 7) d += seg(Q(3.5, 0, z), Q(RW - 3.5, 0, z));
    mk("path", { d, class: "nf" }, g);
    for (let i = 0; i < 6; i++) place(mk("circle", { r: 1.1, class: i % 3 === r.k % 3 ? "dot m" : "dot off" }, g), Q(i % 2 ? 6 : 9, 0, FZ + 6.6 + i * 7));
  };
  // farthest first: the back row from the corner, the left row from the corner
  racks.filter((r) => !r.side).forEach(body);
  racks.filter((r) => r.side).sort((a, b) => a.s - b.s).forEach(body);
  for (const r of [...racks].sort((a, b) => a.side - b.side || a.s - b.s)) {
    r.door = solid(g);
    r.mesh = mk("path", { class: "nf lo" }, r.door.g);
    r.grip = mk("path", { class: "nf" }, r.door.g);
    r.a = tween(r.rest);
    r.last = NaN;
  }

  function draw(r, deg) {
    if (deg === r.last) return;
    r.last = deg;
    const a = rad(deg), c = Math.cos(a), s = Math.sin(a), Q = at(r);
    // w along the door from its hinge, t through its thickness
    const p = (w, t, z) => Q(1 + w * c - t * s, 0.3 + w * s + t * c, z);
    const ring = rrect(0, FZ + 1.5, DW, FZ + RH - 1.5, 1.2, 3), inner = rrect(2.6, FZ + 4.5, DW - 2.6, FZ + RH - 4.5, 1, 3);
    // the face that looks at the viewer: the inside, once the door has swung past the line of sight
    const t = c > s ? 1.3 : 0;
    put(r.door, { sil: poly(hull(ring.map((q) => p(q.u, 0, q.v)).concat(ring.map((q) => p(q.u, 1.3, q.v))))), crease: poly(inner.map((q) => p(q.u, t, q.v))) });
    let m = "";
    for (let i = 1; i < 4; i++) { const w = 2.6 + (i * (DW - 5.2)) / 4; m += seg(p(w, t, FZ + 6), p(w, t, FZ + RH - 6)); }
    r.mesh.setAttribute("d", m);
    r.grip.setAttribute("d", seg(p(DW - 1.3, t, FZ + RH / 2 - 4), p(DW - 1.3, t, FZ + RH / 2 + 4)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const r of racks) { draw(r, tval(r.a, now)); if (!tdone(r.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = racks.map((r) => at(r)(RW / 2, 0, FZ + RH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, (m[1] - sy) * 0.45); if (d < bd) { bd = d; best = k; } });
    return bd < 38 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    racks.forEach((r, k) => {
      tset(r.a, a < 0 ? r.rest : OPEN[clamp(Math.abs(k - a), 0, 5)], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      r.door.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "rack " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "datacenter",
  means: "Two rows of server racks on a raised floor: the door under the pointer swings open on its servers, and the doors beside it swing less.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[107, 148], [235, 131], [295, 161], null],
  mount,
});
