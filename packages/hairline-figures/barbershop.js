/**
 * Barbershop: a shop corner with a heavy barber chair on its pump base before
 * a wide mirror and counter, a striped pole on the wall, a waiting bench and a
 * tiled floor. The pointer works the pump and the swivel: the chair turns to
 * face it and rises as it goes up the drawing, and the pole's stripes climb
 * with the chair. At rest the chair waits a little raised and half turned,
 * bright. The slider is how high the pump lifts.
 *
 * The pattern: continuous aims (a spring on the angle, one on the height); the
 * hit is on the floor's plane and the drawing's own frame, which never move.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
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

const S = 1.8, CX = 8, CY = 12, SEAT = 17, LIFT = 24, REST = [0.5, 0.06], POLE = [44, -49, 9, 30, 64];
// the chair's parts in its own footprint, facing +u: [u0, v0, u1, v1, z0, z1, radius], z above the pump
const PARTS = [
  [-14, -15, 15, 15, 0, 7, 5], [-13, -20, 11, -15, 1, 15, 2], [-13, 15, 11, 20, 1, 15, 2],
  [-20, -14, -14, 14, 3, 33, 2.6], [-19, -7, -15, 7, 35, 44, 2], [14, -3, 18, 3, -9, 3, 1.4], [17, -11, 25, 11, -11, -8, 2.4],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, ROOM, 200, 164);
  const { P, front, box, drum, onX, onY, line, bar, shell, at } = kit(C, S);
  const g = mk("g", {}, svg);
  let high = value;
  shell(g);
  for (let k = -29; k < W; k += 29) { line(g, [[-W + 1, k, 0], [W - 3, k, 0]]); line(g, [[k, -W + 1, 0], [k, W - 3, 0]]); }
  // the mirror with its row of lamps, and the counter with basin and bottles
  onY(g, -W, -46, 34, 26, 68, 3, "sil"); onY(g, -W, -43, 37, 23, 65, 2);
  line(g, [[-30, -W, 43], [-16, -W, 61]]); line(g, [[-22, -W, 42], [-9, -W, 59]]);
  for (let x = -38; x < 24; x += 14) mk("path", { class: "sil", d: bar([[x, -W + 3, 72]], 2) }, g);
  box(g, -50, -W, 28, -42, 0, 24, 2);
  box(g, -51, -W, 29, -41, 24, 27, 1.5);
  for (const x of [-31, -11, 9]) line(g, [[x, -42, 2], [x, -42, 22]]);
  for (const [x, r, z] of [[-40, 2.4, 38], [-33, 2, 35], [14, 2.6, 37], [21, 2, 41]]) { drum(g, x, -50, r, 27, z); drum(g, x, -50, r * 0.45, z, z + 3); }
  // the striped pole on its wall bracket
  const [px, py, pr, pz0, pz1] = POLE;
  box(g, px - 3, -W, px + 3, py, 32, 36, 1); box(g, px - 3, -W, px + 3, py, 58, 62, 1);
  drum(g, px, py, pr - 1.5, pz0, pz1);
  const stripes = mk("path", { class: "nf" }, g);
  for (const z of [pz0 - 4, pz1]) drum(g, px, py, pr, z, z + 4);
  mk("path", { class: "sil", d: bar([[px, py, pz1 + 7]], 4.5) }, g);
  // two coat hooks and the waiting bench on the left wall
  box(g, -W, -4, -W + 2, 44, 58, 63, 0.8);
  for (const y of [4, 20, 36]) mk("path", { class: "sil", d: bar([[-W + 2, y, 60], [-W + 5, y, 60]], 1.2) }, g);
  for (const y of [-2, 42]) for (const x of [-52, -40]) drum(g, x, y, 1.2, 0, 14);
  box(g, -W + 1, -6, -W + 5, 46, 22, 40, 1.6);
  for (const y of [11, 29]) line(g, [[-W + 5, y, 24], [-W + 5, y, 37]]);
  box(g, -W + 2, -6, -36, 46, 13, 18, 3);
  // the chair: its foot stays, the pump and all above it move
  const big = (r, b) => [at(circ(r, 64), CX, CY), at(circ(r - b, 64), CX, CY)];
  put(solid(g), prism(P, front, ...big(17, 1.6), 0, 3));
  put(solid(g), prism(P, front, ...big(7, 1), 3, 6));
  const pump = solid(g), slots = PARTS.map(() => solid(g));
  for (const s of slots) s.sil.classList.add("hi");

  const opt = { k: 100, c: 18 }, turn = spring(REST[0], opt), rise = spring(REST[1] * LIFT * value, { ...opt });
  let last = "", over = null;
  function draw() {
    const key = turn.x.toFixed(4) + "," + rise.x.toFixed(3);
    if (key === last) return;
    last = key;
    const a = turn.x, c = Math.cos(a), s = Math.sin(a), z = SEAT + rise.x;
    put(pump, prism(P, front, at(circ(4.4, 32), CX, CY), null, 6, z));
    const T = (ring) => ring.map((q) => ({ u: CX + q.u * c - q.v * s, v: CY + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    const depth = (p) => (p === PARTS[0] ? 0 : (p[0] + p[2]) / 2 * (c + s) + (p[1] + p[3]) / 2 * (c - s));
    // the parts go into the paint slots far to near
    PARTS.slice().sort((p, q) => depth(p) - depth(q)).forEach((p, i) => {
      const [r, n] = rings(p[0], p[1], p[2], p[3], p[6], 1);
      put(slots[i], prism(P, front, T(r), T(n), z + p[4], z + p[5]));
    });
    // the pole's stripes climb as the chair does, kept to the side that faces us
    const R = pr - 1.5, d = [];
    for (let k = -3; k < 8; k++) {
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const b = (135 - i * 180 / 16) * Math.PI / 180, h = pz0 + k * 9 + i * 0.8 + rise.x * 1.4;
        if (h > pz0 && h < pz1) pts.push(P(px + R * Math.cos(b), py + R * Math.sin(b), h));
      }
      if (pts.length > 1) d.push(open(pts));
    }
    stripes.setAttribute("d", d.join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(turn, dt), n = stepS(rise, dt); draw(); return m || n; });
  bag.add(B.unregister);

  function retarget() {
    const [a, h] = over ?? REST, d = a - turn.t;
    turn.t += d - Math.PI * 2 * Math.round(d / (Math.PI * 2));
    rise.t = h * LIFT * high;
    read.textContent = over ? Math.round(45 + rise.t * 1.2) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), near = Math.hypot(x - CX, y - CY) < 5;
      over = [near ? turn.t : Math.atan2(y - CY, x - CX), clamp((270 - p[1]) / 170, 0, 1)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { high = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "barbershop",
  means: "A barbershop corner: the big chair turns to face the pointer and pumps up as the pointer climbs, the pole's stripes with it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.3],
  tour: [[110, 130], [290, 140], [200, 270], null],
  mount,
});
