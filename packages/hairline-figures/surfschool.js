/**
 * Surf school: a beach hut on stilts with a serving hatch, a thatched gable
 * and steps, a rack of five boards beside it, a flag on its pole, and a wax
 * bench with a board across the trestles, all on a curl of sand by the water.
 * The board under the pointer lifts out of the rack, its neighbours a little.
 * At rest one board stands proud, bright. The slider is how far they rise.
 *
 * The pattern: one of many in a single row (bookshelf); the pick is the board
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** Builders for boxes, drums, rods and marks on a plane, all from world points. */
function kit(svg, S, ext, cy = 164) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (p, cls, d = "") => mk("path", { class: cls, d }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const drum = (p, x, y, r, z0, z1) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), r > 2 ? disc(x, y, r - 0.7) : null, z0, z1));
    return s;
  };
  const rodD = (pts, r) => poly(hull(pts.flatMap((a) => { const c = P(...a); return circ(r * S, 14).map((q) => [c[0] + q.u, c[1] + q.v]); })));
  const faceD = (pts, r = 1.2) => poly(fillet(pts.map((a) => P(...a)), pts.map(() => r * S), 4));
  const lineD = (...pts) => open(pts.map((a) => P(...a)));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => faceD([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], r);
  const fx = (x, y0, z0, y1, z1, r = 0.8) => faceD([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], r);
  const top = (z, x0, y0, x1, y1, r = 0.8) => faceD([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], r);
  return { C, P, front, g, path, box, drum, rodD, faceD, lineD, fy, fx, top };
}
const W = 138, D = 112, RY = 37, X0 = 72, PITCH = 14, HT = [47, 52, 44, 55, 49], HALF = [5.9, 5.6, 6.2, 5.7, 6], REST = [2, 0, 12, 0, 1], FAV = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 1.74;
  const K = kit(svg, S, [[-4, -4, 0], [W, -4, 0], [-4, D, -4], [W, D, -8], [30, -4, 66], [90, RY, 97]], 166);
  const { P, g, path, box, drum, rodD, faceD, lineD, fy } = K;
  let lift = value;

  // the sea, then the sand with its curved shore, and two wave lines following it
  box(g, -4, -4, W, D, -9, -4, 6, 1.4);
  const shore = (o) => Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [lerp(W + 1, -4, t), 88 + o + 11 * Math.sin(t * 5.6 + 0.5)]; });
  const sand = (z) => [[-4, -4], [W, -4], ...shore(0)].map(([x, y]) => P(x, Math.min(y, D), z));
  path(g, "sil", poly(fillet(sand(-4), Array(27).fill(4), 3))); path(g, "sil", poly(fillet(sand(0), Array(27).fill(4), 3)));
  path(g, "nf lo", open(shore(5).slice(1, 24).map(([x, y]) => P(x, y, -4))));
  path(g, "nf lo", open(shore(10).slice(12, 21).map(([x, y]) => P(x, y, -4))));

  // the hut: stilts, deck, walls with boards, hatch and shelf, door, gable roof
  for (const [x, y] of [[8, 60], [56, 12], [56, 60]]) box(g, x, y, x + 4, y + 4, 0, 7, 0.8, 0.4);
  box(g, 4, 6, 62, 66, 7, 10, 1.4);
  box(g, 9, 10, 57, 50, 10, 38);
  path(g, "", fy(50, 14, 21, 35, 33.5)); path(g, "sil", faceD([[13, 50, 34], [36, 50, 34], [36, 58, 38], [13, 58, 38]], 0.6));
  box(g, 13, 50, 36, 54, 18.5, 20.5, 0.8, 0.5);
  path(g, "", fy(50, 41, 10, 52, 32)); path(g, "nf lo", fy(50, 43, 21, 50, 30));
  for (const z of [17, 24, 31]) path(g, "nf lo", lineD([57, 12, z], [57, 48, z]));
  path(g, "sil", faceD([[9, 50, 37], [57, 50, 37], [33, 50, 58]], 0.6));
  path(g, "", poly(circ(3.6, 24).map((q) => P(33, 50, 45).map((v, i) => v + (i ? -q.v * 1.39 - q.u * 0.57 : q.u * 1.13)))));
  for (const [x, z] of [[4, 34.5], [62, 34.5]]) path(g, "sil", faceD([[33, 6, 60], [33, 56, 60], [x, 56, z], [x, 6, z]], 1));
  for (const t of [0.33, 0.67]) {
    const n = 12, row = Array.from({ length: n * 2 + 1 }, (_, i) => [lerp(33, 62, t) + (i % 2) * 2.4, 6.5 + i * 49 / (n * 2), lerp(60, 34.5, t) - (i % 2) * 2.1]);
    path(g, "nf lo", lineD(...row));
  }
  for (let i = 0; i < 3; i++) box(g, 40, 66 + i * 5, 54, 71 + i * 5, 0, 7.5 - i * 2.5, 0.6, 0.4);
  // the flag on its pole
  drum(g, 12, 78, 4, 0, 2.5); path(g, "sil", rodD([[12, 78, 2.5], [12, 78, 62]], 0.8));
  const wave = (z) => Array.from({ length: 13 }, (_, i) => [12.8 + i * 1.7, 78 + 2.2 * Math.sin(i * 0.62), z - i * 0.25]);
  path(g, "sil", poly(wave(61).concat(wave(47).reverse()).map((a) => P(...a))));
  path(g, "nf lo", lineD(...wave(54)));

  // the rack: a back rail, the boards, then the foot box and front rail before them
  const x1 = X0 + PITCH * 5;
  box(g, X0 - 5, RY - 4, X0 - 2, RY + 4, 0, 30, 0.8, 0.5);
  box(g, X0 - 2, RY - 4, x1 - 1, RY - 2, 25, 28, 0.6, 0.4);
  const boards = HT.map((h, k) => {
    const G = mk("g", {}, g), E = ["sil", "sil", "nf lo", "nf lo"].map((c) => path(G, c));
    return { k, h, x: X0 + 5.5 + k * PITCH, E, sp: spring(REST[k]), last: NaN };
  });
  function draw(b, z) {
    const ring = (y, o) => Array.from({ length: 48 }, (_, i) => {
      const t = i * Math.PI / 24, c = Math.cos(t), s = Math.sin(t), v = (1 + c) / 2, w = (HALF[b.k] - o) * Math.sign(s) * Math.abs(s) ** 0.72 * (v > 0.5 ? 1 - 0.28 * (v - 0.5) * 2 : 1);
      return P(b.x + w, y, 3 + z + o + v * (b.h - 2 * o));
    });
    b.E[0].setAttribute("d", poly(hull(ring(RY - 0.9, 0).concat(ring(RY + 0.9, 0)))));
    b.E[1].setAttribute("d", poly(ring(RY + 0.9, 0.4)));
    b.E[2].setAttribute("d", lineD([b.x, RY + 1, z + 6], [b.x, RY + 1, z + b.h]));
    const band = (f) => lineD([b.x - HALF[b.k] * 0.86, RY + 1, 3 + z + b.h * f], [b.x + HALF[b.k] * 0.86, RY + 1, 3 + z + b.h * f]);
    b.E[3].setAttribute("d", b.k % 2 ? band(0.66) + band(0.72) : band(0.6));
  }
  box(g, X0 - 2, RY + 2, x1 - 1, RY + 5, 0, 10, 0.8, 0.5);
  box(g, x1 - 1, RY - 4, x1 + 2, RY + 5, 0, 30, 0.8, 0.5);

  // the wax bench: two trestles and a board lying across them, a block of wax on top
  for (const x of [82, 112]) {
    for (const y of [60, 72]) path(g, "sil", rodD([[x, y, 0], [x, 66 + (y - 66) * 0.4, 12]], 0.9));
    box(g, x - 1.5, 59, x + 1.5, 73, 11, 13, 0.6, 0.4);
  }
  const lie = (z, o) => Array.from({ length: 48 }, (_, i) => { const t = i * Math.PI / 24, s = Math.sin(t); return P(98 + (28 - o) * Math.cos(t), 66 + (6.6 - o) * Math.sign(s) * Math.abs(s) ** 0.72, z); });
  path(g, "sil", poly(hull(lie(13, 0.6).concat(lie(15, 0))))); path(g, "nf lo", poly(lie(15, 1)));
  path(g, "nf lo", lineD([72, 66, 15], [124, 66, 15]));
  box(g, 102, 63, 108, 67, 15, 18, 1, 0.6);

  const B = register(stage, (dt) => {
    let mv = false;
    for (const b of boards) {
      if (stepS(b.sp, dt)) mv = true;
      if (Math.abs(b.sp.x - b.last) < 0.01) continue;
      b.last = b.sp.x; draw(b, b.sp.x);
    }
    return mv;
  });
  bag.add(B.unregister);

  const mids = boards.map((b) => P(b.x, RY, 30));
  function hit([sx, sy]) {
    let a = -1, bd = 17;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; a = k; } });
    return a >= 0 && Math.abs(mids[a][1] - sy) < 62 ? a : -1;
  }
  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    act = a;
    for (const b of boards) {
      b.sp.t = a < 0 ? REST[b.k] : lift * [1, 0.74, 0.5, 0.3, 0.16][Math.abs(b.k - a)];
      for (const e of b.E.slice(0, 2)) e.classList.toggle("hi", b.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : Math.round(lift * 2) + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "surfschool",
  means: "A beach hut with a rack of surfboards: the board under the pointer lifts out and its neighbours rise in turn.",
  rules: [1, 3, 5, 9],
  range: [16, 37, 40],
  tour: [[233, 145], [250, 153], [284, 164], null],
  mount,
});
