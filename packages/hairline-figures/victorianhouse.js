/**
 * Victorian house: a tall painted-lady with a round corner turret under a
 * witch's-hat roof, a projecting wing with a canted bay and a fish-scale
 * gable, steep roofs, a brick chimney and a turned porch. The pointer picks a
 * window or the front door: it swings open, the others follow less the
 * farther they are, staggered from it, and the turret's hat and the roof rise
 * to air the attics. At rest only the front door stands ajar, bright. The
 * slider is the stagger.
 *
 * The pattern: picked by the nearest resting window centre on screen, which
 * never moves; a falloff by distance.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, run, seg, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const L = 82, D = 38, Z = 4, E = 48, SLATS = [0.06, 0.5, 0.94], FAV = 4, REACH = 240, READ = "112°";

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-14, -6, 0], [L + 9, -6, 0], [L + 9, 64, 0], [-14, 64, 0], [3, D, 109]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let to = g;
  const box = (x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.7) => {
    const s = solid(to), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const face = (pts, cls = "", r = 0.8) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r), 3)) }, to);
  const line = (pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((p) => P(...p))) }, to);
  // a tiled roof: a runs along the ridge, b across it; hip 0 ends in a gable at a1
  const roof = (ax, a0, b0, a1, b1, ze, h, hip, step, ribs) => {
    const q = (a, b, z) => (ax === "x" ? [a, b, z] : [b, a, z]), m = (b0 + b1) / 2, zr = ze + h, r0 = a0 + hip, r1 = a1 - hip;
    const f = [face([q(r0, m, zr), q(r1, m, zr), q(a1, b0, ze), q(a0, b0, ze)], "sil")];
    if (hip) f.push(face([q(a0, b0, ze), q(r0, m, zr), q(a0, b1, ze)], "sil"));
    f.push(face([q(a1, b0, ze), q(r1, m, zr), q(a1, b1, ze)], "sil"));
    f.push(face([q(a0, b1, ze), q(a1, b1, ze), q(r1, m, zr), q(r0, m, zr)], "sil"));
    if (ribs) {
      for (let a = a0 + step; a < a1 - 1; a += step) { const t = hip ? clamp(Math.min(a - a0, a1 - a) / hip, 0, 1) : 1; line([q(a, b1, ze), q(a, lerp(b1, m, t), ze + h * t)]); }
      if (hip) for (let b = b0 + step; b < b1 - 1; b += step) { const t = 1 - Math.abs(b - m) / (b1 - m); line([q(a1, b, ze), q(a1 - hip * t, b, ze + h * t)]); }
    } else for (let t = step; t < 0.95; t += step) line([q(a0 + hip * t, lerp(b1, m, t), ze + h * t), q(a1 - hip * t, lerp(b1, m, t), ze + h * t)]);
    return f;
  };
  // the open attic under a roof: the wall plate's inner edge and its joists
  const attic = (x0, y0, x1, y1, z, n) => {
    face([[x0 + 2, y0 + 2, z], [x1 - 2, y0 + 2, z], [x1 - 2, y1 - 2, z], [x0 + 2, y1 - 2, z]], "nf");
    for (let i = 1; i < n; i++) line([[lerp(x0 + 2, x1 - 2, i / n), y0 + 2.6, z], [lerp(x0 + 2, x1 - 2, i / n), y1 - 2.6, z]]);
  };
  // the roofs, each a group that can rise off its wall plate; c is where it stands on screen
  const lids = [], KZ = P(0, 0, 1)[1] - P(0, 0, 0)[1];
  const lid = (h, x, y, z) => { to = mk("g", {}, g); lids.push({ el: to, h, c: P(x, y, z), t: tween(0) }); };
  // a window: opening, glazing bars, sill and two leaves hinged at its sides, on a wall facing y or x
  const wins = [];
  const win = (f, p, c, w, z0, z1, rest, full = 118) => {
    const at = (u, o, z) => (f === "y" ? P(u, p + o, z) : P(p + o, u, z)), fl = (a, b, s, t, cls = "") => mk("path", { class: cls, d: poly([at(a, 0, s), at(b, 0, s), at(b, 0, t), at(a, 0, t)]) }, to);
    fl(c - w - 0.8, c + w + 0.8, z0 - 0.8, z1 + 0.8);
    mk("path", { class: "nf lo", d: seg(at(c, 0, z0), at(c, 0, z1)) + seg(at(c - w, 0, (z0 + z1) / 2), at(c + w, 0, (z0 + z1) / 2)) }, to);
    if (f === "y") box(c - w - 1.4, p, c + w + 1.4, p + 1.4, z0 - 2, z0 - 0.8, 0.4, 0.3); else box(p, c - w - 1.4, p + 1.4, c + w + 1.4, z0 - 2, z0 - 0.8, 0.4, 0.3);
    const n = { k: wins.length, at, w, u: c, z0, z1, rest, full, c: at(c, 0, (z0 + z1) / 2), t: tween(rest), last: NaN };
    n.leaves = [1, -1].map((s) => ({ s, el: mk("path", { class: "sil" }, to), sl: mk("path", { class: "nf lo" }, to) }));
    wins.push(n);
    return n;
  };
  function draw(n, v) {
    if (v === n.last) return;
    n.last = v;
    const c = Math.cos(rad(v)), s = Math.sin(rad(v));
    for (const f of n.leaves) {
      const q = (u, t) => n.at(n.u - f.s * n.w + f.s * u * n.w * c, 0.3 + u * n.w * s, lerp(n.z0, n.z1, t));
      f.el.setAttribute("d", poly(fillet([q(0, 0), q(1, 0), q(1, 1), q(0, 1)], [0.7, 0.7, 0.7, 0.7], 2)));
      f.sl.setAttribute("d", SLATS.map((t) => seg(q(0.2, t), q(0.8, t))).join(""));
    }
  }
  const at = (x, y, r) => circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (x, y, r, z0, z1, b = 0.8) => put(solid(to), prism(P, front, at(x, y, r), at(x, y, r - b), z0, z1));
  // fish scales in a gable facing y (f 0) or x (f 1): rows of small scallops between its slopes
  const scales = (f, p, c, half, z0, h, rows) => {
    let d = "";
    for (let j = 0; j < rows; j++) {
      const z = z0 + (j * h) / (rows + 1.2) + 3.4, w = half * (1 - (z - z0) / h) - 1.2, n = Math.round(w / 1.7);
      if (n < 1) continue;
      d += open(Array.from({ length: n * 6 + 1 }, (_, i) => { const u = c - w + (2 * w * i) / (n * 6), v = z - 1.5 * Math.abs(Math.sin((i / 6) * Math.PI)); return f ? P(p, u, v) : P(u, p, v); }));
    }
    mk("path", { class: "nf lo", d }, to);
  };
  box(-14, -6, L + 9, 64, 0, 2, 4, 1.4);
  // the chimney, behind the ridge
  box(58, 5, 67, 12, E, 88); box(57, 4, 68, 13, 88, 90.4);
  for (const x of [59.4, 63.6]) box(x, 7, x + 2.6, 9.6, 90.4, 95, 1.3, 0.5);
  // the house on its plinth, a string course between the floors
  box(-1, -1, L + 1, D + 1, 2, Z); box(0, 0, L, D, Z, E);
  line([[0.5, D, 26], [L, D, 26], [L, 0.5, 26]]);
  for (const y of [10, 28]) for (const z of [10, 31]) win("x", L, y, 3.8, z, z + 12, 0, 112);
  // the front door, two leaves under a fanlight, the window over the porch
  box(22, D, 51, D + 9, 2, Z);
  face([[31, D, Z], [41, D, Z], [41, D, 21], [31, D, 21]]);
  win("y", D, 36, 4.2, Z + 1, 17.6, 60, 112);
  win("y", D, 35, 4.2, 32, 43, 0, 112);
  box(-1.5, -1.5, L + 1.5, D + 1.5, E, E + 1.6);
  attic(-1.5, -1.5, L + 1.5, D + 1.5, E + 1.6, 8);
  lid(12, 50, 28, 54);
  roof("x", -3, -3, L + 3, D + 3, E + 1.6, 25, 0, 0.14, false);
  scales(1, L + 3, D / 2, (D + 6) / 2, E + 1.6, 25, 5);
  face([[L + 3, -3, E + 1.6], [L + 3, D / 2, E + 26.6], [L + 3, D + 3, E + 1.6], [L + 3, D - 0.4, E + 1.6], [L + 3, D / 2, E + 22.6], [L + 3, 0.4, E + 1.6]], "sil", 0.3);
  to = g;
  // the porch: turned posts, a frieze of spindles, a lean-to roof
  for (const x of [23.6, 30.4, 49.4]) for (const [r, a, b] of [[1.3, Z, 7], [0.8, 7, 18.6], [1.3, 18.6, 20]]) drum(x, D + 7.6, r, a, b, 0.4);
  box(22, D + 6.6, 51, D + 8.8, 20, 22.4, 0.4, 0.4);
  for (const [a, b] of [[23.6, 30.4]]) { line([[a, D + 8.2, 10], [b, D + 8.2, 10]]); for (let x = a + 1.4; x < b; x += 1.3) line([[x, D + 8.2, Z], [x, D + 8.2, 10]]); }
  face([[20.6, D + 10, 22.4], [52.4, D + 10, 22.4], [50.4, D, 27], [22.6, D, 27]], "sil");
  for (const t of [0.35, 0.7]) line([[20.6 + t * 2, D + 10 - 10 * t, 22.4 + 4.6 * t], [52.4 - t * 2, D + 10 - 10 * t, 22.4 + 4.6 * t]]);
  box(34, D + 9, 46, D + 12, 2, 3.2, 0.4, 0.4);
  // the wing: a projecting gable over a canted bay
  const W0 = 58, W1 = 80, G = D + 8, WC = 69;
  box(W0, D, W1, G, 2, E);
  line([[W0, G, 26], [W1, G, 26], [W1, D, 26]]);
  win("y", G, WC, 5.4, 31, 43.5, 0, 112);
  const foot = [[W0 + 2, G], [W0 + 5.6, G + 6], [W1 - 5.6, G + 6], [W1 - 2, G]], band = (z0, z1, o = 0) => {
    const r = foot.map(([x, y]) => [x + Math.sign(x - WC) * o, y + (y > G ? o : 0)]);
    mk("path", { class: "sil", d: poly(hull([...r.map(([x, y]) => P(x, y, z0)), ...r.map(([x, y]) => P(x, y, z1))])) }, to);
    line(r.slice(0, 4).map(([x, y]) => [x, y, z1 - 0.6]));
  };
  band(2, 24);
  face([[W1 - 5, G + 5, 9], [W1 - 2.6, G + 1, 9], [W1 - 2.6, G + 1, 21], [W1 - 5, G + 5, 21]]);
  for (const [a, b] of [[W0 + 6.4, WC - 0.6], [WC + 0.6, W1 - 6.4]]) { face([[a, G + 6, 9], [b, G + 6, 9], [b, G + 6, 21], [a, G + 6, 21]]); line([[a, G + 6, 15], [b, G + 6, 15]]); }
  band(24, 26, 1);
  lid(12, 50, 28, 54);
  const gz = E + 20, gy = D + 3 - 20 * (22 / 25);
  face([[WC, G + 2, gz], [W1 + 2.4, G + 2, E], [W1 + 2.4, D + 2, E], [WC, gy, gz]], "sil");
  for (const t of [0.2, 0.4, 0.6, 0.8]) line([[WC + 13.4 * t, G + 2, gz - 20 * t], [WC + 13.4 * t, lerp(gy, D + 2, t), gz - 20 * t]]);
  face([[W0 - 2.4, G + 2, E], [W1 + 2.4, G + 2, E], [WC, G + 2, gz]], "sil");
  scales(0, G + 2, WC, 13.4, E, 20, 4);
  face([[W0 - 2.4, G + 2, E], [WC, G + 2, gz], [W1 + 2.4, G + 2, E], [W1 - 0.6, G + 2, E], [WC, G + 2, gz - 4], [W0 + 0.6, G + 2, E]], "sil", 0.3);
  to = g;
  // the turret: a drum on the front corner, curved windows, a witch's hat with a finial
  const tx = 3, ty = D, R = 12;
  drum(tx, ty, R + 1, 2, Z); drum(tx, ty, R, Z, 58);
  const bend = (z) => mk("path", { class: "nf lo", d: open(ringAt(P, run(at(tx, ty, R), front), z)) }, to);
  for (const z of [26, 28, 47]) bend(z);
  for (const z of [9, 31]) for (const a of [12, 45, 78]) {
    const q = (o, h) => P(tx + R * Math.cos(rad(a + o)), ty + R * Math.sin(rad(a + o)), h), arc = (h) => [-11, -5, 0, 5, 11].map((o) => q(o, h));
    mk("path", { d: poly([...arc(z), ...arc(z + 13).reverse()]) }, to);
    mk("path", { class: "nf lo", d: open(arc(z + 6.5)) }, to);
  }
  for (let a = -30; a <= 120; a += 15) mk("path", { class: "nf lo", d: seg(P(tx + R * Math.cos(rad(a)), ty + R * Math.sin(rad(a)), 50), P(tx + R * Math.cos(rad(a)), ty + R * Math.sin(rad(a)), 55)) }, to);
  drum(tx, ty, R + 1.4, 58, 60);
  lid(9, tx, ty, 62);
  const cone = [[14.6, 60], [9.6, 69], [5.4, 80], [2, 89], [0.4, 94]];
  for (let i = 0; i + 1 < cone.length; i++) mk("path", { class: "fo", d: poly(hull([...ringAt(P, at(tx, ty, cone[i][0]), cone[i][1]), ...ringAt(P, at(tx, ty, cone[i + 1][0]), cone[i + 1][1])])) }, to);
  const c0 = P(tx, ty, 0)[0], side = (s) => cone.map(([r, z]) => [c0 + s * r * (P(1, -1, 0)[0] - P(0, 0, 0)[0]) / Math.SQRT2, P(tx, ty, z)[1]]);
  const low = ringAt(P, run(at(tx, ty, 14.6), front), 60), left = low[0][0] < low[low.length - 1][0] ? low : low.slice().reverse();
  mk("path", { class: "nf sil", d: poly([...left, ...side(1).slice(1), ...side(-1).slice(1).reverse()]) }, to);
  for (const [r, z] of [[11.8, 65], [9.6, 69], [7.8, 73.6], [6, 78.4], [4.2, 84]]) mk("path", { class: "nf lo", d: open(ringAt(P, run(at(tx, ty, r), front), z)) }, to);
  mk("path", { class: "nf sil", d: seg(P(tx, ty, 93), P(tx, ty, 99)) }, to);
  to = g;
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const n of wins) { draw(n, tval(n.t, now)); if (!tdone(n.t, now)) m = true; }
    for (const r of lids) { r.el.setAttribute("transform", `translate(0 ${(tval(r.t, now) * KZ).toFixed(2)})`); if (!tdone(r.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);
  let act = -2;
  const gap = (n, c) => Math.hypot(n.c[0] - c[0], n.c[1] - c[1]);
  function pick(a) {
    if (a === act) return;
    const now = performance.now(), from = wins[a < 0 ? Math.max(act, 0) : a].c;
    act = a;
    for (const n of wins) {
      const d = gap(n, from);
      tset(n.t, a < 0 ? n.rest : lerp(n.rest, n.full, clamp(1.1 - d / REACH, 0.12, 1)), now, d / 45 * stag);
      for (const f of n.leaves) f.el.classList.toggle("hi", n.k === (a < 0 ? FAV : a));
    }
    for (const r of lids) { const d = gap(r, from); tset(r.t, a < 0 ? 0 : r.h * clamp(1.2 - d / REACH, 0.2, 1), now, d / 45 * stag); }
    read.textContent = a < 0 ? "rest" : READ;
    B.wake();
  }
  pick(-1);
  bag.add(pointer(stage, { move: (p) => pick(wins.reduce((b, n) => (gap(n, p) < gap(wins[b], p) ? n.k : b), 0)), leave: () => pick(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}
hairline({
  name: "victorianhouse",
  means: "A Victorian house with a turret and fish-scale gable: the window or door under the pointer swings open and the roofs lift.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[182, 181], [221, 213], [297, 195], null],
  mount,
});
