/**
 * Mirror cabin: a small box of mirrors on thin stilts in a clearing, the pines
 * standing round it and standing again, dimly, in its glass. The lower the
 * pointer, the further the long wall folds down on its two cables, until it is
 * a deck in front of the bed. At rest the wall is tipped a hand off its frame,
 * bright. The slider is how far it may fold.
 *
 * The pattern: one spring follows the pointer's height on the plate, which
 * never moves; the wall shows its mirror, then its planks, as it turns.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS,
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
const X0 = 5, X1 = 81, Y = 42, Z0 = 24, W = 37, REST = 13, TURN = 50.8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const k = kit(svg, 1.74, [[-20, 90, -4], [112, -20, -4], [112, 90, -4], [-20, -20, -4], [4, -8, 84]], 166), { P, box, line, pth } = k;
  box(-22, -22, 112, 92, -4, 0, 22, 1.6);
  const pine = (x, y, h, r) => {
    k.cyl(x, y, 1.5, 0, h * 0.3);
    for (const [a, b, w] of [[0.16, 0.6, 1], [0.38, 0.8, 0.78], [0.6, 1, 0.55]]) k.lathe(x, y, [[r * w, h * a], [0.3, h * b]]);
  };
  pine(16, -12, 82, 13); pine(-10, 12, 66, 11); pine(62, -12, 70, 12);
  pine(97, -8, 56, 11);
  // the stilts, braced, then the box of mirrors
  for (const [x, y] of [[4, 4], [80, 4], [4, 38], [42, 38], [80, 38]]) box(x - 1.2, y - 1.2, x + 1.2, y + 1.2, 0, 22, 0.6, 0.4);
  line([[5, 39, 1], [41, 39, 21]]); line([[81, 37, 1], [81, 6, 21]]);
  const cabin = box(0, 0, 86, Y, 21, 64, 1, 1.4);
  line([[0.5, Y, 23], [86, Y, 23], [86, 0.5, 23]]);
  // what the end wall mirrors: two pines, a slope and the sheen across them
  const ghost = (at, u, z, h, w) => pth(open([[-w, 0.2], [0, 0.62], [w, 0.2]].map(([a, b]) => at(u + a, z + b * h))) + open([[-w * 0.7, 0.5], [0, 1], [w * 0.7, 0.5]].map(([a, b]) => at(u + a, z + b * h))) + seg(at(u, z), at(u, z + h * 0.2)));
  const end = (u, z) => P(86, u, z);
  ghost(end, 8, 25, 30, 5.5);
  line([[86, 1, 58], [86, 9, 63]]); line([[86, 1, 52], [86, 15, 63]]);
  // the door in it, its landing and steps
  k.onX(86, 20, 23, 33, 52, "sil");
  line([[86, 22.5, 36], [86, 22.5, 40]]);
  box(86, 18, 96, 35, 19, 22, 0.8);
  for (let i = 3; i >= 0; i--) box(96 + (3 - i) * 4, 20, 100 + (3 - i) * 4, 33, i * 4.6, i * 4.6 + 3, 0.6, 0.5);
  // the open side: the frame, the floor running back, the bed, a stool with a lamp
  k.onY(Y, X0, Z0, X1, Z0 + W, "sil");
  line([[X0, Y, Z0], [X0, 4, Z0], [39, 4, Z0]]);
  for (const x of [19, 33, 47, 61]) line([[x, Y, Z0], [x, Math.max(5, Y - (X1 - x)), Z0]]);
  box(14, 15, 50, 37, Z0, Z0 + 6, 2, 1);
  box(16, 17, 24, 35, Z0 + 6, Z0 + 9, 2, 1);
  line([[29, 36.5, Z0 + 6], [29, 15.5, Z0 + 6]]);
  k.cyl(64, 33, 3.4, Z0, Z0 + 7);
  k.lathe(64, 33, [[0.8, Z0 + 7], [0.8, Z0 + 12]]); k.lathe(64, 33, [[3.4, Z0 + 11], [1.8, Z0 + 16]]);

  const wall = pth("", "sil hi"), lip = pth(""), marks = pth(""), cables = pth("", "nf sil");
  pine(101, 70, 34, 8); pine(-8, 76, 24, 6.5);
  const a = spring(REST);
  let last = NaN;
  function draw() {
    if (a.x === last) return;
    last = a.x;
    const s = Math.sin(rad(a.x)), c = Math.cos(rad(a.x)), T = 1.8;
    // u along the wall, h up from its hinge, n out through its glass
    const at = (u, h, n = 0) => P(u, Y + 0.4 + h * s + n * c, Z0 + h * c - n * s);
    const rim = (n) => [at(X0, 0, n), at(X1, 0, n), at(X1, W, n), at(X0, W, n)];
    wall.setAttribute("d", poly(fillet(hull([...rim(0), ...rim(T)]), hull([...rim(0), ...rim(T)]).map(() => 1), 3)));
    const out = a.x < TURN, n = out ? T : 0, e = 1.6;
    lip.setAttribute("d", poly([at(X0 + e, e, n), at(X1 - e, e, n), at(X1 - e, W - e, n), at(X0 + e, W - e, n)]));
    if (out) {
      const tree = (u, h, w) => open([[-w, 0.22], [0, 0.62], [w, 0.22]].map(([x, y]) => at(u + x, 4 + y * h, n))) + open([[-w * 0.7, 0.52], [0, 1], [w * 0.7, 0.52]].map(([x, y]) => at(u + x, 4 + y * h, n))) + seg(at(u, 4, n), at(u, 4 + h * 0.22, n));
      marks.setAttribute("d", tree(22, 29, 7) + tree(37, 20, 5) + tree(68, 25, 6) + seg(at(45, 3, n), at(58, 34, n)) + seg(at(49, 3, n), at(62, 34, n)));
    } else marks.setAttribute("d", [1, 2, 3, 4, 5].map((i) => seg(at(X0 + 2, (W * i) / 6), at(X1 - 2, (W * i) / 6))).join(""));
    cables.setAttribute("d", [X0 + 2, X1 - 2].map((u) => seg(P(u, Y + 0.4, Z0 + W), at(u, W - 2))).join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(p) {
    a.t = p ? lerp(24, 90, clamp((p[1] - 130) / 70, 0, 1) * reach) : REST;
    read.textContent = p ? Math.round(a.t) + "°" : "rest";
    B.wake();
  }
  draw();
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "mirrorcabin",
  means: "A mirror-clad cabin on stilts among pines: lower the pointer and its long wall folds down into a deck before the bed.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[160, 160], [150, 185], [140, 228], null],
  mount,
});
