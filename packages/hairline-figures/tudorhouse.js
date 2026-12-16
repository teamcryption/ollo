/**
 * Tudor house: a half-timbered upper floor jettied out over a plastered
 * ground floor, a steep roof with a cross gable to the street and a tall
 * brick chimney. The pointer picks a window: its two leaded casements swing
 * wide, the others open less the farther they are, staggered from it, and the
 * whole roof lifts off its wall plate to air the attic. At rest the roof is
 * down and the great window in the gable stands half open, bright. The slider
 * is the stagger.
 *
 * The pattern: picked by the nearest resting window centre on screen, which
 * never moves; a falloff by distance.
 */
const {
  Cam, clamp, facing, fillet, fit, open, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 92, D = 42, J = 6, Z1 = 28, Z2 = 56, F = D + J, M = 1.12, RY = 20, EY = F + 3, RZ = Z2 + (EY - RY) * M;
// windows: centre x, plane y, sill, head, leaf width, rest angle
const WINS = [[24, F, 34, 50, 8, 48], [56, F, 35, 49, 6, 0], [80, F, 35, 49, 6, 16], [19, D, 8, 22, 7, 0], [77, D, 8, 22, 7, 0]], FAV = 0, LIFT = 18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-5, D + 16, -3], [L + 10, -5, -3], [L + 10, D + 16, -3], [-4, RY, RZ + LIFT], [76, 6, 120]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let to = g;
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => {
    const s = solid(to), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const face = (pts, cls = "", r = 0.6) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r * 2), 3)) }, to);
  const onY = (y, x0, z0, x1, z1, cls) => face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls);
  const line = (pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((p) => P(...p))) }, to);
  // a timber: a strip of width w between two points of a wall, w given by at
  const beam = (at, a, b, w = 1.1) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l * w, nz = dx / l * w;
    face([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]].map(([u, z]) => at(u, z)), "", 0.2);
  };
  const fr = (u, z) => [u, F, z], sd = (u, z) => [L + J, u, z];

  box(-5, -5, L + 10, D + 16, -3, 0, 3, 1.4);
  // the chimney stands behind the ridge: a tall stack, its cap and twin pots
  box(66, 4, 80, 16, 0, 106, 0.8);
  for (const z of [88, 94, 100]) line([[66.5, 16, z], [80, 16, z], [80, 4.5, z]]);
  box(64, 2, 82, 18, 106, 109.5, 1);
  for (const x of [67, 74]) box(x, 7, x + 5, 12, 109.5, 116, 2.4, 0.8);
  // the ground floor on its stone footing
  box(0, 0, L, D, 0, Z1, 0.8);
  line([[0.5, D, 4.5], [L, D, 4.5], [L, 0.5, 4.5]]);
  face([[L, 12, 9], [L, 26, 9], [L, 26, 21], [L, 12, 21]]);
  line([[L, 19, 9], [L, 19, 21]]);
  // the oak door: frame, pointed head, planks, step
  face([[38, D, 0], [56, D, 0], [56, D, 17], [47, D, 25], [38, D, 17]]);
  face([[40, D, 0], [54, D, 0], [54, D, 16], [47, D, 22.4], [40, D, 16]], "sil");
  for (const x of [43.5, 47, 50.5]) line([[x, D, 1], [x, D, x === 47 ? 20 : 17.6]]);
  box(37, D, 57, D + 7, 0, 2, 1);

  // the upper floor, on a bressumer with joist ends under it
  for (let x = 4; x < L; x += 10.4) if (x < 34 || x > 58) box(x, D, x + 2.6, F - 0.6, Z1 - 3.4, Z1, 0.4, 0.3);
  box(-2, -2, L + J, F, Z1, Z2, 0.6, 0.6);
  for (const [a, b] of [[[4, Z1 + 3], [18, Z2 - 3]], [[42, Z1 + 3], [28, Z2 - 3]]]) beam(sd, a, b);
  for (const u of [-0.8, 22.8, F - 1.2]) beam(sd, [u, Z1], [u, Z2]);
  for (const z of [Z1 + 1.4, 42, Z2 - 1.2]) beam(sd, [-1.8, z], [F, z]);
  // the timbers of the front
  for (const u of [-1, 12.5, 35.5, 45.5, 68, 90.5, L + J - 1]) beam(fr, [u, Z1], [u, Z2]);
  for (const [p, q] of [[[2, 31], [10, 45]], [[38, 45], [43, 31]], [[92, 31], [95, 45]]]) beam(fr, p, q, 0.9);
  for (const z of [Z1 + 1.4, Z2 - 1.2]) beam(fr, [-2, z], [L + J, z], 1.4);
  // the main roof, one group that lifts: the end gable with its timbers, then the near slope
  const X = L + J + 2, slope = (y) => Z2 + (EY - y) * M, yb = 2 * RY - EY;
  const roof = to = mk("g", {}, g);
  face([[L + J, F, Z2], [L + J, RY, slope(RY) - 2], [L + J, yb + 4, Z2]], "sil");
  beam(sd, [RY, Z2], [RY, RZ - 5]);
  beam(sd, [RY - 14, Z2 + 13], [RY + 14, Z2 + 13]);
  for (const s of [-1, 1]) beam(sd, [RY + s * 2, Z2 + 1], [RY + s * 16, Z2 + 11]);
  const barge = [[X, EY, Z2], [X, RY, RZ], [X, yb, Z2], [X, yb + 3.4, Z2], [X, RY, RZ - 4], [X, EY - 3.4, Z2]];
  mk("path", { class: "sil", d: poly(barge.map((p) => P(...p))) }, roof);
  const at = (x, y) => [x, y, slope(y)];
  face([at(-4, RY), at(X, RY), at(X, EY), at(-4, EY)], "sil", 1);
  for (let y = RY + 6; y < EY - 2; y += 6) line([at(-3, y), at(X - 1, y)]);
  box(-4, RY - 1.2, X, RY + 1.2, RZ - 1, RZ + 1.2, 0.6, 0.4);

  // the cross gable: its right slope runs back to a valley in the main roof
  const cx = 24, a = 25, gz = Z2 + a * 1.12, gy = EY - (gz - Z2) / M, G = F + 4;
  face([[cx, G, gz], [cx + a, G, Z2], [cx + a, EY, Z2], [cx, gy, gz]], "sil", 1);
  for (const t of [0.22, 0.42, 0.62, 0.82]) line([[cx + a * t, G - 0.5, gz - a * t * 1.12], [cx + a * t, gy + (EY - gy) * t, gz - a * t * 1.12]]);
  face([[cx - a + 2, F, Z2], [cx + a - 2, F, Z2], [cx, F, gz - 2]], "sil");
  beam(fr, [cx, Z2], [cx, gz - 5]);
  beam(fr, [cx - 12, Z2 + 12], [cx + 12, Z2 + 12]);
  for (const s of [-1, 1]) { beam(fr, [cx + s * 2, Z2 + 1], [cx + s * 11, Z2 + 11], 0.9); beam(fr, [cx + s * 1, Z2 + 13], [cx + s * 6, Z2 + 18], 0.9); }
  mk("path", { class: "sil", d: poly([[cx - a, G, Z2], [cx, G, gz], [cx + a, G, Z2], [cx + a - 3.6, G, Z2], [cx, G, gz - 4], [cx - a + 3.6, G, Z2]].map((p) => P(...p))) }, roof);

  to = g;
  // the windows: an opening with its mullion, a sill, two leaded leaves
  const wins = WINS.map(([x, y, z0, z1, w, rest], k) => ({ k, x, y, z0, z1, w, rest, c: P(x, y, (z0 + z1) / 2), t: tween(rest), last: NaN }));
  for (const n of [...wins].sort((p, q) => p.y - q.y || p.x - q.x)) {
    onY(n.y, n.x - n.w - 1, n.z0 - 1, n.x + n.w + 1, n.z1 + 1);
    line([[n.x, n.y, n.z0], [n.x, n.y, n.z1]]);
    box(n.x - n.w - 2, n.y, n.x + n.w + 2, n.y + 1.8, n.z0 - 2.4, n.z0 - 0.8, 0.5, 0.4);
    n.leaves = [1, -1].map((s) => ({ s, el: mk("path", { class: "sil" }, g), lead: mk("path", { class: "nf lo" }, g) }));
  }
  function draw(n, v) {
    if (v === n.last) return;
    n.last = v;
    const c = Math.cos(rad(v)), s = Math.sin(rad(v)), h = n.z1 - n.z0;
    for (const f of n.leaves) {
      const q = (u, t) => P(n.x - f.s * n.w + f.s * u * n.w * c, n.y + 0.2 + u * n.w * s, n.z0 + t * h);
      f.el.setAttribute("d", poly(fillet([q(0, 0), q(1, 0), q(1, 1), q(0, 1)], [0.8, 0.8, 0.8, 0.8], 2)));
      f.lead.setAttribute("d", [[0.15, 0.1, 0.85, 0.5], [0.15, 0.5, 0.85, 0.9], [0.85, 0.1, 0.15, 0.5], [0.85, 0.5, 0.15, 0.9]].map((e) => seg(q(e[0], e[1]), q(e[2], e[3]))).join(""));
    }
  }
  const up = tween(0);
  const B = register(stage, (_dt, now) => {
    let m = !tdone(up, now);
    roof.setAttribute("transform", `translate(0 ${(P(0, 0, tval(up, now))[1] - P(0, 0, 0)[1]).toFixed(2)})`);
    for (const n of wins) { draw(n, tval(n.t, now)); if (!tdone(n.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  const gap = (p, q) => Math.hypot(p.c[0] - q.c[0], p.c[1] - q.c[1]);
  function pick(a) {
    if (a === act) return;
    const now = performance.now(), from = wins[a < 0 ? Math.max(act, 0) : a];
    act = a;
    tset(up, a < 0 ? 0 : LIFT, now, 0);
    for (const n of wins) {
      const d = gap(n, from);
      tset(n.t, a < 0 ? n.rest : 118 * clamp(1 - d / 190, 0.14, 1), now, d / 45 * stag);
      for (const f of n.leaves) f.el.classList.toggle("hi", n.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : "118°";
    B.wake();
  }
  pick(-1);
  bag.add(pointer(stage, {
    move: (p) => pick(wins.reduce((b, n) => (Math.hypot(n.c[0] - p[0], n.c[1] - p[1]) < Math.hypot(wins[b].c[0] - p[0], wins[b].c[1] - p[1]) ? n.k : b), 0)),
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "tudorhouse",
  means: "A half-timbered Tudor house: the casements under the pointer swing wide, the others follow, and the roof lifts to air the attic.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[120, 190], [200, 190], [250, 240], null],
  mount,
});
