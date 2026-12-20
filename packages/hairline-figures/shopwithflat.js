/**
 * Shop with a flat above: a corner shop under a striped awning that wraps its
 * two streets, a flat over it and a hipped roof with chimneys on top. The
 * farther right the pointer goes, the farther the flat slides out of the
 * building's end like a drawer, carrying its sofa, table and bed past the
 * roof. At rest it stands out just enough to be its own balcony, bright. The
 * slider is how far it may slide.
 *
 * The pattern: one spring follows the pointer across the plate, which never
 * moves; the drawer is painted before the front wall that hides it.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;
/** The camera and a few builders that draw into k.to, back to front. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), k = { C, P, to: mk("g", {}, svg) };
  const soft = (v, r) => poly(fillet(v, v.map(() => r), 3)), all = (q) => q.map((a) => P(...a));
  k.group = (p) => (k.to = mk("g", {}, p));
  k.pth = (d, cls = "nf lo") => mk("path", { d, class: cls }, k.to);
  k.line = (q, cls) => k.pth(open(all(q)), cls);
  k.face = (q, cls = "", r = 1) => k.pth(soft(all(q), r), cls);
  k.block = (q, cls = "sil", r = 1.2) => k.pth(soft(hull(all(q)), r), cls);
  k.box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => {
    const s = solid(k.to), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  k.onY = (y, x0, z0, x1, z1, cls, r) => k.face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls, r);
  k.onX = (x, y0, z0, y1, z1, cls, r) => k.face([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], cls, r);
  k.disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  k.cyl = (x, y, r, z0, z1, b = 0.8) => { const s = solid(k.to); put(s, prism(P, front, k.disc(x, y, r), r > 2 ? k.disc(x, y, r - b) : null, z0, z1)); return s; };
  // a turned solid: the hull of its rings, [radius, height] from the foot up
  k.lathe = (x, y, prof, cls = "sil") => k.pth(poly(hull(prof.flatMap(([r, z]) => k.disc(x, y, Math.max(r, 0.2), 40).map((q) => P(q.u, q.v, z))))), cls);
  return k;
}
const L = 80, D = 54, Z1 = 46, Z2 = 77, REST = 7, FAR = 58;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const k = kit(svg, 1.7, [[-8, 80, -4], [L + FAR, 2, Z1], [L + FAR, D, Z1], [104, 80, -4], [35, 12, Z2 + 42], [-8, -8, -4]], 166), { P, box, line } = k, g = k.to;
  box(-8, -8, 104, 80, -4, 0, 5, 1.4);
  // the shop: walls, a plinth, the corner's big panes and door
  box(0, 0, L, D, 0, Z1, 0.8);
  const vase = (x, y, z, w, h) => k.lathe(x, y, [[w * 0.6, z], [w, z + h * 0.4], [w * 0.4, z + h * 0.8], [w * 0.7, z + h]], "");
  k.onY(D, 4, 5, 48, 33, "sil"); line([[26, D, 5], [26, D, 33]]); line([[4, D, 9], [48, D, 9]]);
  for (const [x, w, h] of [[11, 3.6, 10], [19, 2.6, 14], [33, 4, 9], [42, 3, 13]]) vase(x, D, 9.4, w, h);
  k.onY(D, 55, 0, 69, 31, "sil"); k.onY(D, 57.5, 6, 66.5, 28, ""); line([[67.8, D, 10], [67.8, D, 14]]);
  box(54, D, 70, D + 4, 0, 1.6, 0.8);
  k.onX(L, 5, 5, 48, 33, "sil"); line([[L, 26, 5], [L, 26, 33]]); line([[L, 5, 9], [L, 48, 9]]);
  for (const [y, w, h] of [[14, 3.4, 12], [36, 3.8, 10]]) vase(L, y, 9.4, w, h);
  // the awning round the corner: two slopes, a scalloped edge, stripes
  const A = 10, HI = Z1 - 1, LO = 37;
  const hem = (a, b, at) => { const n = Math.round(Math.abs(b - a) / 6), o = []; for (let i = 0; i < n; i++) for (const t of [0, 0.25, 0.5, 0.75]) { const s = a + ((b - a) * (i + t)) / n; o.push(at(s, LO - 2.4 - 1.8 * Math.sin(Math.PI * t))); } return [...o, at(b, LO - 2.4)]; };
  const flap = (a, b, out, up) => {
    k.pth(poly([out(a, LO), out(b, LO), ...hem(b, a, out)].map((q) => P(...q))), "sil");
    k.face([up(a), up(b === L + A ? L : b === D + A ? D : b), out(b, LO), out(a, LO)], "sil", 0.8);
  };
  flap(1, L + A, (x, z) => [x, D + A, z], (x) => [x, D, HI]);
  for (let x = 7; x < L; x += 6) line([[x, D, HI], [x, D + A, LO], [x, D + A, LO - 2.4]]);
  flap(1, D + A, (y, z) => [L + A, y, z], (y) => [L, y, HI]);
  for (let y = 7; y < D; y += 6) line([[L, y, HI], [L + A, y, LO], [L + A, y, LO - 2.4]]);

  // the flat's shell: what its open end shows, then the flat itself, one group that slides
  box(0, 0, L, D, Z1, Z1 + 2, 0.6);
  box(0, 0, L, 3, Z1 + 2, Z2, 0.5, 0.4);
  k.onX(L, 0.5, Z1 + 2, D - 0.5, Z2, "sil");
  const flat = k.group(g), F = Z1 + 4.6;
  const tray = box(2, 4, L, D - 4, Z1 + 2, F, 0.8);
  box(2, 4, L, 6.4, F, Z2 - 3, 0.5, 0.4);
  // two windows and a picture rail on the back wall, a door in the cross wall
  for (const x of [34, 60]) { k.onY(6.4, x, F + 8, x + 13, F + 19, "", 0.5); line([[x + 6.5, 6.4, F + 8], [x + 6.5, 6.4, F + 19]]); }
  box(20, 6.4, 22, D - 4, F, Z2 - 3, 0.5, 0.4);
  // a bed along the back, a round table with two stools, a sofa at the balcony
  box(25, 8, 46, 24, F, F + 4.4, 1.6); box(25.6, 9.4, 31, 22.6, F + 4.4, F + 6.6, 1.4); line([[34, 23.6, F + 4.2], [34, 8.4, F + 4.2]]);
  k.lathe(54, 14, [[2.4, F], [0.8, F + 2]]); k.lathe(54, 14, [[0.6, F], [0.6, F + 12]]); k.lathe(54, 14, [[3.6, F + 11], [1.8, F + 16]]);
  k.cyl(33, 36, 2.8, F, F + 4.6); k.cyl(41, 36, 1.4, F, F + 6); k.cyl(41, 36, 6, F + 6, F + 7.4); k.cyl(48, 41, 2.8, F, F + 4.6);
  box(61, 12, 65, 34, F, F + 10, 1.4); box(61, 12, 73, 15, F, F + 7, 1.2); box(64, 15, 73, 31, F, F + 4.6, 1.4); box(61, 31, 73, 34, F, F + 7, 1.2);
  // the balcony rail round the near corner
  const bars = [];
  for (let y = 5; y <= D - 4.6; y += 4.94) bars.push([[L - 1, y, F], [L - 1, y, F + 9]]);
  for (const b of bars) line(b, "nf lo");
  const top = box(L - 2, 4, L, D - 4, F + 9, F + 10.4, 0.5, 0.4);
  box(2, D - 5.6, L, D - 4, F, F + 3, 0.5, 0.4);
  k.to = g;

  // the front wall hides the rest of it; its sash windows with boxes
  box(0, D - 3, L, D, Z1, Z2, 0.5, 0.4);
  line([[0, D, Z1 + 2.4], [L, D, Z1 + 2.4]]);
  for (const x of [8, 33, 58]) { k.onY(D, x, Z1 + 9, x + 13, Z1 + 26, "sil", 0.6); line([[x, D, Z1 + 17.5], [x + 13, D, Z1 + 17.5]]); line([[x + 6.5, D, Z1 + 9], [x + 6.5, D, Z1 + 26]]); box(x - 1, D, x + 14, D + 3, Z1 + 5.4, Z1 + 8.6, 0.8, 0.5); for (const i of [2.5, 6.5, 10.5]) k.lathe(x + i, D + 1.5, [[1.4, Z1 + 8.6], [2, Z1 + 10.4], [0.8, Z1 + 12.2]], ""); }
  // the cornice, the hipped roof, its chimneys
  box(-3, -3, L + 3, D + 3, Z2, Z2 + 2.6, 0.8);
  const R0 = Z2 + 2.6, R1 = R0 + 20, a = 25, m = D / 2;
  box(30, 9, 40, 16, R0 + 8, R1 + 13, 0.6); box(29, 8, 41, 17, R1 + 13, R1 + 15, 0.6); for (const x of [32.6, 37.4]) k.cyl(x, 12.5, 1.5, R1 + 15, R1 + 19);
  k.block([[-2, -2, R0], [L + 2, -2, R0], [L + 2, D + 2, R0], [-2, D + 2, R0], [a, m, R1], [L - a, m, R1]]);
  line([[a, m, R1 - 0.4], [L - a, m, R1 - 0.4], [L + 1.4, D + 1.4, R0]]);
  for (const t of [0.33, 0.66]) { const y = m + (D / 2 + 2) * t, z = R1 - 20 * t, i = (a + 2) * t; line([[a - i + 0.6, y, z], [L - a + i, y, z], [L - a + i, m - (D / 2 + 2) * t + 0.6, z]]); }

  // the pavement: a lamp and a planter
  k.lathe(3, 74, [[2, 0], [0.9, 3]]); k.lathe(3, 74, [[0.8, 2], [0.8, 27]]); k.lathe(3, 74, [[1.4, 27], [2.8, 33], [0.6, 36.5]]);
  const d = spring(REST);
  let last = NaN;
  const draw = () => {
    if (d.x === last) return;
    last = d.x;
    const p = P(0, 0, 0), q = P(d.x, 0, 0);
    flat.setAttribute("transform", `translate(${(q[0] - p[0]).toFixed(2)} ${(q[1] - p[1]).toFixed(2)})`);
  };
  for (const s of [tray, top]) s.sil.classList.add("hi");
  const B = register(stage, (dt) => { const on = stepS(d, dt); draw(); return on; });
  bag.add(B.unregister);
  function aim(p) {
    d.t = p ? lerp(16, FAR, clamp((p[0] - 110) / 130, 0, 1)) * reach : REST;
    read.textContent = p ? Math.round(d.t * 10) + " cm" : "rest";
    B.wake();
  }
  draw();
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "shopwithflat",
  means: "A corner shop with a flat above: move the pointer to the right and the whole flat slides out of the building like a drawer.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[130, 180], [190, 180], [245, 190], null],
  mount,
});
