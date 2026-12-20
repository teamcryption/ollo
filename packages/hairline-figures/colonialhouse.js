/**
 * Colonial house: a symmetrical two-storey house, five bays wide, with a
 * columned portico over its central door, a steep side-gabled roof with three
 * dormers and a chimney at each end. The pointer picks a window: its louvred
 * shutters swing shut, the others follow less the farther they are, staggered
 * from it, and the roof lifts to air the attic. At rest every pair is folded back but one, half closed, bright.
 * The slider is the stagger.
 *
 * The pattern: picked by the nearest resting window centre on screen, which
 * never moves; a falloff by distance.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, lerp, open, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const L = 98, D = 36, Z = 2, E = 44, SLATS = [0.1, 0.23, 0.36, 0.49, 0.62, 0.75, 0.88], FAV = 3, REACH = 300, READ = "172°";

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.36);
  fit(C, [[-7, -5, 0], [L + 7, -5, 0], [L + 7, D + 20, 0], [-7, D + 20, 0], [4, 14, E + 34]], 200, 166);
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
  box(-7, -5, L + 7, D + 20, 0, Z, 3, 1.2);
  for (const x of [5, L - 13]) {
    box(x, 5, x + 9, 13, E, E + 27, 0.8);
    box(x - 1, 4, x + 10, 14, E + 27, E + 29.5, 0.8);
  }
  box(0, 0, L, D, Z, E);
  line([[0.5, D, 6], [L, D, 6], [L, 0.5, 6]]);
  for (const y of [9.5, 26.5]) for (const z of [10, 29]) win("x", L, y, 3.6, z, z + 12, 172, 0);
  for (const x of [11, 29, 49, 69, 87]) win("y", D, x, 4.2, 29, 41, x === 69 ? 60 : 172, 0);
  for (const x of [11, 29, 69, 87]) win("y", D, x, 4.2, 10, 22, 172, 0);
  // the roof, its gable end with a round light, and the dentilled eave
  box(-2, -2, L + 2, D + 2, E, E + 2, 0.6, 0.6);
  attic(-2, -2, L + 2, D + 2, E + 2, 9);
  lid(16, L / 2, D / 2, E);
  roof("x", -2.5, -2.5, L + 2.5, D + 2.5, E + 2, 20, 0, 0.16, false);
  mk("path", { d: poly(Array.from({ length: 20 }, (_, i) => P(L + 2.5, D / 2 + 3.6 * Math.cos(i * Math.PI / 10), E + 9.5 + 3.6 * Math.sin(i * Math.PI / 10)))) }, to);
  line([[L + 2.5, D / 2 - 3.6, E + 9.5], [L + 2.5, D / 2 + 3.6, E + 9.5]]);
  // three pedimented dormers on the near slope
  for (const x of [21, 49, 77]) {
    const y = D - 3, z = E + 6.4, b = y - 11;
    face([[x + 5, y, z], [x + 5, y, z + 8], [x + 5, b, z + 8]], "");
    face([[x - 5, y, z], [x + 5, y, z], [x + 5, y, z + 8], [x, y, z + 13], [x - 5, y, z + 8]], "sil");
    face([[x, y + 1, z + 13.6], [x + 6, y + 1, z + 7.6], [x + 6, b, z + 7.6], [x, b - 5, z + 13.6]], "sil");
    face([[x - 2.8, y, z + 1.2], [x + 2.8, y, z + 1.2], [x + 2.8, y, z + 8], [x - 2.8, y, z + 8]]);
    line([[x, y, z + 1.2], [x, y, z + 8]]); line([[x - 2.8, y, z + 4.6], [x + 2.8, y, z + 4.6]]);
  }
  to = g;
  // the portico: door with sidelights, steps, four columns, entablature, pediment
  const F = D + 9;
  box(36, D, 62, F + 1, Z, 4.5);
  face([[42.5, D, 4.5], [55.5, D, 4.5], [55.5, D, 23], [42.5, D, 23]]);
  face([[45.2, D, 4.5], [52.8, D, 4.5], [52.8, D, 20], [45.2, D, 20]], "sil");
  line([[49, D, 5], [49, D, 19.5]]); line([[45.4, D, 12], [52.6, D, 12]]);
  box(41, F + 1, 57, F + 4.5, Z, 3.4, 0.5, 0.5);
  for (const x of [39, 45.2, 52.8, 59]) {
    const at = (r) => circ(r, 16).map((q) => ({ ...q, u: q.u + x, v: q.v + F - 1.6 }));
    for (const [r, a, b] of [[1.9, 4.5, 5.8], [1.25, 5.8, 24], [1.9, 24, 25.4]]) put(solid(g), prism(P, front, at(r), at(r - 0.4), a, b));
  }
  box(36, D, 62, F + 0.6, 25.4, 28.4, 0.6, 0.5);
  roof("y", D, 35, F + 1.6, 63, 28.4, 7.6, 0, 0.34, false);
  face([[40, F + 1.6, 29.6], [58, F + 1.6, 29.6], [49, F + 1.6, 34.4]], "nf lo");
  // the brick path and two clipped box drums
  for (const y of [D + 14.6, D + 17.4]) face([[43, y, Z], [55, y, Z], [55, y + 2, Z], [43, y + 2, Z]], "nf lo");
  for (const x of [28, 70]) put(solid(g), prism(P, front, circ(3.6, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + D + 8 })), circ(2.6, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + D + 8 })), Z, 8));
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
  name: "colonialhouse",
  means: "A five-bay colonial house with a columned portico: the shutters under the pointer swing shut, the others follow, and the roof lifts.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[119, 139], [246, 241], [309, 189], null],
  mount,
});
