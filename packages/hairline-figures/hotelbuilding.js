/**
 * Hotel building: a long slab of six guest floors on a podium, with balconies
 * up its end wall, an entrance canopy on two columns, and a pool deck with
 * loungers in front. Every room has a slatted blind hinged over its
 * window. The pointer picks a floor: its blinds swing out, spreading from the
 * room under the pointer, and the floors around it open less. At rest the
 * blinds hang unevenly and one floor stands half open, bright. The slider is the stagger.
 *
 * The pattern: a grid on a face; the hit is on the slab's front wall, which
 * never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween, rad,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NF = 6, NB = 6, FH = 11, BW = 16.6, X = NB * BW + 4, Y = 24, ZB = 2, Z0 = 15, H = Z0 + NF * FH + 2, FAV = 3;
const OPEN = [98, 68, 46, 30, 20, 14], REST = (f, b) => (f === FAV ? 38 : [0, 7, 0, 14, 0, 4, 9][(f * 3 + b * 2) % 7]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-7, -7, 0], [X + 12, -7, 0], [X + 12, 74, 0], [-7, 74, 0], [16, 10, H + 9]], 200, 165);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), kz = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.9) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const flat = (pts, r = 0.6) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  const onY = (x0, x1, z0, z1, y = Y) => flat([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
  const deck = (x0, y0, x1, y1, r) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, ZB)));

  box(g, -7, -7, X + 12, 74, 0, ZB, 6, 1.6);
  // the podium with its glazed front, then the slab of rooms
  const YP = 31;
  box(g, -3, -3, X + 4, YP, ZB, Z0 - 2, 1.4, 1.2);
  let glass = "";
  for (let x = 40; x < X - 6; x += 16) glass += onY(x, x + 12, ZB + 2, Z0 - 5, YP);
  mk("path", { class: "nf lo", d: glass }, g);
  mk("path", { class: "nf", d: onY(12, 30, ZB, Z0 - 4.5, YP) + seg(P(21, YP, ZB), P(21, YP, Z0 - 4.5)) }, g);
  box(g, 0, 0, X, Y, Z0 - 2, H, 1.4, 1.8);
  box(g, 10, 6, 34, 17, H, H + 7, 1.2, 1.1);
  box(g, 74, 7, 90, 16, H, H + 4.5, 1.2, 1.1);
  for (let f = 0; f < NF; f++) {
    const z = Z0 + f * FH;
    mk("path", { class: "nf lo", d: flat([[X, 6, z + 1], [X, 18, z + 1], [X, 18, z + 9], [X, 6, z + 9]]) }, g);
  }
  for (let f = 0; f < NF; f++) box(g, X, 4, X + 7, 20, Z0 + f * FH, Z0 + f * FH + 4.2, 0.8, 0.9);

  // the rooms: a window, its mullion, and the blind hinged above both
  const rooms = [];
  for (let f = 0; f < NF; f++) for (let b = 0; b < NB; b++) {
    const x0 = 3.4 + b * BW, x1 = x0 + BW - 3, z0 = Z0 + f * FH + 1, z1 = z0 + 8.8, xm = (x0 + x1) / 2;
    mk("path", { class: "nf lo", d: onY(x0, x1, z0, z1) + seg(P(xm, Y, z0), P(xm, Y, z1)) }, g);
    const el = mk("path", {}, g), bl = mk("path", { class: "nf lo" }, g);
    rooms.push({ f, b, x0, x1, z0, z1, el, bl, s: tween(REST(f, b)), last: NaN });
  }
  function draw(r, s) {
    const L = r.z1 - r.z0, c = Math.cos(rad(s)), n = Math.sin(rad(s)), at = (x, k) => [x, Y + 0.4 + k * L * n, r.z1 - k * L * c];
    r.el.setAttribute("d", flat([at(r.x0, 0), at(r.x1, 0), at(r.x1, 1), at(r.x0, 1)]));
    let d = "";
    for (const k of [0.25, 0.5, 0.75]) d += seg(P(...at(r.x0 + 1, k)), P(...at(r.x1 - 1, k)));
    r.bl.setAttribute("d", d);
  }

  // in front: the canopy on its columns, the pool, the loungers
  for (const x of [9, 33]) box(g, x - 1.2, 47, x + 1.2, 49.4, ZB, 13, 0.6, 0.5);
  box(g, 5, YP, 37, 52, 13, 15.6, 1.6, 1.4);
  mk("path", { d: deck(50, 42, X + 4, 66, 8) }, g);
  mk("path", { class: "nf lo", d: deck(52.4, 44.4, X + 1.6, 63.6, 6) + [[60, 49, 74], [72, 54, 92], [62, 59, 76]].map(([x, y, e]) => seg(P(x, y, ZB), P(e, y, ZB))).join("") }, g);
  for (const x of [12, 23, 34]) {
    box(g, x, 58, x + 6, 70, ZB, ZB + 2, 0.8, 0.7);
    mk("path", { d: flat([[x, 61.5, ZB + 2], [x + 6, 61.5, ZB + 2], [x + 6, 57.6, ZB + 6], [x, 57.6, ZB + 6]], 0.8) }, g);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const r of rooms) {
      const s = tval(r.s, now);
      if (s !== r.last) { draw(r, s); r.last = s; }
      if (!tdone(r.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const [cx, cy] = P(X, Y, 0), u = P(1, 0, 0)[0] - P(0, 0, 0)[0];
  function hit([sx, sy]) {
    const dx = sx - cx, z = (cy - Math.abs(dx) / 2 - sy) / kz;
    if (dx > 32 || dx < -X * u - 8 || z < Z0 - 3 || z > H + 8) return null;
    return [clamp(Math.floor((z - Z0) / FH), 0, NF - 1), clamp(Math.floor((X + dx / u) / BW), 0, NB - 1)];
  }
  let act = -2, bay = 0;
  function setActive(p) {
    const a = p ? p[0] : -1;
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    if (p) bay = p[1];
    act = a;
    for (const r of rooms) {
      const d = Math.abs(r.f - a), far = Math.abs(r.f - from) + Math.abs(r.b - bay);
      tset(r.s, a < 0 ? REST(r.f, r.b) : OPEN[d], now, from < 0 ? 0 : far * stag);
      r.el.classList.toggle("hi", r.f === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : "floor " + (a + 1);
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelbuilding",
  means: "A hotel with a canopy and a pool deck: the blinds swing out on the floor under the pointer, and less on the floors around it.",
  rules: [1, 2, 3, 5],
  range: [0, 40, 80],
  tour: [[152, 80], [206, 138], [180, 165], null],
  mount,
});
