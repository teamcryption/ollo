/**
 * Tea house: a small tea room under a deep thatched roof, with a low crawl-in
 * door, a round window, stepping stones and a stone lantern. A paper screen
 * runs on a rail across the round window. The pointer opens it: the nearer it
 * is to the window the farther the screen slides off it, showing the kettle
 * over the hearth, and the roof rises to air the room. At rest the screen
 * stands half across the window, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous input on springs; distance is measured on screen
 * from the window, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, rrect, run, solid,
} = HL;

const L = 74, D = 50, F = 5, H = 39, WX = 36, WZ = 22.5, R = 12, SLIDE = 24, LIFT = 26, RZ = 74;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[-14, -14, -4], [102, -14, -4], [-14, 92, -4], [102, 92, -4], [22, 25, RZ + 6 + LIFT]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let to = g;
  const two = (a, i, z0, z1) => { const s = solid(to); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => two(...rings(x0, y0, x1, y1, r, b), z0, z1);
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (x, y, r, z0, z1, b = 0.9, n = 28) => two(disc(x, y, r, n), disc(x, y, Math.max(r - b, 0.2), n), z0, z1);
  const face = (pts, cls = "", r = 1) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r), 3)) }, to);
  const line = (pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((p) => P(...p))) }, to);

  box(-14, -14, 102, 92, -4, 0, 12, 1.8);
  // the house on its stone footing
  box(-2, -2, L + 2, D + 2, 0, F, 1.5, 1);
  box(0, 0, L, D, F, H, 0.8);
  // looking down past the wall plate: the far corner, a strip of floor, two tie beams
  face([[3, 3, H], [L - 3, 3, H], [L - 3, D - 3, H], [3, D - 3, H]]);
  line([[3, 3, H], [3, 3, F + 1]]);
  line([[3, 8, F + 1], [3, 3, F + 1], [32, 3, F + 1]]);
  for (const x of [25, 49]) box(x - 1.5, 1, x + 1.5, D - 1, H - 1, H + 1.4, 0.5, 0.4);

  // timber posts and rails on the two near walls
  const onY = (x0, z0, x1, z1, cls) => face([[x0, D, z0], [x1, D, z0], [x1, D, z1], [x0, D, z1]], cls);
  for (const x of [0.6, 21, L - 2.6]) onY(x, F, x + 2, H);
  for (const y of [0.6, D - 2.6]) face([[L, y, F], [L, y + 2, F], [L, y + 2, H], [L, y, H]]);
  line([[L, 2.6, 15], [L, D - 2.6, 15]]);
  face([[L, 15, 18], [L, 36, 18], [L, 36, 31], [L, 15, 31]]);
  for (let y = 18; y < 35; y += 3) line([[L, y, 18], [L, y, 31]]);
  // the low crawl-in door, its boards, and the stone before it
  onY(4.6, F, 19, 21, "sil");
  for (const x of [8.2, 11.8, 15.4]) line([[x, D, F + 1], [x, D, 20]]);
  box(4, D + 4, 20, D + 11, 0, 3.4, 3, 1);
  // stepping stones, winding to the edge
  for (const [x, y, r] of [[18, 69, 4.6], [29, 75, 5], [42, 76, 4.4], [54, 81, 5]]) cyl(x, y, r, 0, 1.6, 1);
  // a stone lantern
  cyl(90, 34, 6.4, 0, 2.6, 1.2); cyl(90, 34, 2.2, 2.6, 15, 0.7, 18); cyl(90, 34, 5, 15, 17.4, 1);
  box(86.8, 30.8, 93.2, 37.2, 17.4, 25, 0.8, 0.6);
  face([[88.2, 37.2, 19], [91.8, 37.2, 19], [91.8, 37.2, 23.4], [88.2, 37.2, 23.4]], "", 0.5);
  face([[93.2, 32.2, 19], [93.2, 35.8, 19], [93.2, 35.8, 23.4], [93.2, 32.2, 23.4]], "", 0.5);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, rrect(82, 26, 98, 42, 3, 5), 25).concat(ringAt(P, rrect(82, 26, 98, 42, 3, 5), 26.4), ringAt(P, disc(90, 34, 1.6, 12), 32), ringAt(P, disc(90, 34, 1.2, 12), 35)))) }, g);
  line([[82.6, 42, 26.4], [97.5, 41.5, 26.4], [98, 26.6, 26.4]]);

  // the round window: frame, opening, the kettle on its hook over the hearth
  const round = (r, cls) => mk("path", { class: cls, d: poly(Array.from({ length: 56 }, (_, i) => P(WX + r * Math.cos(i * Math.PI / 28), D, WZ + r * Math.sin(i * Math.PI / 28)))) }, g);
  round(R + 1.8, "sil"); round(R, "");
  line([[WX, D, WZ + R], [WX, D, WZ + 4.5]], "nf");
  const pot = [[2.4, 4], [4.6, 2.4], [5.6, -0.5], [5, -3.4], [3, -5.2]], side = pot.map(([r, z]) => [WX + r, D, WZ + z]).concat([...pot].reverse().map(([r, z]) => [WX - r, D, WZ + z]));
  face(side, "", 1.4);
  line([[WX - 5.4, D, WZ], [WX + 5.4, D, WZ]]);
  line([[WX + 5.4, D, WZ - 1], [WX + 8.4, D, WZ + 2.6]], "nf");
  line([[WX - 8.6, D, WZ - 8], [WX + 8.6, D, WZ - 8]], "nf");
  // the rails and the paper screen
  box(22, D, L - 0.4, D + 1.6, WZ + R + 2, WZ + R + 3.6, 0.5, 0.3);
  box(22, D, L - 0.4, D + 1.6, WZ - R - 3.8, WZ - R - 2.2, 0.5, 0.3);
  const scr = mk("g", {}, g);
  to = scr;
  const X0 = WX - 12.4, X1 = WX + 12.4, Z0 = WZ - R - 2, Z1 = WZ + R + 2, Y = D + 1.4;
  face([[X0, Y, Z0], [X1, Y, Z0], [X1, Y, Z1], [X0, Y, Z1]], "sil hi");
  for (let i = 1; i < 4; i++) line([[X0 + i * 6.2, Y, Z0 + 1], [X0 + i * 6.2, Y, Z1 - 1]]);
  for (let i = 1; i < 5; i++) line([[X0 + 1, Y, Z0 + i * 5.6], [X1 - 1, Y, Z0 + i * 5.6]]);

  // the thatched roof: thick eaves, two hips, a bundled ridge with its ties
  const roof = to = mk("g", {}, g);
  const E = [-11, -11, L + 11, D + 11], eave = rrect(...E, 5, 5), RA = 22, RB = 52, ry = 25;
  mk("path", { class: "sil", d: poly(hull(ringAt(P, eave, H - 1).concat(ringAt(P, eave, H + 4), [P(RA, ry, RZ), P(RB, ry, RZ)]))) }, roof);
  mk("path", { class: "nf", d: open(ringAt(P, run(eave, front), H + 4)) }, roof);
  line([[RB, ry, RZ], [E[2] - 1.2, E[3] - 1.2, H + 4]], "nf");
  const thatch = (a, b, t0, t1) => line([t0, t1].map((t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t)));
  for (let i = 0; i < 11; i++) { const u = (i + 0.5) / 11; thatch([RA + (RB - RA) * u, ry, RZ], [E[0] + (E[2] - E[0]) * u, E[3], H + 4], i % 2 ? 0.55 : 0.3, i % 2 ? 0.95 : 0.82); }
  for (let i = 1; i < 7; i++) thatch([RB, ry, RZ], [E[2], E[1] + (E[3] - E[1]) * i / 7, H + 4], i % 2 ? 0.45 : 0.6, 0.93);
  box(RA - 4, ry - 3, RB + 4, ry + 3, RZ - 2, RZ + 3, 2.4, 1.2);
  for (const x of [RA + 2, 37, RB - 2]) box(x - 1.4, ry - 4.4, x + 1.4, ry + 4.4, RZ - 2.6, RZ + 4.8, 1, 0.5);

  const opts = { k: 100 * value, c: 18 * Math.sqrt(value) }, off = spring(11, opts), up = spring(0, opts);
  const O = P(0, 0, 0), ux = [P(1, 0, 0)[0] - O[0], P(1, 0, 0)[1] - O[1]], uz = P(0, 0, 1)[1] - O[1];
  let last = "";
  const B = register(stage, (dt) => {
    const a = stepS(off, dt), b = stepS(up, dt), k = off.x.toFixed(3) + up.x.toFixed(3);
    if (k !== last) {
      last = k;
      scr.setAttribute("transform", `translate(${(ux[0] * off.x).toFixed(2)} ${(ux[1] * off.x).toFixed(2)})`);
      roof.setAttribute("transform", `translate(0 ${(uz * up.x).toFixed(2)})`);
    }
    return a || b;
  });
  bag.add(B.unregister);
  const mid = P(WX, D, WZ);
  function aim(p) {
    const n = p ? clamp(1.15 - Math.hypot(p[0] - mid[0], p[1] - mid[1]) / 190, 0.25, 1) : 0;
    off.t = p ? SLIDE * n : 11;
    up.t = LIFT * n;
    read.textContent = p ? Math.round(off.t * 3) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { for (const s of [off, up]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "teahouse",
  means: "A thatched tea house: the pointer slides the paper screen off its round window to show the kettle, and the roof rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[176, 188], [128, 190], [280, 200], null],
  mount,
});
