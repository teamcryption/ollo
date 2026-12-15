/**
 * Operating room: a two-wall theatre with a table under a pair of surgical
 * lamps on jointed arms, two monitors, swing doors and an instrument trolley.
 * The pointer is where the light is wanted: the large lamp swings over to it,
 * its elbow folding, and the small one swings the other way. At rest the large
 * lamp hangs over the table, bright. The slider is how quickly the arms follow.
 *
 * The pattern: a continuous aim (a spring on each coordinate); the hit is on
 * the lamp's own fixed plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 58, H = 78;

/** The room's kit: boxes, drums, wall panels and padded bars, all rounded, all opaque. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const s = solid(to), m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, m * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (to, x, y, R, z0, z1) => {
    const s = solid(to);
    put(s, prism(P, front, at(circ(R, 40), x, y), R > 3 ? at(circ(R - 1, 40), x, y) : null, z0, z1));
    return s;
  };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 8), b + r * S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const shell = (to) => {
    box(to, -W - 4, -W - 4, W, W, -5, 0, 2);
    box(to, -W - 4, -W - 4, -W, W, 0, H, 0.8);
    box(to, -W, -W - 4, W, -W, 0, H, 0.8);
  };
  return { P, front, box, drum, onX, onY, line, bar, shell, at };
}
const ROOM = [[-W - 4, W, -5], [W, -W - 4, -5], [W, W, -5], [-W - 4, -W - 4, H]];

const S = 1.8, A0 = [-6, -50, 72], LZ = 60, L1 = 36, L2 = 36, REST = [8, 8];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, ROOM, 200, 164);
  const { P, front, box, drum, onX, onY, line, bar, shell, at } = kit(C, S);
  const g = mk("g", {}, svg);
  shell(g);
  // swing doors with portholes and kick plates
  for (const x of [14, 33]) {
    onY(g, -W, x, 0, x + 18, 56, 0.8);
    onY(g, -W, x + 4, 32, x + 14, 46, 5);
    onY(g, -W, x + 2.5, 3, x + 15.5, 12, 0.8, "nf lo");
  }
  const pool = mk("path", { class: "nf dash" }, g), beam = mk("path", { class: "nf dash" }, g);
  // two monitors on the left wall, each with its trace
  for (const [y, k] of [[-34, 0], [2, 1]]) {
    box(g, -W, y + 12, -W + 3, y + 18, 46, 52, 0.6);
    box(g, -W + 3, y, -W + 6, y + 30, 38, 62, 0.8);
    onX(g, -W + 6, y + 2, 40, y + 28, 60, 1, "nf lo");
    const tr = k ? [[4, 50], [9, 50], [12, 57], [15, 43], [18, 50], [26, 50]] : [[4, 46], [9, 54], [13, 46], [18, 54], [22, 46], [26, 52]];
    line(g, tr.map(([u, z]) => [-W + 6, y + u, z]), "nf");
  }
  // the anaesthetic machine under them, at the table's head
  box(g, -54, -20, -38, 2, 2, 26);
  for (const z of [10, 18]) line(g, [[-38, -18, z], [-38, 0, z]]);
  drum(g, -46, -14, 3, 26, 36); drum(g, -46, -5, 3, 26, 36);
  // the table: foot, column, and three pads
  box(g, -12, -2, 20, 16, 0, 4, 4);
  box(g, -4, 1, 10, 13, 4, 18, 3);
  box(g, -34, -3, -20, 17, 20, 25, 3);
  box(g, -31, 1, -23, 13, 25, 28, 3);
  box(g, 16, -5, 42, 19, 18, 25, 3);
  box(g, -19, -5, 24, 19, 20, 25, 3);
  // the patient under a sheet, head on the pillow
  mk("path", { class: "sil", d: bar([[-26, 7, 31]], 4.5) }, g);
  mk("path", { class: "sil", d: bar([[-16, 2, 28], [-16, 12, 28], [10, 4, 28], [10, 10, 28], [34, 3, 26], [34, 11, 26]], 4) }, g);
  line(g, [[-14, 12, 31], [8, 10, 31], [33, 11, 29]]);
  // the instrument trolley
  for (const [x, y] of [[-40, 34], [-14, 34], [-40, 50], [-14, 50]]) drum(g, x, y, 1, 2, 24);
  box(g, -42, 32, -12, 52, 7, 9, 2);
  box(g, -42, 32, -12, 52, 24, 27, 2);
  for (const x of [-36, -30, -24]) line(g, [[x, 36, 27], [x, 47, 27]], "nf");
  drum(g, -18, 42, 3, 27, 30);
  // the lamps, over everything
  box(g, A0[0] - 5, -W, A0[0] + 5, -W + 10, 66, 78, 2);
  const lampAt = (R) => {
    const a1 = mk("path", { class: "sil" }, g), a2 = mk("path", { class: "sil" }, g), stem = mk("path", { class: "sil" }, g), body = solid(g);
    const bulbs = Array.from({ length: 7 }, () => flatDot(g, C, R * 0.13, "dot off"));
    return { R, a1, a2, stem, body, bulbs };
  };
  const small = lampAt(11), big = lampAt(20);
  big.body.sil.classList.add("hi");
  const opt = { k: 100 * value, c: 18 * Math.sqrt(value) }, tx = spring(REST[0], opt), ty = spring(REST[1], { ...opt });
  let last = "", over = null;

  function hang(l, x, y, z, ex, ey) {
    l.a1.setAttribute("d", bar([A0, [ex, ey, A0[2]]], 1.9));
    l.a2.setAttribute("d", bar([[ex, ey, A0[2]], [x, y, A0[2]]], 1.6));
    l.stem.setAttribute("d", bar([[x, y, A0[2]], [x, y, z + 4]], 1.3));
    put(l.body, prism(P, front, at(circ(l.R, 48), x, y), at(circ(l.R - 2, 48), x, y), z, z + 5));
    l.bulbs.forEach((d, i) => { const a = i * Math.PI / 3, r = i ? l.R * 0.62 : 0; place(d, P(x + r * Math.cos(a), y + r * Math.sin(a), z + 5)); });
  }
  function draw() {
    const key = tx.x.toFixed(2) + "," + ty.x.toFixed(2);
    if (key === last) return;
    last = key;
    const x = tx.x, y = ty.x, dx = x - A0[0], dy = y - A0[1], d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const b = Math.acos(clamp(d / (2 * L1), -1, 1)), s = a + b;
    hang(big, x, y, LZ, A0[0] + L1 * Math.cos(s), A0[1] + L1 * Math.sin(s));
    const t = Math.PI / 2 + (Math.PI / 2 - a) * 1.15 - 0.95, e = t - 0.5;
    hang(small, A0[0] + 32 * Math.cos(t), A0[1] + 32 * Math.sin(t), 56, A0[0] + 18 * Math.cos(e), A0[1] + 18 * Math.sin(e));
    pool.setAttribute("d", poly(at(circ(24, 48), x, y).map((q) => P(q.u, q.v, 0))));
    const [l1, l2] = [-1, 1].map((k) => [P(x + k * 14, y - k * 14, LZ), P(x + k * 17, y - k * 17, 0)]);
    beam.setAttribute("d", open(l1) + open(l2));
  }
  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    tx.t = x; ty.t = y;
    read.textContent = over ? Math.round(Math.atan2(y - A0[1], x - A0[0]) * 180 / Math.PI) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], LZ), dx = x - A0[0], dy = Math.max(y - A0[1], 14), d = Math.hypot(dx, dy), k = clamp(d, 40, L1 + L2 - 3) / d;
      over = [clamp(A0[0] + dx * k, -38, 46), A0[1] + dy * k];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { tx.k = ty.k = 100 * v; tx.c = ty.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "operatingroom",
  means: "An operating room: the surgical lamp swings on its jointed arm to light the place the pointer asks for.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 130], [280, 130], [200, 190], null],
  mount,
});
