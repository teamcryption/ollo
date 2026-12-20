/**
 * Rope course: three fir trees on a clearing, a round platform on each trunk,
 * plank bridges climbing from tree to tree, a ladder up to the first, and a
 * zip line running back down across the front. The pointer along the zip line
 * sends the rider there on a spring; the line sags under the rider and lights
 * behind, and each tree leans over as the rider comes by. At rest the rider has just left the high platform. The slider is
 * how far the line sags.
 *
 * The pattern: a continuous aim on one number; the hit is the pointer's screen
 * x against the line's fixed ends.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TREES = [[2, 92, 14, 92], [8, 8, 25, 100], [92, 2, 36, 96]]; // x, y, platform height, top
const A = [86, 8, 52], Z = [8, 86, 29], LEN = 120, REST = 0.17, PR = 14, LEAN = 11;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let sag = value;
  const C = Cam(45, 0.5, 1.92);
  fit(C, [[-18, 112, -5], [112, -18, -5], [62, 62, -5], [8, 8, 101]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const round = (c, r, n = 18) => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * Math.PI * 2), c[1] + r * Math.sin((i / n) * Math.PI * 2)]);
  const limb = (a, b, r, q = r) => poly(hull(round(a, r).concat(round(b, q))));

  const crowns = [];

  // the clearing: a slab whose edge runs round the three trees
  const feet = [[4, 88], [10, 10], [88, 4], [52, 52]];
  const land = (R) => circ(R, 72).map((q) => { const c = feet.reduce((a, b) => (b[0] * q.nu + b[1] * q.nv > a[0] * q.nu + a[1] * q.nv ? b : a)); return { ...q, u: c[0] + q.u, v: c[1] + q.v }; });
  put(solid(g), prism(P, front, land(23), land(21), -5, 0));

  function tree([x, y, h, top]) {
    const t = mk("g", {}, g), r = ringAt(P, disc(x, y, 4.6), 0);
    mk("path", { class: "sil", d: poly(hull(r.concat(ringAt(P, disc(x, y, 3.2), h + 26)))) }, t);
    // braces, then the platform, then the trunk again above it
    mk("path", { class: "nf lo", d: seg(P(x + 3, y, h - 9), P(x + PR - 2, y, h)) + seg(P(x, y + 3, h - 9), P(x, y + PR - 2, h)) }, t);
    put(solid(t), prism(P, front, disc(x, y, PR), disc(x, y, PR - 1.6), h, h + 2.6));
    mk("path", { class: "sil", d: poly(hull(ringAt(P, disc(x, y, 3.8), h + 2.6).concat(ringAt(P, disc(x, y, 3), h + 30)))) }, t);
    const z0 = h + 24, s = (top - z0) / 48;
    crowns.push({ x, y, z0, s, sx: P(x, y, 0)[0], lean: spring(0), last: NaN, tiers: [0, 1, 2].map(() => mk("path", { class: "sil" }, t)) });
  }
  // the crown: three skirts, bent over further the higher they sit
  function drawCrown(c) {
    const v = c.lean.x;
    if (v === c.last) return;
    c.last = v;
    [[19, 0, 25], [15, 13, 37], [10.5, 26, 48]].forEach(([rr, a, b], i) => {
      const off = (h) => v * (h / 48) ** 1.3, q = P(c.x + off(b), c.y - off(b), c.z0 + b * c.s);
      c.tiers[i].setAttribute("d", poly(hull(ringAt(P, disc(c.x + off(a), c.y - off(a), rr), c.z0 + a * c.s).concat(round([q[0], q[1] + 2], 1.8)))));
    });
  }

  // a bridge: planks on a sagging curve between two platforms, a rope rail on each side
  function bridge(a, b) {
    const t = mk("g", {}, g), dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n;
    const at = (f, s, h) => { const d = lerp(PR - 1, n - PR + 1, f); return P(a[0] + ux * d - uy * s, a[1] + uy * d + ux * s, lerp(a[2], b[2], f) + 2.6 - 18 * f * (1 - f) + h); };
    const K = 9, w = 4.6, rail = (s) => {
      let d = open(Array.from({ length: 17 }, (_, i) => at(i / 16, s, 9)));
      for (let i = 0; i <= 4; i++) d += seg(at(i / 4, s, 0), at(i / 4, s, 9));
      return d;
    };
    const far = ux - uy > 0 ? -w : w; // the rail on the far side goes first
    mk("path", { class: "nf lo", d: rail(far) }, t);
    for (let i = 0; i < K; i++) mk("path", { d: poly([at((i + 0.12) / K, -w, 0), at((i + 0.88) / K, -w, 0), at((i + 0.88) / K, w, 0), at((i + 0.12) / K, w, 0)]) }, t);
    mk("path", { class: "nf", d: rail(-far) }, t);
  }

  tree(TREES[1]);
  bridge(TREES[0], TREES[1]);
  bridge(TREES[2], TREES[1]);
  tree(TREES[0]);
  tree(TREES[2]);
  // the ladder up to the first platform
  const [lx, ly, lh] = TREES[0], L = (s, f) => P(lx + PR + 5 - 5 * f, ly + s, (lh + 5) * f);
  let lad = seg(L(-4, 0), L(-4, 1)) + seg(L(4, 0), L(4, 1));
  for (let i = 1; i < 5; i++) lad += seg(L(-4, i / 5), L(4, i / 5));
  mk("path", { class: "nf", d: lad }, g);

  const ahead = mk("path", { class: "nf" }, g), behind = mk("path", { class: "nf hi" }, g);
  const rg = mk("g", {}, g), strap = mk("path", { class: "nf" }, rg);
  const parts = Array.from({ length: 6 }, () => mk("path", { class: "sil hi" }, rg));

  let last = "";
  function draw(t, s) {
    const key = t + "/" + s;
    if (key === last) return;
    last = key;
    // the line hangs in two straight runs from the rider's trolley
    const dip = 4 * s * t * (1 - t), w = [0, 1, 2].map((i) => lerp(A[i], Z[i], t)), z = w[2] - dip;
    const T = P(w[0], w[1], z), q = (a, h) => P(w[0] - a, w[1] + a, z - h);
    behind.setAttribute("d", seg(P(...A), T));
    ahead.setAttribute("d", seg(T, P(...Z)));
    strap.setAttribute("d", seg(T, q(0, 10)));
    const d = [
      limb(q(0.5, 23), q(7.5, 22), 4, 3.2), limb(q(7.5, 22), q(10.5, 29.5), 3.2, 2.4), // legs, held out ahead
      limb(q(0, 14), q(0, 23), 4.7, 5), // body
      limb(q(0.6, 13), q(1, 2.5), 2, 1.7), // an arm up to the trolley
      poly(round(q(-2.2, 7.6), 6.2)), // head
      limb(q(-2.6, 0.4), q(2.6, -0.4), 2.6), // trolley
    ];
    parts.forEach((p, i) => p.setAttribute("d", d[i]));
  }

  const pos = spring(REST), dip = spring(sag);
  const B = register(stage, (dt) => {
    const a = stepS(pos, dt), b = stepS(dip, dt);
    draw(clamp(pos.x, 0.05, 0.95), dip.x);
    let moving = a || b;
    for (const c of crowns) { if (stepS(c.lean, dt)) moving = true; drawCrown(c); }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: screen x between the line's two fixed ends
  const xa = P(...A)[0], xz = P(...Z)[0];
  function aim(pt) {
    const f = pt ? (pt[0] - xa) / (xz - xa) : -1, live = f > -0.18 && f < 1.18 && pt[1] > 30 && pt[1] < 300;
    const t = live ? clamp(f, 0.1, 0.88) : REST;
    pos.t = t;
    dip.t = sag;
    // a tree leans towards the rider, most when the rider is near it
    const rx = lerp(xa, xz, t);
    for (const c of crowns) { const d = rx - c.sx; c.lean.t = clamp(d / 18, -1, 1) * LEAN * c.s * clamp(1.15 - Math.abs(d) / 170, 0, 1); }
    read.textContent = live ? Math.round(t * LEN) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sag = v; dip.t = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "treehousecamp",
  means: "A rope course in three trees: the rider runs the zip line to the pointer, the line sags and the trees lean as they pass.",
  rules: [1, 3, 5, 6],
  range: [2, 6, 11],
  tour: [[270, 190], [200, 200], [140, 212], null],
  mount,
});
