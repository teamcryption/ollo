/**
 * Smart home: a two-storey house under a butterfly roof, its long side cut
 * open to six rooms: bedroom, bath and study over kitchen, living and dining
 * room. A blind hangs in front of every room. The pointer picks a room: its
 * blind runs all the way up, the rooms beside it open part of the way,
 * staggered from it, and the far ones close. At rest the blinds hang at
 * different heights, one bright. The slider is the stagger.
 *
 * The pattern: a grid on a face plane (depositboxes); the hit is on the front
 * wall, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RW = 29, RH = 21, T = 2, F = 26, COLS = 3, B0 = 2, IN = 9;
const L = COLS * (RW + T) + T, H = B0 + 2 * (RH + T) + 3, RISE = 11;
const REST = [0.04, 0.36, 0, 0.14, 0, 0.22], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-7, -5, 0], [L + 7, -5, 0], [L + 7, F + 12, 0], [-7, F + 12, 0], [-4, -3, H + RISE + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const box = (g, x0, y0, x1, y1, z0, z1, r = 0.6, b = 0.7) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b);
    put(solid(g), prism(P, front, o, i, z0, z1));
  };
  const rod = (g, x, y, r, z0, z1) => put(solid(g), prism(P, front, circ(r, 18).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), null, z0, z1));
  const quad = (x0, x1, z0, z1, y = F) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);
  const g = mk("g", {}, svg);
  box(g, -7, -5, L + 7, F + 12, -2.5, 0, 4, 1.6);
  box(g, 0, 0, L, F, 0, H, 0.8, 0.9);
  // the end wall: two windows and the upper wall under the high eave
  const end = (y0, y1, z0, z1) => poly([P(L, y0, z0), P(L, y1, z0), P(L, y1, z1), P(L, y0, z1)]);
  mk("path", { class: "nf lo", d: end(6, 18, 8, 18) + end(6, 18, 31, 41) }, g);

  // the furniture of each room, from its floor's left front corner
  const FURN = [
    (a, x, z) => { box(a, x + 3, F - 8, x + 5, F - 1, z, z + 8); box(a, x + 5, F - 8, x + 19.5, F - 1, z, z + 4); box(a, x + 5.6, F - 7, x + 9, F - 2, z + 4, z + 5.4); },
    (a, x, z) => { box(a, x + 3, F - 8, x + 18.5, F - 1.5, z, z + 6, 3, 1.2); rod(a, x + 21.5, F - 3.5, 0.9, z, z + 6); rod(a, x + 21.5, F - 3.5, 2.4, z + 6, z + 8); },
    (a, x, z) => { box(a, x + 5, F - 7, x + 7, F - 1, z, z + 7); box(a, x + 17, F - 7, x + 19, F - 1, z, z + 7); box(a, x + 4, F - 7, x + 20, F - 1, z + 7, z + 8.4); box(a, x + 9, F - 5, x + 16, F - 4, z + 9.5, z + 14.5); },
    (a, x, z) => { box(a, x + 2, F - 6, x + 9, F - 1, z, z + 13.5); box(a, x + 9, F - 6, x + 22, F - 1, z, z + 7); },
    (a, x, z) => { box(a, x + 3.5, F - 8, x + 18, F - 5.5, z, z + 9); box(a, x + 3.5, F - 5.5, x + 18, F - 1, z, z + 4.5); box(a, x + 1.5, F - 7, x + 4, F - 1, z, z + 6.5); box(a, x + 17.5, F - 7, x + 20, F - 1, z, z + 6.5); },
    (a, x, z) => { rod(a, x + 9, F - 7, 1, z, z + 6); rod(a, x + 9, F - 7, 5.6, z + 6, z + 7.2); rod(a, x + 9, F - 7, 2.4, z + 10, z + 11.8); },
  ];
  const rooms = [];
  for (let k = 0; k < 6; k++) {
    const c = k % COLS, up = k < COLS, x0 = T + c * (RW + T), z0 = B0 + (up ? RH + T : 0), x1 = x0 + RW, z1 = z0 + RH, a = mk("g", {}, g);
    // the opening; a point IN deep sits IN to the right and .816 IN up on the face
    const zi = z0 + IN * 0.8165, xi = x0 + IN;
    mk("path", { class: "fo", d: quad(x0, x1, z0, z1) }, a);
    mk("path", { class: "nf lo", d: seg(P(x0, F, z0), P(xi, F, zi)) + open([P(xi, F, z1), P(xi, F, zi), P(x1, F, zi)]) }, a);
    FURN[k](a, x0, z0);
    mk("path", { class: "nf", d: quad(x0, x1, z0, z1) }, a);
    rooms.push({ k, c, r: up ? 1 : 0, x0, x1, z0, z1, s: solid(a), w: tween(REST[k]), last: NaN });
  }
  function draw(q, f) {
    if (f === q.last) return;
    q.last = f;
    const zb = lerp(q.z0 + 0.6, q.z1 - 2.6, f), y = F + 0.8;
    let d = "";
    for (let z = q.z1 - 2.6; z > zb + 1.4; z -= 2.6) d += seg(P(q.x0 + 1, y, z), P(q.x1 - 1, y, z));
    q.s.sil.setAttribute("d", quad(q.x0 + 0.3, q.x1 - 0.3, zb, q.z1, y));
    q.s.cr.setAttribute("d", d);
  }

  // the butterfly roof: a gable of wall at each end, two slabs meeting in a valley
  const V = L * 0.58, slab = (xa, za, xb, zb) => {
    const s = solid(g), pts = [];
    for (const y of [-3, F + 2.5]) pts.push(P(xa, y, za), P(xb, y, zb), P(xb, y, zb + 2.4), P(xa, y, za + 2.4));
    const n = (zb - za) / (xb - xa), t = (x, y) => P(x, y, za + (x - xa) * n + 2.4);
    put(s, { sil: poly(hull(pts)), crease: open([t(xa + 1, F + 1.3), t(xb - 1, F + 1.3), t(xb - 1, -2)]) });
  };
  mk("path", { class: "", d: poly([P(0, F, H), P(V, F, H), P(0, F, H + RISE)]) }, g);
  slab(-4, H + RISE, V, H);
  mk("path", { class: "", d: poly([P(L, F, H), P(L, 0, H), P(L, 0, H + RISE - 3), P(L, F, H + RISE - 3)]) }, g);
  mk("path", { class: "", d: poly([P(V, F, H), P(L, F, H), P(L, F, H + RISE - 3)]) }, g);
  slab(V, H, L + 4, H + RISE - 3);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const q of rooms) { draw(q, tval(q.w, now)); if (!tdone(q.w, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the front wall's plane
  const O = P(0, F, 0), ex = P(1, F, 0), ez = P(0, F, 1);
  function hit([sx, sy]) {
    const x = (sx - O[0]) / (ex[0] - O[0]), z = (sy - O[1] - x * (ex[1] - O[1])) / (ez[1] - O[1]);
    if (x < -5 || x > L + 14 || z < -10 || z > H + 14) return -1;
    return clamp(Math.floor((x - T / 2) / (RW + T)), 0, COLS - 1) + (z > B0 + RH + T / 2 ? 0 : COLS);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = rooms[a >= 0 ? a : act];
    act = a;
    let n = 0;
    for (const q of rooms) {
      const dd = a < 0 ? 0 : Math.hypot(q.c - rooms[a].c, q.r - rooms[a].r), to = a < 0 ? REST[q.k] : dd < 0.5 ? 1 : dd < 1.2 ? 0.9 : dd < 1.6 ? 0.66 : 0.1;
      if (to > 0.3) n++;
      tset(q.w, to, now, from ? Math.hypot(q.c - from.c, q.r - from.r) * stag : 0);
      q.s.sil.classList.toggle("hi", q.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : n + " rooms";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "smarthouse",
  means: "A smart home cut open to six rooms: the blind of the room under the pointer runs up, and the rooms beside it open most of the way.",
  rules: [1, 2, 3, 5],
  range: [0, 60, 120],
  tour: [[117, 128], [185, 212], [248, 243], null],
  mount,
});
