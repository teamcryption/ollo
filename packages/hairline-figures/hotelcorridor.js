/**
 * Hotel corridor: an open-top cutaway of a corridor, its back wall lined
 * with four room doors, wall lamps between them, an end wall on the left and
 * a housekeeping trolley with shelves and a laundry bag in front. The
 * pointer picks a door by where it stands: it swings open into the corridor,
 * its neighbours open a crack, staggered from it. At rest one door stands
 * ajar, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle).
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rad, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, STEP = 36, X0 = 14, DW = 20, DH = 38, WY = 5, FAV = 1, OPEN = 85;
const ROOMS = ["201", "203", "205", "207"];
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[0, 0, -4], [160, 0, -4], [0, 50, -4], [160, 50, -4], [0, 0, 52], [160, 0, 52], [0, 50, 52]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1, par = g) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const rect = (y, x0, x1, z0, z1) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);

  box(0, 0, 160, 50, -4, 0, 6, 2);
  box(0, 0, 160, WY, 0, 52, 1.5, 0.7);
  box(0, 0, 5, 50, 0, 52, 1.5, 0.7);
  // skirting line, door openings with a glimpse of the room floor, lamps
  let d = seg(P(5, WY, 4), P(159, WY, 4));
  for (let k = 0; k < N; k++) { const x = X0 + k * STEP; d += rect(WY, x - 1.5, x + DW + 1.5, 0, DH + 1.5) + seg(P(x, WY, 6), P(x + DW, WY, 6)); }
  mk("path", { d, class: "nf lo" }, g);
  for (let k = 0; k <= N; k++) { const x = X0 - 8 + k * STEP; box(x - 2.5, WY, x + 2.5, WY + 3, 34, 41, 1.2, 0.5); }

  const doors = [];
  for (let k = 0; k < N; k++) {
    const leaf = mk("path", { class: "sil" }, g), inner = mk("path", { class: "nf lo" }, g);
    doors.push({ k, leaf, inner, a: tween(k === FAV ? 32 : 0), last: NaN });
  }
  function draw(dr, ang) {
    if (ang === dr.last) return;
    dr.last = ang;
    const hx = X0 + dr.k * STEP + DW, c = Math.cos(rad(ang)), s = Math.sin(rad(ang));
    const at = (t, dz, z) => P(hx - t * c + dz * s, WY + 0.2 + t * s + dz * c, z);
    const T = 1.6;
    dr.leaf.setAttribute("d", poly(hull([at(0, 0, 0), at(DW, 0, 0), at(DW, T, 0), at(0, T, 0), at(0, 0, DH), at(DW, 0, DH), at(DW, T, DH), at(0, T, DH)])));
    dr.inner.setAttribute("d", poly([at(3, T, 22), at(DW - 3, T, 22), at(DW - 3, T, DH - 4), at(3, T, DH - 4)]) + seg(at(DW - 3, T, 17), at(DW - 6, T, 17)));
  }

  // the trolley: two end frames, three shelves, a hanging laundry bag, four wheels
  const t = mk("g", {}, g);
  for (const [x, y] of [[104, 30], [104, 42], [132, 30], [132, 42]]) box(x - 1.5, y - 1.5, x + 1.5, y + 1.5, 0, 3, 1.4, 0.5, t);
  box(102, 28, 134, 44, 3, 6, 1.5, 0.7, t);
  box(102, 28, 105, 44, 6, 30, 1, 0.5, t);
  box(104, 29, 133, 43, 14, 16, 1.5, 0.7, t);
  for (const x of [108, 116, 124]) box(x, 32, x + 6, 40, 16, 20, 1.5, 0.6, t);
  box(104, 29, 133, 43, 26, 28, 1.5, 0.7, t);
  box(131, 28, 134, 44, 6, 30, 1, 0.5, t);
  const bag2 = []; for (const [r, z] of [[5, 0], [7, 6], [7.5, 14], [6.5, 22], [6, 25]]) bag2.push(...ringAt(P, disc(142, 36, r), 4 + z));
  mk("path", { d: poly(hull(bag2)) }, t);
  mk("path", { d: seg(P(134, 31, 30), P(142, 31, 30)) + seg(P(134, 41, 30), P(142, 41, 30)), class: "nf" }, t);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const dr of doors) { draw(dr, tval(dr.a, now)); if (!tdone(dr.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = doors.map((dr) => P(X0 + dr.k * STEP + DW / 2, WY, DH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 24 && Math.abs(mids[best][1] - sy) < 45 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    doors.forEach((dr, k) => {
      const dd = Math.abs(k - a), ang = a < 0 ? (k === FAV ? 32 : 0) : dd === 0 ? OPEN : dd === 1 ? 22 : 0;
      tset(dr.a, ang, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      dr.leaf.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "room " + ROOMS[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelcorridor",
  means: "A hotel corridor with four room doors and a housekeeping trolley: the door under the pointer swings open.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[200, 116], [251, 139], [300, 162], null],
  mount,
});
