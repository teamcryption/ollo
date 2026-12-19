/**
 * Housing estate: seven gabled houses round a cul-de-sac, the road coming in
 * between two gate posts to a turning circle with a tree on its island. The
 * houses are counted round the circle from the gate: the pointer picks one,
 * it pops up from its plot on a plinth, and every home before it on the road
 * stands up too, staggered from it. At rest one house stands proud, bright.
 * The slider is the stagger.
 *
 * The pattern: one of many round a ring; the hit is on the ground plane,
 * which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 138, G = 4, M = L / 2, CELL = 45, R = 21, RI = 8, RW = 8, WALL = 11, ROOF = 11, FAV = 3;
// the homes in road order: column, row, and whether the gable faces down-left (y) or down-right (x)
const HOMES = [[-1, 1, "x"], [-1, 0, "x"], [-1, -1, "y"], [0, -1, "y"], [1, -1, "y"], [1, 0, "y"], [1, 1, "x"]];
const REST = [0, 4, 0, 13, 2, 0, 5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.58);
  fit(C, [[0, 0, 0], [L, 0, 0], [L, L, 0], [0, L, 0], [24, 24, G + 44]], 200, 168);
  const P = proj(C), front = facing(C);
  const round = (pts, r) => { const h = hull(pts); return poly(fillet(h, h.map(() => r), 3)); };
  const g = mk("g", {}, svg);

  const [gr, gi] = rings(0, 0, L, L, 8, 1.8);
  put(solid(g), prism(P, front, gr, gi, 0, G));
  // the road: two kerbs running in from the edge and round the turning circle, with a dashed middle
  const a0 = Math.asin(RW / R), kerb = [P(M + RW, L - 1.8, G)];
  for (let i = 0; i <= 48; i++) { const a = a0 + (i / 48) * (Math.PI * 2 - 2 * a0); kerb.push(P(M + R * Math.sin(a), M + R * Math.cos(a), G)); }
  kerb.push(P(M - RW, L - 1.8, G));
  mk("path", { class: "nf", d: open(kerb) }, g);
  let mid = "";
  for (let y = M + R + 2; y < L - 6; y += 9) mid += seg(P(M, y, G), P(M, y + 4.5, G));
  mk("path", { class: "nf lo", d: mid }, g);

  function house(i) {
    const [c, r, dir] = HOMES[i], cx = M + c * CELL, cy = M + r * CELL, a = 13, b = 11;
    const [hx, hy] = dir === "y" ? [b, a] : [a, b];
    // the plot's outline stays on the ground, with a path to the kerb
    const [p0] = rings(cx - 18, cy - 18, cx + 18, cy + 18, 4, 1);
    mk("path", { class: "nf lo", d: poly(ringAt(P, p0, G)) }, g);
    const el = mk("g", {}, g), path = (cls) => mk("path", { class: cls }, el);
    return { i, c, r, dir, cx, cy, hx, hy, plinth: solid(el), wall: path("sil"), slope: path("sil"), tile: path("nf lo"), stack: path(""), open: path("nf"), barge: path("sil"), s: tween(REST[i]), last: NaN };
  }
  function draw(h, s) {
    const { cx, cy, hx, hy, dir } = h, z = G + 2 + s, ze = z + WALL, zr = ze + ROOF, o = 2, d = (o * ROOF) / 11;
    const [r, i] = rings(cx - hx - 2, cy - hy - 2, cx + hx + 2, cy + hy + 2, 2, 1);
    put(h.plinth, prism(P, front, r, i, G, z));
    // u runs across the gable, v along the ridge, towards the viewer
    const U = dir === "y" ? hx : hy, V = dir === "y" ? hy : hx;
    const at = (u, v, q) => (dir === "y" ? P(cx + u, cy + v, q) : P(cx + v, cy + u, q));
    const pts = [];
    for (const v of [-V, V]) pts.push(at(-U, v, z), at(U, v, z), at(-U, v, ze), at(U, v, ze), at(0, v, zr));
    h.wall.setAttribute("d", round(pts, 1.4));
    // the near slope, and the barge line of the gable
    const q = [at(0, -V - o, zr + 1), at(0, V + o, zr + 1), at(U + o, V + o, ze - d + 1), at(U + o, -V - o, ze - d + 1)];
    h.slope.setAttribute("d", poly(fillet(q, q.map(() => 1.4), 3)));
    const bg = [at(-U - o, V + o, ze - d + 1), at(0, V + o, zr + 1), at(U + o, V + o, ze - d + 1), at(U + o, V + o, ze - d - 1), at(0, V + o, zr - 1), at(-U - o, V + o, ze - d - 1)];
    h.barge.setAttribute("d", poly(fillet(bg, bg.map(() => 0.6), 2)));
    h.tile.setAttribute("d", seg(at((U + o) * 0.5, -V, zr + 1 - (ROOF + d) * 0.5), at((U + o) * 0.5, V, zr + 1 - (ROOF + d) * 0.5)));
    const e = (u, v, q2) => at(U * 0.42 + u, -V * 0.45 + v, q2), st = [];
    for (const u of [-1.6, 1.6]) for (const v of [-1.6, 1.6]) st.push(e(u, v, zr + 5), e(u, v, zr - 3.5));
    h.stack.setAttribute("d", round(st, 0.8));
    // the gable's door and window, and a pair of windows under the eave
    const gb = (u0, u1, q0, q1) => poly([at(u0, V, q0), at(u1, V, q0), at(u1, V, q1), at(u0, V, q1)]);
    const sd = (v0, v1, q0, q1) => poly([at(U, v0, q0), at(U, v1, q0), at(U, v1, q1), at(U, v0, q1)]);
    h.open.setAttribute("d", gb(-7, -2.4, z, z + 8) + gb(1.6, 7.4, z + 3.4, z + 8) + gb(-2, 2, ze + 1.5, ze + 5) + sd(-V + 3, -2, z + 3.4, z + 7.6) + sd(2, V - 3, z + 3.4, z + 7.6));
  }

  function tree(x, y, h, w) {
    const [cx, b] = P(x, y, G), k = C.S, p = [];
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; p.push([cx + Math.cos(a) * w * k, b - (h + Math.sin(a) * w * 1.12) * k]); }
    mk("path", { d: round([[cx - 1.2, b], [cx + 1.2, b], [cx - 1, b - h * k], [cx + 1, b - h * k]], 0.6) }, g);
    mk("path", { class: "sil", d: poly(p) }, g);
    mk("path", { class: "nf lo", d: open(p.slice(1, 7).map(([u, v]) => [cx + (u - cx) * 0.68, b - h * k + (v - b + h * k) * 0.68])) }, g);
  }
  // far to near: the homes by x + y, the island's tree between the far ones and the near ones
  const homes = [];
  const order = [2, 3, 1, 4, "island", 0, 5, "gate", 6];
  for (const o of order) {
    if (o === "island") {
      mk("path", { class: "nf", d: poly(ringAt(P, circ(RI, 24).map((q) => ({ ...q, u: q.u + M, v: q.v + M })), G)) }, g);
      tree(M, M, 15, 8);
    } else if (o === "gate") {
      for (const x of [M - RW - 4, M + RW + 4]) {
        const [r, i] = rings(x - 2.4, L - 12, x + 2.4, L - 7.2, 1, 0.8);
        put(solid(g), prism(P, front, r, i, G, G + 12));
      }
    } else homes[o] = house(o);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const h of homes) {
      const s = tval(h.s, now);
      if (s !== h.last) { draw(h, s); h.last = s; }
      if (!tdone(h.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, G + 10);
    if (x < -8 || y < -8 || x > L + 8 || y > L + 8) return -1;
    const d = HOMES.map(([c, r]) => Math.hypot(x - M - c * CELL, y - M - r * CELL)), i = d.indexOf(Math.min(...d));
    return d[i] < 40 ? i : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    homes.forEach((h, k) => {
      tset(h.s, a < 0 ? REST[k] : k === a ? 22 : k < a ? 11 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      for (const p of [h.wall, h.slope, h.barge]) p.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + (a ? " homes" : " home");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "gatedcommunity",
  means: "Seven houses round a cul-de-sac: the house under the pointer pops up from its plot, and the homes before it on the road stand up too.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[99, 168], [200, 118], [301, 168], null],
  mount,
});
