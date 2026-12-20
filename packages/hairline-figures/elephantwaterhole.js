/**
 * Savanna waterhole: an elephant at the edge of a pool, an acacia behind it
 * and a termite mound beside. The height of the pointer lifts the trunk: from
 * the water it curls up over the head, the ears open, and it sprays. At rest
 * the trunk, bright, drinks. The slider is how far it curls.
 *
 * The pattern: a continuous aim on a spring, along a chain of joints.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** Chains of balls [x, y, z, r], each joined to the next: the outline of a soft body. */
function chains(P, S, list, cut = 0) {
  const ball = (c) => { const q = P(c[0], c[1], c[2]), r = Math.max(0.1, c[3] * S - cut); return Array.from({ length: 20 }, (_, i) => [q[0] + r * Math.cos(i * Math.PI / 10), q[1] + r * Math.sin(i * Math.PI / 10)]); };
  return list.map((ch) => ch.length < 2 ? poly(hull(ball(ch[0]))) : ch.slice(1).map((b, i) => poly(hull(ball(ch[i]).concat(ball(b))))).join("")).join("");
}
/** A soft body: its strokes first, then its fill over them, so only the outer line is left. */
function soft(parent) {
  const sil = mk("path", { class: "sil" }, parent), fo = mk("path", { class: "fo" }, parent), mark = mk("path", { class: "nf lo" }, parent);
  return { sil, dress(P, S, list, d = "") { sil.setAttribute("d", chains(P, S, list)); fo.setAttribute("d", chains(P, S, list, 0.7)); mark.setAttribute("d", d); } };
}
/** A local frame: f forward, s to the side, h up, turned by deg and scaled by k. */
const frame = (x, y, z, deg, k = 1) => { const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)); return (f, q, h, r = 0) => [x + k * (f * c - q * s), y + k * (f * s + q * c), z + k * h, k * r]; };

const W = 116, D = 92;
const POOL = [[64, 40], [86, 30], [106, 40], [109, 62], [98, 82], [70, 84], [48, 78], [50, 58]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const S = 1.8, C = Cam(45, 0.5, S);
  fit(C, [[0, D, -6], [W, 0, -6], [W, D, -6], [14, 12, 104], [0, 0, 60]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  { const [r, i] = rings(0, 0, W, D, 22, 2.4); put(solid(g), prism(P, front, r, i, -6, 0)); }
  const pool = (k, cls) => mk("path", { d: poly(fillet(POOL.map(([x, y]) => P(80 + (x - 80) * k, 58 + (y - 58) * k, 0)), POOL.map(() => 26), 8)), class: cls }, g);
  pool(1, "sil"); pool(0.9, "nf lo");

  // the acacia: a forked trunk under two flat crowns
  const tree = soft(g);
  tree.dress(P, S, [[[20, 14, 1, 3.4], [21, 14, 24, 2.2], [10, 16, 70, 1.6]], [[21, 14, 24, 2.2], [36, 12, 60, 1.5]], [[18, 14, 40, 1.4], [20, 12, 72, 1.2]]]);
  const crown = (x, y, z, r, h) => {
    const pts = [[0, 0.82], [0.25, 1], [0.6, 0.86], [1, 0.5]].flatMap(([q, k]) => disc(x, y, r * k, 32).map((s) => P(s.u, s.v, z + q * h)));
    mk("path", { d: poly(hull(pts)), class: "sil" }, g);
    mk("path", { d: open(disc(x, y, r * 0.8, 32).filter(front).sort((a, b) => (a.u - a.v) - (b.u - b.v)).map((s) => P(s.u, s.v, z + h * 0.55))), class: "nf lo" }, g);
  };
  crown(40, 8, 60, 17, 8); crown(10, 14, 74, 25, 10);
  // the termite mound: three spires leaning together
  const mound = soft(g);
  mound.dress(P, S, [[[88, 12, 3, 8], [86, 12, 18, 4.6], [87, 11, 34, 1.6]], [[95, 14, 2, 6], [94, 14, 20, 2]], [[80, 15, 2, 6], [81, 14, 14, 2]]],
    seg(P(86, 17, 8), P(85.5, 16, 20)) + seg(P(91, 18, 5), P(91, 17, 13)));

  const F = frame(44, 42, 0, 8, 1.12), far = mk("path", { class: "sil" }, g), body = soft(g), ear = mk("path", { class: "sil" }, g), fold = mk("path", { class: "nf lo" }, g);
  const trunk = soft(g), patch = mk("path", { class: "fo" }, g), tusk = soft(g), eye = mk("circle", { r: 1.7, class: "dot m" }, g);
  const drops = Array.from({ length: 11 }, (_, i) => mk("circle", { r: 1.5 + (i % 3) * 0.5, class: "dot m" }, g));
  const t = spring(0);
  let last = NaN, over = null;

  function draw() {
    if (t.x === last) return;
    last = t.x;
    const k = clamp(t.x, -0.05, 1.2), up = 4 * k, p = (f, s, h) => P(...F(f, s, h));
    const flap = (s, w) => poly(fillet([p(19, s, 41 + up), p(12 - w * 0.5, s * 1.25, 45 + up), p(3 - w, s * 1.6, 39 + up), p(3 - w, s * 1.6, 26 + up), p(10 - w * 0.4, s * 1.35, 17 + up), p(17, s, 25 + up)], [8, 16, 20, 20, 14, 8], 8));
    far.setAttribute("d", flap(-9, 1 + 5 * k));
    const leg = (f, s) => [F(f, s, 22, 5), F(f, s, 4.4, 4.4)];
    body.dress(P, S, [
      leg(-15, -6), leg(8, -6), leg(-15, 6), leg(8, 6), [F(-14, 0, 27, 12.5), F(-3, 0, 29, 13), F(8, 0, 29, 12)],
      [F(10, 0, 32, 10), F(21, 0, 35 + up, 8.4)], [F(21, 0, 35 + up, 8), F(25, 0, 29 + up, 5)], [F(-25, 0, 33, 1), F(-29, 1, 22, 0.8), F(-29, 1, 17, 1.4)],
    ], open([p(-19, 8, 18), p(-17, 9, 22), p(-12, 10, 23)]) + open([-1.6, 0, 1.6].map((s) => p(12.4, 6 + s, 1.6))));
    ear.setAttribute("d", flap(9, 5 * k));
    fold.setAttribute("d", open(fillet([p(15, 11, 38 + up), p(8 - 3 * k, 13, 40 + up), p(6 - 4 * k, 14, 30 + up), p(10 - 2 * k, 13, 22 + up)], [1, 12, 12, 1], 6)));
    // the trunk: ten joints, each turned a little more than the last
    let f = 26.5, h = 30 + up;
    const tr = [F(f, 0, h, 4.6)];
    for (let i = 0; i < 10; i++) {
      const q = i / 9, a = rad(lerp(lerp(-66, -100, q) + (i > 7 ? 50 : 0), lerp(0, 140, Math.min(1, q * 1.15)), k));
      f += 3.9 * Math.cos(a); h += 3.9 * Math.sin(a);
      tr.push(F(f, 0, h, lerp(4.3, 1.9, q)));
    }
    trunk.dress(P, S, [tr], [2, 3, 4, 5].map((i) => { const a = P(...tr[i]), b = P(...tr[i + 1]), n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = tr[i][3] * S * 0.55; return seg([a[0] + (b[1] - a[1]) / n * w, a[1] - (b[0] - a[0]) / n * w], [a[0] - (b[1] - a[1]) / n * w, a[1] + (b[0] - a[0]) / n * w]); }).join(""));
    patch.setAttribute("d", chains(P, S, [[F(24.5, 0, 32 + up, 4.6)]], 0));
    tusk.dress(P, S, [[F(25, 5, 26 + up, 1.5), F(31, 6, 22.5 + up, 1.2), F(36, 6, 24 + up, 0.5)]]);
    const e = p(25, 7, 37 + up); eye.setAttribute("cx", e[0]); eye.setAttribute("cy", e[1]);
    // the spray: it opens from the tip and falls back over the shoulders
    const tip = tr[10], s = clamp((k - 0.45) / 0.55, 0, 1);
    drops.forEach((d, i) => {
      const q = s * (0.35 + 0.65 * ((i % 4) + 1) / 4), a = rad(95 + (i - 5) * 13), r = 40 * q, o = P(tip[0], tip[1], tip[2]);
      d.setAttribute("cx", o[0] + r * Math.cos(a) * 1.7); d.setAttribute("cy", o[1] - r * Math.sin(a) * 1.3 + 8 * q * q);
      d.setAttribute("visibility", s > 0.02 ? "visible" : "hidden");
    });
  }

  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);
  function retarget() {
    t.t = over === null ? 0 : over * reach;
    trunk.sil.classList.add("hi");
    read.textContent = over === null ? "rest" : Math.round(t.t * 140) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => { over = clamp((225 - p[1]) / 120, 0, 1); retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "elephantwaterhole",
  means: "An elephant at a savanna waterhole: raise the pointer and the trunk curls up out of the pool, over the head, and sprays.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.12],
  tour: [[261, 138], [261, 91], [250, 185], null],
  mount,
});
