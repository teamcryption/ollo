/**
 * Daycare room: a wall of cubbies with a box in each, two round tables with
 * their small stools, three nap mats with pillows and a round window in the
 * side wall. The pointer picks a cubby: its box slides out toward the room
 * and the rest slide less the farther they are, staggered from it. At rest a
 * few boxes stand part way out, one bright. The slider is the stagger.
 *
 * The pattern: picked by the nearest cubby centre on screen, in the rest
 * pose; a falloff by distance.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 58, H = 76, S = 1.8, COLS = 5, ROWS = 2, CW = 20, CH = 21, X0 = -46, Z0 = 4, DEEP = 17, FAV = 7, OUT = 28;
const REST = [0, 0, 5, 0, 0, 4, 0, 13, 0, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-W - 4, W, -5], [W, -W - 4, -5], [W, W, -5], [-W - 4, -W - 4, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const s = solid(to), m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, m * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const at = (r, x, y) => circ(r, 44).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (to, x, y, R, z0, z1) => {
    const s = solid(to);
    put(s, prism(P, front, at(R, x, y), R > 3 ? at(R - 1, x, y) : null, z0, z1));
    return s;
  };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 10).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 24).map((q) => [a + q.u, b + q.v]); };
  const pad = (to, pts, r, cls = "sil") => mk("path", { class: cls, d: poly(hull(pts.flatMap((p) => ball(p, r)))) }, to);

  // the slab and its two walls
  box(g, -W - 4, -W - 4, W, W, -5, 0, 2);
  box(g, -W - 4, -W - 4, -W, W, 0, H, 0.8);
  box(g, -W, -W - 4, W, -W, 0, H, 0.8);
  // the round window and its cross bars
  onX(g, -W, 0, 26, 40, 66, 20);
  onX(g, -W, 3, 29, 37, 63, 17, "nf lo");
  line(g, [[-W, 20, 29], [-W, 20, 63]]);
  line(g, [[-W, 3, 46], [-W, 37, 46]]);
  // a string of pennants along the back wall
  const sag = (x) => 72 - 5 * (1 - (x / 54) ** 2);
  line(g, Array.from({ length: 25 }, (_, i) => [-54 + i * 4.5, -W, sag(-54 + i * 4.5)]), "nf");
  for (let i = 0; i < 8; i++) { const x = -50 + i * 13.2; mk("path", { d: poly([[x, sag(x)], [x + 8.4, sag(x + 8.4)], [x + 4.2, sag(x + 4.2) - 9.5]].map(([u, z]) => P(u, -W, z))) }, g); }

  // the cubby wall: a case, its openings, and a box in each, lower row first
  const X1 = X0 + COLS * CW, Y = -W + DEEP;
  box(g, X0 - 2, -W, X1 + 2, Y, 0, Z0 + ROWS * CH + 2, 1.2);
  const items = [];
  for (let k = 0; k < COLS * ROWS; k++) {
    const c = k % COLS, r = (k / COLS) | 0, x0 = X0 + c * CW + 1.2, x1 = x0 + CW - 2.4, z0 = Z0 + r * CH, z1 = z0 + CH - 2.4;
    onY(g, Y, x0, z0, x1, z1, 0.8);
    items.push({ k, c, r, x0: x0 + 1, x1: x1 - 1, z0: z0 + 0.2, z1: z1 - 4, mid: P((x0 + x1) / 2, Y, (z0 + z1) / 2), t: tween(REST[k]), last: NaN });
  }
  for (const n of items) {
    n.s = solid(g);
    n.rim = mk("path", { class: "nf" }, n.s.g);
    n.grip = mk("path", { class: "nf" }, n.s.g);
  }
  // toys on top: stacking rings, a ball, a pair of blocks
  const T = Z0 + ROWS * CH + 2, ty = -W + 8;
  for (const [R, z] of [[6.4, 0], [5, 3], [3.8, 6]]) drum(g, -34, ty, R, T + z, T + z + 3);
  pad(g, [[-34, ty, T + 10.4]], 1.8);
  pad(g, [[2, ty, T + 5.6]], 5.6);
  box(g, 26, ty - 4, 35, ty + 5, T, T + 9, 1.2);
  box(g, 38, ty - 4, 47, ty + 5, T, T + 9, 1.2);

  // three nap mats in a row under the window, each with its pillow and folds
  for (let i = 0; i < 3; i++) {
    const y = -6 + i * 21;
    box(g, -54, y, -8, y + 16, 0, 3.4, 4);
    for (const x of [-30, -19]) line(g, [[x, y + 1, 3.4], [x, y + 15, 3.4]]);
    pad(g, [[-48, y + 4, 5], [-48, y + 12, 5], [-44, y + 4, 5], [-44, y + 12, 5]], 2.6);
  }
  // two low tables, each in its ring of stools: the far stools, the table, the near one
  const table = (x, y, R, set) => {
    const stool = (a) => drum(g, x + (R + 4) * Math.cos(a), y + (R + 4) * Math.sin(a), 4.6, 0, 8.6);
    for (const a of [-2.4, -0.75, 2.3]) stool(a);
    drum(g, x, y, 3, 0, 13);
    drum(g, x, y, R, 13, 15.4);
    set(15.4);
    stool(0.8);
  };
  table(28, 3, 12, (z) => { box(g, 21, -2, 27, 4, z, z + 5, 0.8); box(g, 28, 3, 34, 9, z, z + 5, 0.8); box(g, 24.4, 1, 30.4, 7, z + 5, z + 10, 0.8); });
  table(28, 41, 11, (z) => {
    mk("path", { class: "nf lo", d: poly(rrect(28, 38, 35, 47, 0.6, 3).map((q) => P(q.u, q.v, z))) }, g);
    drum(g, 23, 39, 3.2, z, z + 5);
    for (const d of [-1.4, 1.2]) line(g, [[23 + d, 39, z + 5], [23 + d * 2, 39 - d, z + 11]], "nf sil");
  });

  function draw(n, v) {
    if (v === n.last) return;
    n.last = v;
    const y1 = Y + 0.6 + v, y0 = Y - 0.4, zc = (n.z0 + n.z1) / 2, xc = (n.x0 + n.x1) / 2, m = (y1 - y0) / 2.4;
    const [a, b] = rings(n.x0, y0, n.x1, y1, Math.min(1.4, m), Math.min(1.5, m));
    put(n.s, prism(P, front, a, b, n.z0, n.z1));
    // an open box: its inner rim, and a hand hole in the front
    n.rim.setAttribute("d", v > 4 ? poly(b.map((q) => P(q.u, q.v, n.z1))) : "");
    n.grip.setAttribute("d", poly(rrect(xc - 3.4, zc - 0.4, xc + 3.4, zc + 3, 1.7, 5).map((q) => P(q.u, y1, q.v))));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const n of items) { draw(n, tval(n.t, now)); if (!tdone(n.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function pick(a) {
    if (a === act) return;
    const now = performance.now(), o = items[a < 0 ? Math.max(act, 0) : a];
    act = a;
    for (const n of items) {
      const d = Math.hypot(n.c - o.c, n.r - o.r);
      tset(n.t, a < 0 ? REST[n.k] : OUT * [1, 0.68, 0.44, 0.26, 0.12][Math.min(4, Math.round(d))], now, d * stag);
      n.s.sil.classList.toggle("hi", n.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : OUT + " cm";
    B.wake();
  }
  pick(-1);
  const dist = (n, p) => Math.hypot(n.mid[0] - p[0], n.mid[1] - p[1]);
  bag.add(pointer(stage, {
    move: (p) => pick(items.reduce((b, n) => (dist(n, p) < dist(items[b], p) ? n.k : b), 0)),
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "daycareroom",
  means: "A daycare room: the cubby box under the pointer slides out to the room, and the boxes around it follow, less with distance.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[160, 120], [215, 140], [265, 175], null],
  mount,
});
