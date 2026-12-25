/**
 * Garden annexe: a family house and, across the lawn, a small one-room annexe
 * joined to its front door by stepping stones, with a tree, a hedge and a
 * garden table. The roof the pointer comes near lifts straight up, higher the
 * nearer it is: the annexe shows its bed, armchair and little kitchen, the
 * house its attic. At rest both roofs are down, the annexe's bright. The
 * slider is how high a roof may go.
 *
 * The pattern: one spring a roof, its height read from the pointer's distance
 * to where that roof rests, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, flatDot, hull, lerp, open, poly, prism, proj, ringAt, rings, run, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const Z = 2, A = { x0: 70, y0: 40, x1: 118, y1: 80, h: 15 }, T = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value, at = null;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-4, -4, 0], [125, -4, 0], [125, 93, 0], [-4, 93, 0], [12, 8, 77]], 200, 166);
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
  // a window on a wall facing y or x: frame, glazing bars, sill
  const win = (f, p, c, w, z0, z1) => {
    const q = (u, z) => (f === "y" ? [u, p, z] : [p, u, z]), m = (z0 + z1) / 2;
    face([q(c - w, z0), q(c + w, z0), q(c + w, z1), q(c - w, z1)]);
    line([q(c, z0), q(c, z1)]); line([q(c - w, m), q(c + w, m)]);
    if (f === "y") box(c - w - 0.8, p, c + w + 0.8, p + 1.2, z0 - 1.4, z0, 0.4, 0.3); else box(p, c - w - 0.8, p + 1.2, c + w + 0.8, z0 - 1.4, z0, 0.4, 0.3);
  };
  const door = (y, c, z) => {
    face([[c - 4.6, y, z], [c + 4.6, y, z], [c + 4.6, y, z + 14], [c - 4.6, y, z + 14]]);
    face([[c - 3.4, y, z], [c + 3.4, y, z], [c + 3.4, y, z + 12.4], [c - 3.4, y, z + 12.4]], "sil");
    flatDot(to, C, 0.6, "dot m").setAttribute("transform", "translate(" + P(c + 2.2, y, z + 6).map((v) => v.toFixed(2)).join(" ") + ")");
    box(c - 5.4, y, c + 5.4, y + 4, Z - 0.2, z, 0.5, 0.5);
  };
  const ring = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (x, y, r, z0, z1, b = 0.7) => put(solid(to), prism(P, front, ring(x, y, r), ring(x, y, r - b), z0, z1));

  box(-4, -4, 125, 93, 0, Z, 4, 1.4);
  // the hedge along the far side
  box(66, 0, 121, 6, Z, 11, 2.4, 1.4);
  // the family house: two floors, an attic, a steep roof, a chimney
  box(4, 4, 54, 42, Z, 38);
  line([[4.5, 42, 21], [54, 42, 21], [54, 4.5, 21]]);
  for (const x of [13, 29, 45]) win("y", 42, x, 4.6, 25, 34);
  for (const x of [13, 45]) win("y", 42, x, 4.6, 8, 17);
  for (const y of [13.5, 32]) { win("x", 54, y, 4.2, 25, 34); win("x", 54, y, 4.2, 8, 17); }
  door(42, 29, 3.2);
  attic(4, 4, 54, 42, 38, 7);
  const big = to = mk("g", {}, g);
  box(12, 8, 20, 16, 38, 61); box(11, 7, 21, 17, 61, 63.2);
  const bigs = roof("x", 1, 1, 57, 45, 38, 19, 0, 0.17, false);
  win("x", 57, 23, 3.6, 43, 50);
  to = g;
  // the stepping stones from the front door round to the annexe
  for (const [x, y, r] of [[29, 52, 3.4], [31, 61, 3.2], [36.5, 69, 3.4], [44, 76, 3.2], [53, 81.5, 3.4], [62.5, 85.5, 3.2], [72, 87, 3.4], [81.5, 86.6, 3]]) mk("path", { d: poly(ringAt(P, ring(x, y, r), Z + 0.3)) }, g);
  // the tree on the lawn, the garden table with two stools
  drum(8, 74, 1.5, Z, 14, 0.5);
  const crown = [[0, 5], [3, 8.4], [8, 10.4], [13, 10], [18, 7.4], [22, 3]];
  mk("path", { class: "sil", d: poly(hull(crown.flatMap(([z, r]) => ringAt(P, ring(8, 74, r), 12 + z)))) }, g);
  for (const [z, r] of [[8, 8], [14, 6.6]]) mk("path", { class: "nf lo", d: open(ringAt(P, run(ring(8, 74, r), front).slice(2, -3), 12 + z)) }, g);
  drum(50, 57, 1, Z, 8, 0.4); drum(50, 57, 5, 8, 9.2); drum(41.5, 55, 2.2, Z, 6); drum(55, 65, 2.2, Z, 6);

  // the annexe: far walls, the room, then the near walls with their door and windows
  const { x0, y0, x1, y1, h } = A, H = Z + h;
  box(x0 - 1.5, y0 - 1.5, x1 + 1.5, y1 + 1.5, Z - 0.2, Z + 0.8, 1, 0.8);
  face([[x0 + T, y0 + T, Z], [x1, y0 + T, Z], [x1, y0 + T, H], [x0 + T, y0 + T, H]]);
  face([[x0 + T, y0 + T, Z], [x0 + T, y1, Z], [x0 + T, y1, H], [x0 + T, y0 + T, H]]);
  face([[x0, y0, H], [x1, y0, H], [x1, y0 + T, H], [x0 + T, y0 + T, H], [x0 + T, y1, H], [x0, y1, H]], "sil", 0.3);
  // the bed against the far wall, its pillows and turned-down cover
  box(x0 + 3, y0 + 3, x0 + 4.6, y0 + 20, Z, 13);
  box(x0 + 4.6, y0 + 3, x0 + 25, y0 + 20, Z, 8, 1, 0.8);
  for (const y of [y0 + 4.4, y0 + 12.2]) box(x0 + 5.6, y, x0 + 10, y + 6.4, 8, 9.8, 1, 0.6);
  line([[x0 + 13, y0 + 3.6, 8], [x0 + 13, y0 + 20, 8], [x0 + 13, y0 + 20, 3]]);
  // the kitchen run: a worktop with a round sink and hob, a tall fridge
  box(x0 + 29, y0 + 3, x0 + 37, y0 + 10, Z, 10.5);
  mk("path", { class: "nf lo", d: poly(ringAt(P, ring(x0 + 33, y0 + 6.5, 2), 10.5)) }, g);
  box(x0 + 37.6, y0 + 3, x0 + 45, y0 + 10, Z, 15.6);
  // an armchair and a round rug
  mk("path", { class: "nf lo", d: poly(ringAt(P, ring(x0 + 31, y0 + 22, 7), Z)) }, g);
  box(x0 + 4, y0 + 25, x0 + 7, y0 + 35, Z, 12); box(x0 + 7, y0 + 25, x0 + 14, y0 + 35, Z, 6.6);
  box(x0 + 5, y0 + 34, x0 + 14, y0 + 36.4, Z, 8.6);
  face([[x0, y1, Z], [x1, y1, Z], [x1, y1, H], [x0, y1, H]], "sil", 0.3);
  face([[x1, y0, Z], [x1, y1, Z], [x1, y1, H], [x1, y0, H]], "sil", 0.3);
  face([[x1, y0, H], [x1, y1, H], [x0, y1, H], [x0, y1 - T, H], [x1 - T, y1 - T, H], [x1 - T, y0, H]], "sil", 0.3);
  door(y1, x0 + 16, 2.6);
  win("y", y1, x0 + 34, 6.4, 6.5, 14);
  // French windows on the garden side
  face([[x1, y0 + 12, Z + 0.8], [x1, y0 + 28, Z + 0.8], [x1, y0 + 28, 14.6], [x1, y0 + 12, 14.6]]);
  for (const k of [4, 8, 12]) line([[x1, y0 + 12 + k, Z + 0.8], [x1, y0 + 12 + k, 14.6]]);
  const small = to = mk("g", {}, g);
  const lit = roof("y", y0 - 3, x0 - 3, y1 + 3, x1 + 3, H, 13, 0, 0.2, false);
  mk("path", { d: poly(Array.from({ length: 20 }, (_, i) => P(x0 + 24 + 3 * Math.cos(i * Math.PI / 10), y1 + 3, H + 5.6 + 3 * Math.sin(i * Math.PI / 10)))) }, to);
  to = g;
  box(96, 86, 120, 90, Z, 6, 1.6, 1);

  const KZ = P(0, 0, 1)[1] - P(0, 0, 0)[1];
  const roofs = [{ el: big, hi: bigs, c: P(29, 30, 50), k: 0.4 }, { el: small, hi: lit, c: P(94, 60, 24), k: 1 }];
  for (const r of roofs) { r.sp = spring(0); r.last = NaN; }
  const B = register(stage, (dt) => {
    let m = false;
    for (const r of roofs) {
      if (stepS(r.sp, dt)) m = true;
      if (r.sp.x !== r.last) { r.last = r.sp.x; r.el.setAttribute("transform", `translate(0 ${(r.last * KZ).toFixed(2)})`); }
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    at = p;
    const d = roofs.map((r) => (p ? Math.hypot(r.c[0] - p[0], r.c[1] - p[1]) : 1e3)), near = p && d[0] < d[1] ? 0 : 1;
    roofs.forEach((r, i) => {
      r.sp.t = p ? max * r.k * clamp(1.15 - d[i] / 170, 0.1, 1) : 0;
      for (const e of r.hi) e.classList.toggle("hi", i === near);
    });
    read.textContent = p ? Math.round(roofs[near].sp.t) * 10 + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; aim(at); }, destroy: bag.dispose };
}

hairline({
  name: "grannyflat",
  means: "A house with an annexe across the garden: the roof the pointer nears lifts off, showing the annexe's bed and kitchen inside.",
  rules: [1, 3, 5, 8],
  range: [14, 28, 34],
  tour: [[230, 232], [191, 85], [233, 272], null],
  mount,
});
