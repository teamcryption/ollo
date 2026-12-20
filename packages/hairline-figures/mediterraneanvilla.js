/**
 * Mediterranean villa: a plastered house with low pantiled roofs, an arched
 * loggia along its front, a square tower with a belvedere under its own tiled
 * cap, a lower wing and tall cypresses. The pointer picks a window: its
 * louvred shutters swing wide, the others follow less the farther they are,
 * staggered from it, and the roofs nearby rise to let the air through. At
 * rest the shutters are half drawn, the tower's front pair bright. The
 * slider is the stagger.
 *
 * The pattern: picked by the nearest resting window centre on screen, which
 * never moves; a falloff by distance.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, seg, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const Z = 2, SLATS = [0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.82, 0.92], FAV = 6, REACH = 230, READ = "125°";

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-12, -6, 0], [106, -6, 0], [106, 62, 0], [-12, 62, 0], [12, 34, 92]], 200, 166);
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
  const at = (x, y, r) => circ(r, 20).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  // a cypress: a tall flame of foliage on a short trunk, two dim strokes up it
  const cypress = (x, y, h, r) => {
    put(solid(g), prism(P, front, at(x, y, 1), at(x, y, 0.6), Z, Z + 5));
    const body = [[0, 0.5], [0.1, 0.86], [0.25, 1], [0.45, 0.86], [0.65, 0.58], [0.85, 0.24], [1, 0.02]];
    mk("path", { class: "sil", d: poly(hull(body.flatMap(([t, k]) => ringAt(P, at(x, y, r * k), Z + 4 + h * t)))) }, g);
    const c = P(x, y, 0)[0];
    mk("path", { class: "nf lo", d: [[-0.5, 0.08, 0.6], [0.12, 0.2, 0.84], [0.6, 0.04, 0.48]].map(([o, a, b]) => open([0, 0.25, 0.5, 0.75, 1].map((k) => [c + o * r * 2.1 * (1 - k * 0.75), P(x, y, Z + 4 + h * lerp(a, b, k))[1]]))).join("") }, g);
  };
  // an arched opening on a wall facing y or x: the reveal, then the arch inside it
  const arch = (f, p, c, w, z0, z1, cls = "") => {
    const q = (u, z) => (f === "y" ? [u, p, z] : [p, u, z]), top = (r) => Array.from({ length: 13 }, (_, i) => q(c + r * Math.cos(i * Math.PI / 12), z1 - w + r * Math.sin(i * Math.PI / 12)));
    mk("path", { class: cls, d: poly([q(c + w, z0), ...top(w), q(c - w, z0)].map((v) => P(...v))) }, to);
    mk("path", { class: "nf lo", d: open([q(c + w - 1.5, z0), ...top(w - 1.5), q(c - w + 1.5, z0)].map((v) => P(...v))) }, to);
  };
  box(-12, -6, 106, 62, 0, Z, 4, 1.4);
  cypress(-4, 10, 46, 5);
  // the main house: two floors, its upper windows over the loggia
  box(0, 0, 70, 36, Z, 40);
  for (const x of [33, 47, 61]) win("y", 36, x, 4.4, 24.5, 36, 62, 125);
  win("x", 70, 22, 4.4, 24.5, 36, 62, 125);
  box(-1.5, -1.5, 71.5, 37.5, 40, 41.6, 0.8, 0.8);
  attic(-1.5, -1.5, 71.5, 37.5, 41.6, 7);
  lid(13, 40, 22, 44);
  roof("x", -3, -3, 73, 39, 41.6, 13, 19, 4, true);
  to = g;
  // the lower wing
  box(70, 5, 96, 33, Z, 21);
  cypress(101, 2, 34, 4.4);
  // the loggia: a deep arcade under a lean-to of tiles
  box(24, 36, 70, 47, Z, 17);
  for (const x of [32, 47, 62]) arch("y", 47, x, 6, Z, 15);
  face([[70, 36, 17], [70, 48, 17], [70, 36, 21.4]], "sil");
  face([[24, 48.6, 16.6], [71, 48.6, 16.6], [71, 36, 21.6], [24, 36, 21.6]], "sil");
  for (let x = 28; x < 70; x += 4) line([[x, 48.6, 16.6], [x, 36, 21.6]]);
  win("y", 33, 84, 4.2, 8, 17, 20, 125);
  win("x", 96, 19, 4.2, 8, 17, 62, 125);
  box(69.5, 4, 97, 34, 21, 22.4, 0.8, 0.8);
  attic(69.5, 4, 97, 34, 22.4, 4);
  lid(9, 84, 20, 24);
  roof("y", 2.5, 69, 35.5, 98.5, 22.4, 9, 12, 4, true);
  to = g;
  // the tower: a door at its foot, one shuttered window, the belvedere and its cap
  box(1, 30, 23, 52, Z, 60);
  arch("y", 52, 12, 4.4, Z, 17);
  line([[12, 52, Z], [12, 52, 14]]);
  win("y", 52, 12, 4.6, 27, 39, 62, 125);
  win("x", 23, 43, 4, 27, 39, 62, 125);
  box(0, 29, 24, 53, 44, 45.8, 0.7, 0.6);
  for (const c of [6.6, 12, 17.4]) arch("y", 52, c, 2.3, 46, 57);
  for (const c of [35.6, 41, 46.4]) arch("x", 23, c, 2.3, 46, 57);
  box(-0.5, 28.5, 24.5, 53.5, 60, 61.6, 0.7, 0.6);
  attic(-0.5, 28.5, 24.5, 53.5, 61.6, 4);
  lid(13, 12, 42, 62);
  roof("x", -2, 27, 26, 55, 61.6, 11, 13.9, 4, true);
  to = g;
  // the terrace: steps, a round fountain, the near cypresses
  box(5, 52, 19, 55, Z, 3.4, 0.5, 0.5);
  put(solid(g), prism(P, front, at(48, 55, 5), at(48, 55, 3.9), Z, 4.4));
  put(solid(g), prism(P, front, at(48, 55, 1), at(48, 55, 0.5), 4.4, 8));
  cypress(77, 50, 31, 4.6);
  cypress(100, 57, 17, 3.8);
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
  name: "mediterraneanvilla",
  means: "A tiled Mediterranean villa with a loggia and tower: shutters under the pointer swing wide and the roofs rise for air.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[100, 157], [186, 179], [298, 243], null],
  mount,
});
