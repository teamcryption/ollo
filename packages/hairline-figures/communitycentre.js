/**
 * Community centre: a long low hall under a seamed gable roof, a gabled porch
 * on posts at its end, and a ball court with a hoop along its front. The front
 * of the hall is a folding wall of five bays, each a pair of hinged panels.
 * The pointer picks a bay: its pair folds right back to the jamb, the bays
 * beside it fold less, staggered from it, and the roof rises off its tie beams. At rest one bay stands half folded,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row, picked by the nearest resting bay
 * centre on screen.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 104, D = 44, H = 30, N = 5, W = 19.2, PW = 9.2, FAV = 1, RY = 22, RZ = 50, EY = 50;
const LIFT = 24, REST = [12, 50, 22, 0, 12], FALL = [84, 58, 36, 20, 12];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-8, -8, -4], [126, -8, -4], [-8, 106, -4], [126, 106, -4], [-4, RY, RZ + 8], [51, RY, RZ + 13 + LIFT]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let to = g;
  const two = (a, i, z0, z1) => { const s = solid(to); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => two(...rings(x0, y0, x1, y1, r, b), z0, z1);
  const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (x, y, r, z0, z1, b = 0.9, n = 28) => two(disc(x, y, r, n), disc(x, y, Math.max(r - b, 0.2), n), z0, z1);
  const face = (pts, cls = "", r = 1) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r), 3)) }, to);
  const line = (pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((p) => P(...p))) }, to);

  box(-8, -8, 126, 106, -4, 0, 5, 1.6);
  // the hall and its end wall
  box(0, 0, L, D, 0, H, 0.8);
  const slope = (y) => H + (EY - Math.abs(y - RY) - RY) * (RZ - H) / (EY - RY);
  // under the roof: the wall plate, the far corner and the tie beams
  face([[2.4, 2.4, H], [L - 2.4, 2.4, H], [L - 2.4, D - 2.4, H], [2.4, D - 2.4, H]]);
  line([[2.4, 2.4, H], [2.4, 2.4, 4]]);
  for (let x = 20; x < L - 6; x += 20) box(x - 1.3, 0.8, x + 1.3, D - 0.8, H - 1, H + 1.4, 0.5, 0.4);
  for (const y of [4, 34]) { face([[L, y, 9], [L, y + 7, 9], [L, y + 7, 22], [L, y, 22]]); line([[L, y, 15.5], [L, y + 7, 15.5]]); }

  // the bays: an opening with floor boards and what waits inside
  const bays = [];
  for (let k = 0; k < N; k++) {
    const x = 4 + k * W + 0.4, e = x + PW * 2;
    face([[x, D, 0.6], [e, D, 0.6], [e, D, 25], [x, D, 25]]);
    for (const z of [8, 16]) line([[x, D, z], [e, D, z]]);
    const ox = x - 7.6;
    if (k % 2) { // a stack of chairs
      box(ox + 4, 30, ox + 11, 36, 0, 8, 1, 0.6); for (const z of [2.7, 5.4]) line([[ox + 4.2, 36, z], [ox + 11, 36, z], [ox + 11, 30.2, z]]);
      box(ox + 4, 29, ox + 11, 30.4, 8, 14, 0.6, 0.4);
    } else { // a round table
      cyl(ox + 5.6, 32, 1.2, 0, 6, 0.4, 12); cyl(ox + 5.6, 32, 4.8, 6, 7.6, 1);
    }
  }
  for (let k = 0; k < N; k++) {
    const x = 4 + k * W + 0.4;
    bays.push({ k, x, p: [0, 1].map(() => ({ el: mk("path", { class: "sil" }, g), gl: mk("path", { class: "nf lo" }, g) })), a: tween(REST[k]), c: P(x + PW, D, 13), last: NaN });
  }

  // the roof: the near slope with its seams, the verge, three rooflights, the ridge
  const at = (x, y) => [x, y, slope(y)], X = L + 4, roof = to = mk("g", {}, g);
  face([[L, 0, H], [L, D, H], [L, RY, RZ - 3]], "");
  mk("path", { class: "sil", d: poly([[X, EY, H], [X, RY, RZ], [X, -6, H], [X, -2, H], [X, RY, RZ - 3.6], [X, EY - 4, H]].map((p) => P(...p))) }, roof);
  face([at(-4, RY), at(X, RY), at(X, EY), at(-4, EY)], "sil");
  line([[-3.6, EY, H - 1.6], [X, EY, H - 1.6]], "nf");
  for (let x = 4; x < X; x += 8) line([at(x, RY + 1.5), at(x, EY - 1)]);
  for (const x of [12, 44, 76]) { face([at(x, 30), at(x + 16, 30), at(x + 16, 41), at(x, 41)]); line([at(x + 8, 30), at(x + 8, 41)]); }
  box(-4, RY - 1.4, X, RY + 1.4, RZ - 1, RZ + 1.4, 0.8, 0.5);
  // a vent turret on the ridge
  box(46, RY - 5, 56, RY + 5, RZ - 2, RZ + 6, 0.6, 0.4);
  for (const z of [RZ + 1.4, RZ + 3.4]) line([[46.5, RY + 5, z], [56, RY + 5, z], [56, RY - 4.5, z]]);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, rings(44, RY - 7, 58, RY + 7, 0.8, 0.4)[0], RZ + 6).concat([P(51, RY, RZ + 13)]))) }, roof);
  line([[51, RY, RZ + 13], [57.6, RY + 6.6, RZ + 6]]);

  to = g;
  // the porch: step, doors, two posts, its own little gable
  box(L, 12, L + 17, 33, 0, 1.6, 1);
  face([[L, 16, 1.6], [L, 29, 1.6], [L, 29, 19], [L, 16, 19]], "sil"); line([[L, 22.5, 1.6], [L, 22.5, 19]]);
  for (const y of [14, 31]) cyl(L + 14, y, 1.1, 1.6, 22, 0.4, 12);
  face([[L, 35, 22], [L + 17, 35, 22], [L + 17, 22.5, 32], [L, 22.5, 32]], "sil");
  for (let x = L + 4; x < L + 16; x += 4.4) line([[x, 34, 22.8], [x, 23.5, 31.2]]);
  face([[L + 17, 10, 22], [L + 17, 35, 22], [L + 17, 22.5, 32]], "sil");
  mk("path", { d: poly(Array.from({ length: 20 }, (_, i) => P(L + 17, 22.5 + 2.4 * Math.cos(i * Math.PI / 10), 25.6 + 2.4 * Math.sin(i * Math.PI / 10)))) }, g);

  // the ball court: its lines, the hoop at the far end, a ball
  const arc = (x, y, r, a0, a1) => Array.from({ length: 25 }, (_, i) => [x + r * Math.cos(rad(a0 + (a1 - a0) * i / 24)), y + r * Math.sin(rad(a0 + (a1 - a0) * i / 24)), 0]);
  line([[2, 62, 0], [118, 62, 0], [118, 101, 0], [2, 101, 0], [2, 62, 0]], "nf");
  line([[60, 62, 0], [60, 101, 0]]); line(arc(60, 81.5, 8, 0, 360));
  line(arc(2, 81.5, 17, -90, 90)); line([[2, 75, 0], [22, 75, 0], [22, 88, 0], [2, 88, 0]]); line(arc(118, 81.5, 17, 90, 270));
  cyl(0, 81.5, 1.3, 0, 27, 0.4, 14);
  face([[3, 72, 22], [3, 91, 22], [3, 91, 36], [3, 72, 36]], "sil"); face([[3, 78, 24.4], [3, 85, 24.4], [3, 85, 30], [3, 78, 30]]);
  mk("path", { class: "nf lo", d: [0, 1, 2, 3, 4, 5].map((i) => seg(P(7.5 + 4 * Math.cos(i * 1.05), 81.5 + 4 * Math.sin(i * 1.05), 24), P(7.5 + 2.2 * Math.cos(i * 1.05 + 0.5), 81.5 + 2.2 * Math.sin(i * 1.05 + 0.5), 18))).join("") }, g);
  mk("path", { class: "nf", d: poly(ringAt(P, disc(7.5, 81.5, 4.2), 24)) }, g);
  const [bx, by] = P(80, 88, 3); mk("path", { class: "sil", d: poly(circ(5.2, 32).map((q) => [bx + q.u, by + q.v])) }, g);
  mk("path", { class: "nf lo", d: open(Array.from({ length: 9 }, (_, i) => [bx - 4.6 + i * 1.15, by + 1.8 * Math.sin(i * Math.PI / 8)])) }, g);

  function draw(b, a) {
    if (a === b.last) return;
    b.last = a;
    const c = PW * Math.cos(rad(a)), s = PW * Math.sin(rad(a)), q = [[b.x, D], [b.x + c, D + s], [b.x + 2 * c, D]];
    b.p.forEach((f, i) => {
      const at2 = (u, z) => P(q[i][0] + (q[i + 1][0] - q[i][0]) * u, q[i][1] + (q[i + 1][1] - q[i][1]) * u + 0.3, z);
      f.el.setAttribute("d", poly(fillet([at2(0, 0.8), at2(1, 0.8), at2(1, 25), at2(0, 25)], [0.8, 0.8, 0.8, 0.8], 2)));
      f.gl.setAttribute("d", poly([at2(0.2, 9), at2(0.8, 9), at2(0.8, 22.5), at2(0.2, 22.5)]) + seg(at2(0.2, 15.7), at2(0.8, 15.7)));
    });
  }
  const up = tween(0), uz = P(0, 0, 1)[1] - P(0, 0, 0)[1];
  const B = register(stage, (_dt, now) => {
    let m = !tdone(up, now);
    roof.setAttribute("transform", `translate(0 ${(uz * tval(up, now)).toFixed(2)})`);
    for (const b of bays) { draw(b, tval(b.a, now)); if (!tdone(b.a, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function pick(a) {
    if (a === act) return;
    const now = performance.now(), from = a < 0 ? Math.max(act, 0) : a;
    act = a;
    tset(up, a < 0 ? 0 : LIFT, now, 0);
    for (const b of bays) {
      const d = Math.abs(b.k - from);
      tset(b.a, a < 0 ? REST[b.k] : FALL[d], now, d * stag);
      for (const f of b.p) f.el.classList.toggle("hi", b.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : FALL[0] + "°";
    B.wake();
  }
  pick(-1);
  bag.add(pointer(stage, {
    move: ([sx]) => pick(bays.reduce((m, b) => (Math.abs(b.c[0] - sx) < Math.abs(m.c[0] - sx) ? b : m)).k),
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "communitycentre",
  means: "A community hall beside its ball court: the folding wall folds open under the pointer and the roof rises off the hall.",
  rules: [1, 2, 3, 5],
  range: [0, 50, 100],
  tour: [[151, 152], [198, 175], [244, 198], null],
  mount,
});
