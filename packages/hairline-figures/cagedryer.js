/**
 * Cage dryer: a wire grooming cage, its door on the near end, and a blower
 * clipped to the top of the door, a round motor body narrowing to a nozzle.
 * The pointer is where the air should go: the blower turns on its clip to aim
 * at it and three airflow lines stream out to reach it. At rest the blower
 * points down and aside with a short breath of air, its nozzle bright.
 * The slider is how quickly the blower follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (spotlights' spring on a target point); the
 * hit is on the table's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 46, Y1 = 34, H = 58, M = [58, 0, 50], REST = [108, -38], L0 = 16;
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const frame = (d) => { const u = nrm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])); return [u, cross(u, d)]; };
const disc = (P, c, d, r, n = 24) => {
  const [u, v] = frame(d);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...add(add(c, u, r * Math.cos(t)), v, r * Math.sin(t))); });
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-X1, -Y1, 0], [X1, Y1, 0], [X1, -Y1, 0], [-X1, Y1, 0], [-X1, -Y1, H], [X1, -Y1, H], [-X1, Y1, H], [112, -44, 0], [112, 44, 0], [70, 44, 0], [70, 54, 62]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [ring, inner] = rings(-X1, -Y1, X1, Y1, 6, 1.6);
  put(solid(g), prism(P, front, ring, inner, 0, H));
  // the wires on the two faces that face the viewer, and the door on the near end
  const bars = [];
  for (let k = 0; k < 7; k++) { const y = -26 + k * (52 / 6); if (Math.abs(y) > 20) bars.push(seg(P(X1, y, 4), P(X1, y, H - 4))); }
  for (let k = 0; k < 9; k++) { const x = -38 + k * (76 / 8); bars.push(seg(P(x, Y1, 4), P(x, Y1, H - 4))); }
  mk("path", { class: "nf lo", d: bars.join("") }, g);
  const door = [[X1, -18, 6], [X1, 18, 6], [X1, 18, H - 6], [X1, -18, H - 6]];
  mk("path", { class: "nf", d: poly(door.map((q) => P(...q))) }, g);
  const dbars = [];
  for (let k = 1; k < 5; k++) { const y = -18 + k * 7.2; dbars.push(seg(P(X1, y, 6), P(X1, y, H - 6))); }
  mk("path", { class: "nf lo", d: dbars.join("") }, g);
  mk("path", { class: "nf sil", d: seg(P(X1, 0, H - 6), P(...add(M, [0, 0, 2]))) }, g);
  const body = mk("path", { class: "sil" }, g), noz = mk("path", { class: "nf hi" }, g), air = mk("path", { class: "nf dash" }, g);
  const tx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), ty = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  const len = spring(L0);
  let over = null, last = "";

  function draw() {
    const key = tx.x.toFixed(2) + ty.x.toFixed(2) + len.x.toFixed(2);
    if (key === last) return;
    last = key;
    const d = nrm([tx.x - M[0], ty.x - M[1], -M[2]]);
    const back = add(M, d, -8), mid = add(M, d, 3), tip = add(M, d, 13);
    body.setAttribute("d", poly(hull(disc(P, back, d, 8).concat(disc(P, mid, d, 7.5), disc(P, tip, d, 3.6)))));
    noz.setAttribute("d", poly(disc(P, tip, d, 3.6)));
    const [u, v] = frame(d), lines = [];
    for (const [o, s] of [[[0, 0, 0], 0], [u, 1], [u, -1], [v, 1], [v, -1]]) {
      const a = add(tip, o, 2.2 * s), b = add(add(tip, d, len.x), o, (2.2 + len.x * 0.12) * s);
      lines.push(seg(P(...a), P(...b)));
    }
    air.setAttribute("d", lines.join(""));
  }

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt), c = stepS(len, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    tx.t = x; ty.t = y;
    const dist = Math.hypot(x - M[0], y - M[1], M[2]);
    len.t = over ? dist - 16 : L0;
    read.textContent = over ? Math.round(34 - dist * 0.2) + " m/s" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < -20 || x > 150 || Math.abs(y) > 80 ? null : [clamp(x, 70, 112), clamp(y, -44, 44)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return {
    set: (v) => { tx.k = ty.k = 100 * v; tx.c = ty.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "cagedryer",
  means: "A grooming cage with a blower clipped to its door: the blower aims at the pointer and its airflow streams out to reach it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[217, 265], [330, 240], [190, 262], null],
  mount,
});
