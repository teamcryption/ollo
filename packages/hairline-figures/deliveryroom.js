/**
 * Maternity room: a two-wall room with a hospital bed, a newborn asleep in a
 * clear cot on wheels and an armchair under the window. The pointer is where
 * the cot is wanted: it rolls across the floor, all the way to the bedside,
 * and the head of the bed rises to meet it. At rest the cot waits by the
 * chair, its tub bright. The slider is how quickly it rolls.
 *
 * The pattern: a continuous aim (a spring on the cot's place); the hit is on
 * the floor's own fixed plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 58, H = 76, S = 1.8, BED = -10, REST = 47, NEAR = 5, CY = 12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-W - 4, W, -5], [W, -W - 4, -5], [W, W, -5], [-W - 4, -W - 4, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.5) => {
    const s = solid(to), m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, m * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const drum = (to, x, y, R, z0, z1) => {
    const s = solid(to), at = (r) => circ(r, 32).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
    put(s, prism(P, front, at(R), R > 3 ? at(R - 1) : null, z0, z1));
    return s;
  };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return circ(r * S, 20).map((q) => [a + q.u, b + q.v]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const pad = (to, pts, r, cls = "sil") => mk("path", { class: cls, d: bar(pts, r) }, to);

  // the slab and its two walls
  box(g, -W - 4, -W - 4, W, W, -5, 0, 2);
  box(g, -W - 4, -W - 4, -W, W, 0, H, 0.8);
  box(g, -W, -W - 4, W, -W, 0, H, 0.8);
  // a wide window with a blind half down, over the armchair
  onY(g, -W, 10, 30, 52, 66, 1);
  onY(g, -W, 12.5, 32.5, 30, 63.5, 0.8, "nf lo");
  onY(g, -W, 32, 32.5, 49.5, 63.5, 0.8, "nf lo");
  box(g, 8, -W, 54, -W + 3, 28, 30, 0.6);
  onY(g, -W + 0.4, 10, 50, 52, 66, 0.8);
  for (const z of [54, 58, 62]) line(g, [[11, -W + 0.4, z], [51, -W + 0.4, z]]);
  // the bedhead panel with its reading lamp, and a monitor on the side wall
  onY(g, -W, -48, 34, 0, 46, 2);
  for (const x of [-40, -34, -10]) drum(g, x, -W + 0.6, 0, 40, 40);
  line(g, [[-44, -W, 40], [-4, -W, 40]]);
  box(g, -34, -W, -14, -W + 6, 54, 59, 2);
  box(g, -W, 0, -W + 4, 6, 50, 56, 0.6);
  box(g, -W + 4, -11, -W + 7, 17, 42, 64, 0.8);
  onX(g, -W + 7, -9, 44, 15, 62, 1, "nf lo");
  line(g, [[-7, 52], [-2, 52], [0, 58], [3, 47], [5, 52], [13, 52]].map(([y, z]) => [-W + 7, y, z]), "nf");
  // a low cabinet under the monitor, with a vase of flowers
  box(g, -W, 26, -W + 15, 50, 0, 25, 1.5);
  for (const z of [9, 17]) line(g, [[-W + 15, 28, z], [-W + 15, 48, z]]);
  for (const [dy, z] of [[-4, 41], [4, 42], [0, 46]]) { line(g, [[-W + 7, 38, 32], [-W + 7, 38 + dy, z]], "nf sil"); pad(g, [[-W + 7, 38 + dy, z]], 3); }
  drum(g, -W + 7, 38, 3.4, 25, 34);

  // the armchair, turned to the room
  box(g, 18, -50, 50, -22, 3, 14, 4);
  box(g, 18, -52, 50, -43, 14, 38, 4);
  box(g, 25, -43, 43, -20, 14, 19, 3);
  box(g, 17, -50, 25, -20, 3, 25, 3.5);
  box(g, 43, -50, 51, -20, 3, 25, 3.5);

  // the bed: base on castors, headboard, the mattress in two parts
  for (const [x, y] of [[-40, 34], [-14, 34], [-14, -44]]) drum(g, x, y, 2.6, 0, 5);
  box(g, -46, -55, BED + 2, -51, 6, 40, 1.5);
  box(g, -40, -46, -16, 34, 5, 11, 2);
  box(g, -45, -51, BED, 42, 11, 16, 2);
  box(g, -44, -50, BED - 1, 41, 16, 22, 3);
  // the backrest hinges up at y = -12, pillow and all; the mother's blanket folds over the rest
  const back = mk("path", { class: "sil" }, g), seam = mk("path", { class: "nf lo" }, g), pillow = mk("path", { class: "sil" }, g);
  pad(g, [[-41, -9, 23], [BED - 4, -9, 23], [-41, 38, 23], [BED - 4, 38, 23]], 3.6);
  pad(g, [[-41.5, -9, 25], [BED - 3.5, -9, 25], [-41.5, 1, 25], [BED - 3.5, 1, 25]], 3.2);
  for (const x of [-34, -20]) line(g, [[x, 6, 26.6], [x, 37, 26.6]]);
  box(g, -46, 43, BED + 2, 46, 6, 30, 1.5);
  line(g, [[-41, 46, 22], [BED - 3, 46, 22]]);
  // the side rail, let down by the bedside
  onX(g, BED + 1, -40, 13, -12, 22, 2, "nf");

  // the cot: a cabinet on castors, its clear tub, the newborn in a wrap
  const cot = mk("g", {}, g), hw = 11, hl = 18;
  for (const [x, y] of [[-hw + 2, hl - 3], [hw - 2, hl - 3], [hw - 2, 3 - hl]]) drum(cot, x, CY + y, 2, 0, 4);
  box(cot, -hw + 1, CY - hl + 2, hw - 1, CY + hl - 2, 4, 22, 1.5);
  for (const y of [-5.4, 5.4]) line(cot, [[hw - 1, CY + y, 6], [hw - 1, CY + y, 20]]);
  box(cot, -hw - 1, CY - hl - 1, hw + 1, CY + hl + 1, 22, 24.5, 3);
  const RIM = rrect(-hw, CY - hl, hw, CY + hl, 5, 8), FOOT = rrect(-hw + 2, CY - hl + 2, hw - 2, CY + hl - 2, 4, 8);
  const on = (ring, z) => ring.map((q) => P(q.u, q.v, z));
  mk("path", { d: poly(hull(on(FOOT, 24.5).concat(on(RIM, 38)))) }, cot);
  mk("path", { class: "nf lo", d: poly(on(FOOT, 26)) }, cot);
  pad(cot, [[-4, CY - 12, 28], [4, CY - 12, 28]], 2.6, "");
  pad(cot, [[0, CY - 4, 30], [0, CY + 9, 29]], 4.4);
  pad(cot, [[0, CY - 10, 31.5]], 3.6);
  line(cot, [[-3.4, CY - 3, 33], [3, CY + 1, 33.4], [-2, CY + 6, 33]]);
  const tub = mk("path", { class: "sil nf hi", d: poly(hull(on(FOOT, 24.5).concat(on(RIM, 38)))) }, cot);
  mk("path", { class: "nf", d: poly(on(RIM, 38)) }, cot);
  tub.classList.add("hi");

  const opt = { k: 100 * value, c: 18 * Math.sqrt(value) }, tx = spring(REST, opt);
  let last = NaN;
  function draw() {
    if (tx.x === last) return;
    last = tx.x;
    const o = P(0, 0, 0), e = P(last, 0, 0), t = clamp((REST - last) / (REST - NEAR), 0, 1), a = rad(16 + 42 * t);
    cot.setAttribute("transform", `translate(${(e[0] - o[0]).toFixed(2)} ${(e[1] - o[1]).toFixed(2)})`);
    const q = (x, u, n) => [x, -12 - u * Math.cos(a) - n * Math.sin(a) * -1, 20 + u * Math.sin(a) + n * Math.cos(a)];
    const x0 = -41, x1 = BED - 4;
    back.setAttribute("d", bar([q(x0, 0, 0), q(x1, 0, 0), q(x0, 34, 0), q(x1, 34, 0)], 3));
    seam.setAttribute("d", open([q(x0 + 1, 12, 2.8), q(x1, 12, 2.8)].map((p) => P(...p))));
    pillow.setAttribute("d", bar([q(x0 + 5, 20, 4), q(x1 - 5, 20, 4), q(x0 + 5, 29, 4), q(x1 - 5, 29, 4)], 3.2));
  }
  const B = register(stage, (dt) => { const m = stepS(tx, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    const x = p ? clamp(unproj(C, p[0], p[1], 0)[0], NEAR, REST) : REST;
    tx.t = x;
    read.textContent = p ? Math.round((x - NEAR) * 4) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { tx.k = 100 * v; tx.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "deliveryroom",
  means: "A maternity room: the newborn's clear cot rolls to where the pointer asks, up to the bedside, and the bed's head rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[165, 190], [200, 200], [230, 230], null],
  mount,
});
